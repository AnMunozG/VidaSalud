package com.vidasalud.ms_vidasalud_report.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.Instant;

@Entity
@Table(name = "REPORT_APPOINTMENT_EVENTS")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReportAppointmentEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "EVENT_ID", nullable = false, unique = true, length = 100)
    private String eventId;

    @Column(name = "EVENT_TYPE", nullable = false, length = 80)
    private String eventType;

    @Column(name = "APPOINTMENT_ID", nullable = false)
    private Long appointmentId;

    @Column(name = "CENTER_ID")
    private Long centerId;

    @Column(name = "SERVICE_NAME", length = 150)
    private String serviceName;

    @Column(name = "CURRENT_STATUS", length = 40)
    private String currentStatus;

    @Column(name = "EVENT_TIMESTAMP", nullable = false)
    private Instant eventTimestamp;

    @Column(name = "CREATED_AT", nullable = false)
    private Instant createdAt;
}