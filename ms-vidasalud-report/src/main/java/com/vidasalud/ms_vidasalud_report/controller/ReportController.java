package com.vidasalud.ms_vidasalud_report.controller;

import com.vidasalud.ms_vidasalud_report.model.ReportAppointmentEvent;
import com.vidasalud.ms_vidasalud_report.repository.ReportAppointmentEventRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
public class ReportController {

    private final ReportAppointmentEventRepository repository;

    @GetMapping("/events")
    public List<ReportAppointmentEvent> getEvents(
            @RequestParam(defaultValue = "7") int days) {
        Instant from = Instant.now().minus(days, ChronoUnit.DAYS);
        return repository.findByEventTimestampAfter(from);
    }

    @GetMapping("/kpis")
    public Map<String, Object> getKpis(
            @RequestParam(defaultValue = "7") int days) {
        Instant from = Instant.now().minus(days, ChronoUnit.DAYS);
        List<ReportAppointmentEvent> events = repository.findByEventTimestampAfter(from);

        Map<String, Long> byEventType = events.stream()
                .collect(Collectors.groupingBy(
                        e -> e.getEventType() != null ? e.getEventType() : "UNKNOWN",
                        Collectors.counting()
                ));

        Map<String, Long> byStatus = events.stream()
                .collect(Collectors.groupingBy(
                        e -> e.getCurrentStatus() != null ? e.getCurrentStatus() : "UNKNOWN",
                        Collectors.counting()
                ));

        Map<String, Long> byService = events.stream()
                .collect(Collectors.groupingBy(
                        e -> e.getServiceName() != null ? e.getServiceName() : "UNSPECIFIED",
                        Collectors.counting()
                ));

        long uniqueAppointments = events.stream()
                .map(ReportAppointmentEvent::getAppointmentId)
                .filter(id -> id != null)
                .distinct()
                .count();

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("periodDays", days);
        response.put("since", from);
        response.put("totalEvents", events.size());
        response.put("uniqueAppointments", uniqueAppointments);
        response.put("eventsByType", byEventType);
        response.put("eventsByStatus", byStatus);
        response.put("eventsByService", byService);
        return response;
    }
}