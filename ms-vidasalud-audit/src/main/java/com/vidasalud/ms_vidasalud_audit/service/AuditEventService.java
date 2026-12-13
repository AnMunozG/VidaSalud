package com.vidasalud.ms_vidasalud_audit.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vidasalud.ms_vidasalud_audit.dto.AppointmentAuditEventDto;
import com.vidasalud.ms_vidasalud_audit.dto.AuditEventResponseDto;
import com.vidasalud.ms_vidasalud_audit.entity.AuditEvent;
import com.vidasalud.ms_vidasalud_audit.repository.AuditEventRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Service
public class AuditEventService {

    private static final Logger log = LoggerFactory.getLogger(AuditEventService.class);

    /** Tope de eventos por consulta para no devolver respuestas sin límite. */
    private static final int EVENTOS_POR_DEFECTO = 200;
    private static final int EVENTOS_MAXIMO = 500;

    private final AuditEventRepository repository;
    private final ObjectMapper objectMapper;
    private final AuditTimelinePublisher auditTimelinePublisher;

    public AuditEventService(AuditEventRepository repository, ObjectMapper objectMapper, AuditTimelinePublisher auditTimelinePublisher) {
        this.repository = repository;
        this.objectMapper = objectMapper;
        this.auditTimelinePublisher = auditTimelinePublisher;
    }

    @Transactional
    public void recordEvent(AppointmentAuditEventDto dto, String rawJson) {
        if (dto == null) {
            throw new IllegalArgumentException("El evento de auditoria no puede ser nulo");
        }

        String eventId = firstNonBlank(dto.getEventId(), extractString(dto.getPayload(), "eventId"));
        if (eventId == null) {
            throw new IllegalArgumentException("El campo eventId es obligatorio para garantizar idempotencia");
        }

        if (repository.existsByEventId(eventId)) {
            log.info("Evento duplicado omitido por idempotencia. eventId={}", eventId);
            return;
        }

        Long appointmentId = dto.getAppointmentId() != null
                ? dto.getAppointmentId()
                : extractLong(dto.getPayload(), "appointmentId", "id");
        if (appointmentId == null) {
            throw new IllegalArgumentException("No se pudo determinar appointmentId en el evento " + eventId);
        }

        String eventType = firstNonBlank(
                dto.getEventType(),
                extractString(dto.getPayload(), "eventType", "estado")
        );
        if (eventType == null) {
            throw new IllegalArgumentException("No se pudo determinar eventType en el evento " + eventId);
        }

        String actorUser = firstNonBlank(
                dto.getActorUser(),
                extractString(dto.getPayload(), "actorUser", "usuario", "userId", "pacienteId")
        );

        String actorRole = firstNonBlank(
                dto.getActorRole(),
                extractString(dto.getPayload(), "actorRole", "rol", "role")
        );

        Instant eventTimestamp = dto.getEventTimestamp() != null
                ? dto.getEventTimestamp()
                : extractInstant(dto.getPayload(), "eventTimestamp", "timestamp", "fechaHora");
        if (eventTimestamp == null) {
            eventTimestamp = Instant.now();
        }

        String origin = firstNonBlank(
                dto.getOrigin(),
                extractString(dto.getPayload(), "origin", "origen", "source", "canal")
        );

        Long centerId = dto.getCenterId() != null
                ? dto.getCenterId()
                : extractLong(dto.getPayload(), "centerId", "centroId");

        AuditEvent entity = new AuditEvent();
        entity.setEventId(eventId);
        entity.setAppointmentId(appointmentId);
        entity.setEventType(eventType);
        entity.setActorUser(actorUser);
        entity.setActorRole(actorRole);
        entity.setEventTimestamp(eventTimestamp);
        entity.setOrigin(origin);
        entity.setCenterId(centerId);
        entity.setPayloadJson(resolvePayloadJson(dto, rawJson));

        AuditEvent saved = repository.save(entity);
        log.info("Evento de auditoria registrado. eventId={}, appointmentId={}, eventType={}",
                eventId, appointmentId, eventType);

        // Publica la timeline normalizada para consumidores downstream (best-effort).
        auditTimelinePublisher.publish(saved);
    }

    @Transactional(readOnly = true)
    public List<AuditEventResponseDto> getTimelineByAppointmentId(Long appointmentId) {
        return repository.findByAppointmentIdOrderByEventTimestampAsc(appointmentId)
                .stream()
                .map(this::toResponseDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AuditEventResponseDto> searchEvents(
            String actorUser,
            String eventType,
            Instant fromTs,
            Instant toTs,
            Integer limit
    ) {
        int tamano = limit == null
                ? EVENTOS_POR_DEFECTO
                : Math.max(1, Math.min(limit, EVENTOS_MAXIMO));
        return repository.searchEvents(actorUser, eventType, fromTs, toTs, PageRequest.of(0, tamano))
                .stream()
                .map(this::toResponseDto)
                .toList();
    }

    private String resolvePayloadJson(AppointmentAuditEventDto dto, String rawJson) {
        if (rawJson != null && !rawJson.isBlank()) {
            return rawJson;
        }
        try {
            return objectMapper.writeValueAsString(dto);
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("No fue posible serializar el payload del evento", ex);
        }
    }

    private AuditEventResponseDto toResponseDto(AuditEvent entity) {
        AuditEventResponseDto response = new AuditEventResponseDto();
        response.setId(entity.getId());
        response.setEventId(entity.getEventId());
        response.setAppointmentId(entity.getAppointmentId());
        response.setEventType(entity.getEventType());
        response.setActorUser(entity.getActorUser());
        response.setActorRole(entity.getActorRole());
        response.setEventTimestamp(entity.getEventTimestamp());
        response.setOrigin(entity.getOrigin());
        response.setCenterId(entity.getCenterId());
        response.setPayloadJson(entity.getPayloadJson());
        response.setCreatedAt(entity.getCreatedAt());
        return response;
    }

    private String firstNonBlank(String... values) {
        if (values == null) {
            return null;
        }
        for (String val : values) {
            if (val != null && !val.isBlank()) {
                return val.trim();
            }
        }
        return null;
    }

    private String extractString(Map<String, Object> payload, String... keys) {
        if (payload == null || keys == null) {
            return null;
        }
        for (String key : keys) {
            Object value = payload.get(key);
            if (value != null && !String.valueOf(value).isBlank()) {
                return String.valueOf(value).trim();
            }
        }
        return null;
    }

    private Long extractLong(Map<String, Object> payload, String... keys) {
        if (payload == null || keys == null) {
            return null;
        }
        for (String key : keys) {
            Object value = payload.get(key);
            if (value == null) {
                continue;
            }
            if (value instanceof Number number) {
                return number.longValue();
            }
            try {
                return Long.parseLong(String.valueOf(value).trim());
            } catch (NumberFormatException ignored) {
                // Intenta con la siguiente clave candidata
            }
        }
        return null;
    }

    private Instant extractInstant(Map<String, Object> payload, String... keys) {
        if (payload == null || keys == null) {
            return null;
        }
        for (String key : keys) {
            Object value = payload.get(key);
            if (value == null) {
                continue;
            }
            if (value instanceof Instant instant) {
                return instant;
            }
            try {
                return Instant.parse(String.valueOf(value).trim());
            } catch (Exception ignored) {
                // Si no viene en formato ISO-8601 con zona, se puede ajustar luego según formato real del productor
            }
        }
        return null;
    }
}