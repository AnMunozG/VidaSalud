package com.vidasalud.ms_vidasalud_report.repository;

import com.vidasalud.ms_vidasalud_report.model.ReportAppointmentEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.Instant;
import java.util.List;

public interface ReportAppointmentEventRepository extends JpaRepository<ReportAppointmentEvent, Long> {
    boolean existsByEventId(String eventId);
    List<ReportAppointmentEvent> findByEventTimestampAfter(Instant from);
}