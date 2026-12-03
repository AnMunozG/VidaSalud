package com.vidasalud.ms_vidasalud_audit.consumer;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vidasalud.ms_vidasalud_audit.dto.AppointmentAuditEventDto;
import com.vidasalud.ms_vidasalud_audit.service.AuditEventService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.support.KafkaHeaders;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Component;

@Component
public class AppointmentEventConsumer {

    private static final Logger log = LoggerFactory.getLogger(AppointmentEventConsumer.class);

    private final ObjectMapper objectMapper;
    private final AuditEventService auditEventService;

    public AppointmentEventConsumer(ObjectMapper objectMapper, AuditEventService auditEventService) {
        this.objectMapper = objectMapper;
        this.auditEventService = auditEventService;
    }

    @KafkaListener(
            topics = "${app.kafka.topics.appointments-events}",
            groupId = "${spring.kafka.consumer.group-id}"
    )
    public void onMessage(
            @Payload String message,
            @Header(name = KafkaHeaders.RECEIVED_TOPIC, required = false) String topic,
            @Header(name = KafkaHeaders.OFFSET, required = false) Long offset
    ) {
        log.debug("Mensaje recibido en Kafka. topic={}, offset={}", topic, offset);

        if (message == null || message.isBlank()) {
            throw new IllegalArgumentException("Mensaje vacio recibido en Kafka");
        }

        try {
            AppointmentAuditEventDto eventDto = objectMapper.readValue(message, AppointmentAuditEventDto.class);
            auditEventService.recordEvent(eventDto, message);
        } catch (JsonProcessingException ex) {
            throw new IllegalArgumentException("JSON invalido en evento de auditoria: " + message, ex);
        }
    }
}