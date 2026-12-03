package com.vidasalud.ms_vidasalud_atenciones.service;

import com.vidasalud.ms_vidasalud_atenciones.model.Atencion;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import tools.jackson.databind.ObjectMapper;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Publica en Kafka los hechos de una atención (topic {@code appointments.events}).
 *
 * <p>Es la fuente de verdad que consumen, cada uno con su propio consumer group:</p>
 * <ul>
 *   <li>{@code ms-vidasalud-audit}: timeline de auditoría (quién / qué / cuándo).</li>
 *   <li>{@code ms-vidasalud-report}: KPIs de reportería.</li>
 * </ul>
 *
 * <p>El mensaje es un JSON plano con los campos que esperan ambos consumidores
 * ({@code eventId, eventType, appointmentId, actorUser, actorRole, eventTimestamp,
 * origin, centerId, serviceName, currentStatus, payload}).</p>
 *
 * <p><b>La key es el id de la atención</b>: todos los eventos de una misma atención
 * caen en la misma partición y se leen en orden (SOLICITADA → CONFIRMADA → ...),
 * mientras atenciones distintas se reparten entre particiones.</p>
 *
 * <p>Igual que {@link NotificationPublisher}, es best-effort: la operación de
 * negocio ya quedó persistida y no debe fallar si Kafka no está disponible.</p>
 */
@Service
@Slf4j
public class AppointmentEventPublisher {

    private static final String ORIGEN = "ms-vidasalud-atenciones";

    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper;
    private final String topic;
    private final boolean habilitado;

    public AppointmentEventPublisher(KafkaTemplate<String, String> kafkaTemplate,
                                     ObjectMapper objectMapper,
                                     @Value("${app.kafka.topics.appointments-events}") String topic,
                                     @Value("${app.kafka.enabled:true}") boolean habilitado) {
        this.kafkaTemplate = kafkaTemplate;
        this.objectMapper = objectMapper;
        this.topic = topic;
        this.habilitado = habilitado;
    }

    /**
     * @param tipoEvento     ATENCION_CREADA, ATENCION_ESTADO_CAMBIADO, ATENCION_ELIMINADA
     * @param atencion       estado de la atención DESPUÉS del cambio
     * @param estadoAnterior estado previo (null al crear)
     */
    public void publicar(String tipoEvento, Atencion atencion, String estadoAnterior) {
        if (!habilitado) {
            return;
        }
        try {
            String eventId = UUID.randomUUID().toString();
            String key = String.valueOf(atencion.getId());
            String json = objectMapper.writeValueAsString(construirEvento(eventId, tipoEvento, atencion, estadoAnterior));

            // send() es asíncrono: el callback solo registra el resultado.
            kafkaTemplate.send(topic, key, json).whenComplete((resultado, error) -> {
                if (error != null) {
                    log.warn("No se pudo publicar {} (atencion={}) en {}: {}",
                            tipoEvento, key, topic, error.getMessage());
                } else {
                    var meta = resultado.getRecordMetadata();
                    log.info("Evento {} publicado en {} | atencion={} | particion={} | offset={}",
                            tipoEvento, topic, key, meta.partition(), meta.offset());
                }
            });
        } catch (RuntimeException e) {
            // Metadata no disponible (broker caído), serialización, etc.
            log.warn("No se pudo publicar el evento {} en {}: {}", tipoEvento, topic, e.getMessage());
        }
    }

    private Map<String, Object> construirEvento(String eventId, String tipoEvento, Atencion a, String estadoAnterior) {
        Actor actor = actorActual();

        // Sin datos personales (email, nombre) a propósito: es un registro de auditoría.
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("pacienteId", a.getPacienteId());
        payload.put("prestacionId", a.getPrestacionId());
        payload.put("fechaHora", a.getFechaHora() != null ? a.getFechaHora().toString() : null);
        payload.put("codigoBox", a.getCodigoBox());
        payload.put("estadoAnterior", estadoAnterior);
        payload.put("estadoActual", a.getEstado());

        Map<String, Object> evento = new LinkedHashMap<>();
        evento.put("eventId", eventId);
        evento.put("eventType", tipoEvento);
        evento.put("appointmentId", a.getId());
        evento.put("actorUser", actor.usuario());
        evento.put("actorRole", actor.rol());
        evento.put("eventTimestamp", Instant.now().toString());
        evento.put("origin", ORIGEN);
        evento.put("centerId", a.getCentroId());
        // El nombre real vive en ms-vidasalud-catalogo; mientras tanto se agrupa por id de prestación.
        evento.put("serviceName", a.getPrestacionId() != null ? "Prestación " + a.getPrestacionId() : null);
        evento.put("currentStatus", a.getEstado());
        evento.put("payload", payload);
        return evento;
    }

    private record Actor(String usuario, String rol) {
    }

    /** Quién ejecutó la acción, leído del JWT de Azure AD que reenvía el BFF. */
    private Actor actorActual() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || auth instanceof AnonymousAuthenticationToken) {
            return new Actor("sistema", null);
        }

        String usuario = auth.getName();
        if (auth.getPrincipal() instanceof Jwt jwt) {
            for (String claim : new String[]{"preferred_username", "upn", "email", "name"}) {
                String valor = jwt.getClaimAsString(claim);
                if (valor != null && !valor.isBlank()) {
                    usuario = valor;
                    break;
                }
            }
        }

        String rol = auth.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .filter(a -> a != null && a.startsWith("ROLE_"))
                .map(a -> a.substring("ROLE_".length()))
                .collect(Collectors.joining(","));

        return new Actor(usuario, rol.isEmpty() ? null : rol);
    }
}
