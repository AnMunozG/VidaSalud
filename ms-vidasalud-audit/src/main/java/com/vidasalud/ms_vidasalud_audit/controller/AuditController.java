package com.vidasalud.ms_vidasalud_audit.controller;

import com.vidasalud.ms_vidasalud_audit.dto.AuditEventResponseDto;
import com.vidasalud.ms_vidasalud_audit.service.AuditEventService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/audit")
public class AuditController {

    private final AuditEventService auditEventService;

    public AuditController(AuditEventService auditEventService) {
        this.auditEventService = auditEventService;
    }

    @GetMapping("/appointments/{appointmentId}/timeline")
    public ResponseEntity<List<AuditEventResponseDto>> getAppointmentTimeline(
            @PathVariable Long appointmentId
    ) {
        return ResponseEntity.ok(auditEventService.getTimelineByAppointmentId(appointmentId));
    }

    @GetMapping("/events")
    public ResponseEntity<List<AuditEventResponseDto>> searchAuditEvents(
            @RequestParam(required = false) String actorUser,
            @RequestParam(required = false) String eventType,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant to,
            @RequestParam(required = false) Integer limit
    ) {
        return ResponseEntity.ok(auditEventService.searchEvents(actorUser, eventType, from, to, limit));
    }
}