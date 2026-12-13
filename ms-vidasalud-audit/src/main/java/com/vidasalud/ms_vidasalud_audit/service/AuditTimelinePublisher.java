package com.vidasalud.ms_vidasalud_audit.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vidasalud.ms_vidasalud_audit.entity.AuditEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import java.util.LinkedHashMap;
import java.util.Map;

@Component
public class AuditTimelinePublisher {

    private static final Logger log = LoggerFactory.getLogger(AuditTimelinePublisher.class);

    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper;
    private final String topic;

    public AuditTimelinePublisher(
            KafkaTemplate<String, String> kafkaTemplate,
            ObjectMapper objectMapper,
            @Value("${app.kafka.topics.audit-timeline}") String topic
    ) {
        this.kafkaTemplate = kafkaTemplate;
        this.objectMapper = objectMapper;
        this.topic = topic;
    }

    public void publish(AuditEvent event) {
        if (event == null) {
            return;
        }
        try {
            String key = event.getAppointmentId() != null ? String.valueOf(event.getAppointmentId()) : event.getEventId();
            String json = objectMapper.writeValueAsString(buildPayload(event));

            kafkaTemplate.send(topic, key, json).whenComplete((result, ex) -> {
                if (ex != null) {
                    log.warn("No se pudo publicar evento en {}. eventId={}, appointmentId={}: {}",
                            topic, event.getEventId(), event.getAppointmentId(), ex.getMessage());
                } else if (result != null && result.getRecordMetadata() != null) {
                    log.info("Evento de auditoria publicado en {}. eventId={}, partition={}, offset={}",
                            topic, event.getEventId(), result.getRecordMetadata().partition(), result.getRecordMetadata().offset());
                } else {
                    log.info("Evento de auditoria publicado en {}. eventId={}", topic, event.getEventId());
                }
            });
        } catch (RuntimeException | JsonProcessingException ex) {
            // Best-effort: la persistencia en BD ya ocurrio y no debe revertirse por un fallo de publicacion.
            log.warn("No se pudo serializar/publicar evento de auditoria en {}. eventId={}: {}",
                    topic, event.getEventId(), ex.getMessage());
        }
    }

    private Map<String, Object> buildPayload(AuditEvent event) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("eventId", event.getEventId());
        payload.put("appointmentId", event.getAppointmentId());
        payload.put("eventType", event.getEventType());
        payload.put("actorUser", event.getActorUser());
        payload.put("actorRole", event.getActorRole());
        payload.put("eventTimestamp", event.getEventTimestamp());
        payload.put("origin", event.getOrigin());
        payload.put("centerId", event.getCenterId());
        payload.put("payloadJson", event.getPayloadJson());
        payload.put("auditRecordId", event.getId());
        payload.put("createdAt", event.getCreatedAt());
        return payload;
    }
}
