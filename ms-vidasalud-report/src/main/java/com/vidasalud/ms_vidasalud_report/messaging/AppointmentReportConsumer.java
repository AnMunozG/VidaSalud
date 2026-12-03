package com.vidasalud.ms_vidasalud_report.messaging;

import com.vidasalud.ms_vidasalud_report.model.ReportAppointmentEvent;
import com.vidasalud.ms_vidasalud_report.repository.ReportAppointmentEventRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.time.Instant;
import java.util.UUID;

@Component
@RequiredArgsConstructor
@Slf4j
public class AppointmentReportConsumer {

    private final ObjectMapper objectMapper;
    private final ReportAppointmentEventRepository repository;

    @KafkaListener(
            topics = "appointments.events",
            groupId = "ms-vidasalud-report-group"
    )
    public void consume(String message) {
        try {
            JsonNode root = objectMapper.readTree(message);

            String eventId = textOrDefault(root, "eventId", UUID.randomUUID().toString());
            if (repository.existsByEventId(eventId)) {
                log.info("Evento duplicado ignorado: eventId={}", eventId);
                return;
            }

            String eventType = textOrDefault(root, "eventType", "UNKNOWN_EVENT");
            Long appointmentId = longOrNull(root, "appointmentId");
            if (appointmentId == null) {
                log.warn("Evento sin appointmentId ignorado: payload={}", message);
                return;
            }

            Long centerId = longOrNull(root, "centerId");
            String serviceName = textOrNull(root, "serviceName");
            String currentStatus = textOrNull(root, "currentStatus");
            Instant eventTimestamp = instantOrNow(root, "eventTimestamp");

            ReportAppointmentEvent entity = ReportAppointmentEvent.builder()
                    .eventId(eventId)
                    .eventType(eventType)
                    .appointmentId(appointmentId)
                    .centerId(centerId)
                    .serviceName(serviceName)
                    .currentStatus(currentStatus)
                    .eventTimestamp(eventTimestamp)
                    .createdAt(Instant.now())
                    .build();

            repository.save(entity);
            log.info("Evento guardado en REPORT_APPOINTMENT_EVENTS: eventId={}, appointmentId={}", eventId, appointmentId);
        } catch (Exception ex) {
            log.error("Error procesando mensaje de Kafka en appointments.events: {}", message, ex);
        }
    }

    private String textOrDefault(JsonNode node, String field, String defaultValue) {
        JsonNode val = node.get(field);
        return (val != null && !val.isNull() && !val.asString().isBlank()) ? val.asString() : defaultValue;
    }

    private String textOrNull(JsonNode node, String field) {
        JsonNode val = node.get(field);
        return (val != null && !val.isNull() && !val.asString().isBlank()) ? val.asString() : null;
    }

    private Long longOrNull(JsonNode node, String field) {
        JsonNode val = node.get(field);
        if (val == null || val.isNull()) {
            return null;
        }
        if (val.isNumber()) {
            return val.longValue();
        }
        try {
            return Long.parseLong(val.asString());
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private Instant instantOrNow(JsonNode node, String field) {
        JsonNode val = node.get(field);
        if (val == null || val.isNull() || val.asString().isBlank()) {
            return Instant.now();
        }
        try {
            return Instant.parse(val.asString());
        } catch (Exception e) {
            return Instant.now();
        }
    }
}