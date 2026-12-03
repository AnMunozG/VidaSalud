package com.vidasalud.ms_vidasalud_notify.service;

import com.vidasalud.ms_vidasalud_notify.dto.EventEnvelope;
import com.vidasalud.ms_vidasalud_notify.dto.NotificacionPayload;
import com.vidasalud.ms_vidasalud_notify.exception.NotificacionNoRecuperableException;
import com.vidasalud.ms_vidasalud_notify.exception.NotificacionReintentableException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * Procesamiento de una notificación recibida.
 *
 * <p>Las validaciones de datos lanzan errores no recuperables (van a la DLQ).
 * Cualquier fallo transitorio del envío se propaga como
 * {@link NotificacionReintentableException} para que el listener reencole.</p>
 */
@Service
@Slf4j
public class NotificacionProcessor {

    public void procesar(String flujo, EventEnvelope event) {
        validar(flujo, event);
        NotificacionPayload payload = event.getPayload();

        try {
            String destino = describirDestino(flujo, payload);
            // Punto de integración con el proveedor real (SMTP, push o
            // generación de documento). Un fallo de red/indisponibilidad se
            // considera transitorio y se reintenta.
            log.info("Notificación procesada [{}] evento={} tipo={} destino={} asunto={}",
                    flujo, event.getEventId(), event.getEventType(), destino, payload.getSubject());
            log.debug("Cuerpo de la notificación {}: {}", event.getEventId(), payload.getBody());
        } catch (NotificacionReintentableException e) {
            throw e;
        } catch (RuntimeException e) {
            throw new NotificacionReintentableException(
                    "Fallo temporal al procesar la notificación " + event.getEventId(), e);
        }
    }

    private void validar(String flujo, EventEnvelope event) {
        if (event == null) {
            throw new NotificacionNoRecuperableException("El evento llegó vacío");
        }
        if (event.getEventId() == null || event.getEventId().isBlank()) {
            throw new NotificacionNoRecuperableException("El evento no tiene eventId");
        }
        if (event.getEventType() == null || event.getEventType().isBlank()) {
            throw new NotificacionNoRecuperableException("El evento no tiene eventType");
        }

        NotificacionPayload payload = event.getPayload();
        if (payload == null) {
            throw new NotificacionNoRecuperableException("El evento no tiene payload");
        }

        switch (flujo) {
            case "email" -> {
                if (payload.getTo() == null || payload.getTo().isBlank()) {
                    throw new NotificacionNoRecuperableException(
                            "La notificación email no tiene destinatario");
                }
            }
            case "admission" -> {
                if (payload.getAtencionId() == null) {
                    throw new NotificacionNoRecuperableException(
                            "El ticket de admisión no tiene atencionId");
                }
            }
            case "record" -> {
                if (payload.getAtencionId() == null || payload.getDocumento() == null) {
                    throw new NotificacionNoRecuperableException(
                            "El documento no tiene atencionId o tipo de documento");
                }
            }
            default -> throw new NotificacionNoRecuperableException(
                    "Flujo de notificación desconocido: " + flujo);
        }
    }

    private String describirDestino(String flujo, NotificacionPayload payload) {
        return switch (flujo) {
            case "email" -> "email/push a " + payload.getTo();
            case "admission" -> "ticket de admisión para " + payload.getPacienteId();
            case "record" -> "documento " + payload.getDocumento()
                    + " de la atención " + payload.getAtencionId();
            default -> flujo;
        };
    }
}
