package com.vidasalud.ms_vidasalud_notify.dto;

import java.io.Serializable;

/**
 * Sobre del evento que se consume desde RabbitMQ.
 *
 * <p>La carga útil es un DTO tipado para evitar validaciones y casts sobre
 * {@code Map<String, Object>}.</p>
 */
public class EventEnvelope implements Serializable {
    private String eventId;
    private String eventType;
    private NotificacionPayload payload;

    public EventEnvelope() {}

    public EventEnvelope(String eventId, String eventType, NotificacionPayload payload) {
        this.eventId = eventId;
        this.eventType = eventType;
        this.payload = payload;
    }

    public String getEventId() { return eventId; }
    public void setEventId(String eventId) { this.eventId = eventId; }

    public String getEventType() { return eventType; }
    public void setEventType(String eventType) { this.eventType = eventType; }

    public NotificacionPayload getPayload() { return payload; }
    public void setPayload(NotificacionPayload payload) { this.payload = payload; }
}
