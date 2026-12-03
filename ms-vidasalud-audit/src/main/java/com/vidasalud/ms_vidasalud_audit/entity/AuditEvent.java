package com.vidasalud.ms_vidasalud_audit.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(
    name = "AUDIT_EVENTS",
    indexes = {
        @Index(name = "IDX_AUDIT_APPOINTMENT", columnList = "APPOINTMENT_ID"),
        @Index(name = "IDX_AUDIT_ACTOR_USER", columnList = "ACTOR_USER"),
        @Index(name = "IDX_AUDIT_EVENT_TYPE", columnList = "EVENT_TYPE"),
        @Index(name = "IDX_AUDIT_EVENT_TS", columnList = "EVENT_TIMESTAMP")
    }
)
public class AuditEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ID", nullable = false)
    private Long id;

    @Column(name = "EVENT_ID", nullable = false, unique = true, length = 100)
    private String eventId;

    @Column(name = "APPOINTMENT_ID", nullable = false)
    private Long appointmentId;

    @Column(name = "EVENT_TYPE", nullable = false, length = 80)
    private String eventType;

    @Column(name = "ACTOR_USER", length = 150)
    private String actorUser;

    @Column(name = "ACTOR_ROLE", length = 60)
    private String actorRole;

    @Column(name = "EVENT_TIMESTAMP", nullable = false)
    private Instant eventTimestamp;

    @Column(name = "ORIGIN", length = 120)
    private String origin;

    @Column(name = "CENTER_ID")
    private Long centerId;

    @Column(name = "PAYLOAD_JSON", nullable = false, columnDefinition = "LONGTEXT")
    private String payloadJson;

    @Column(name = "CREATED_AT", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = Instant.now();
        }
        if (this.eventTimestamp == null) {
            this.eventTimestamp = this.createdAt;
        }
    }

    public AuditEvent() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getEventId() {
        return eventId;
    }

    public void setEventId(String eventId) {
        this.eventId = eventId;
    }

    public Long getAppointmentId() {
        return appointmentId;
    }

    public void setAppointmentId(Long appointmentId) {
        this.appointmentId = appointmentId;
    }

    public String getEventType() {
        return eventType;
    }

    public void setEventType(String eventType) {
        this.eventType = eventType;
    }

    public String getActorUser() {
        return actorUser;
    }

    public void setActorUser(String actorUser) {
        this.actorUser = actorUser;
    }

    public String getActorRole() {
        return actorRole;
    }

    public void setActorRole(String actorRole) {
        this.actorRole = actorRole;
    }

    public Instant getEventTimestamp() {
        return eventTimestamp;
    }

    public void setEventTimestamp(Instant eventTimestamp) {
        this.eventTimestamp = eventTimestamp;
    }

    public String getOrigin() {
        return origin;
    }

    public void setOrigin(String origin) {
        this.origin = origin;
    }

    public Long getCenterId() {
        return centerId;
    }

    public void setCenterId(Long centerId) {
        this.centerId = centerId;
    }

    public String getPayloadJson() {
        return payloadJson;
    }

    public void setPayloadJson(String payloadJson) {
        this.payloadJson = payloadJson;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}