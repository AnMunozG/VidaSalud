package com.vidasalud.ms_vidasalud_audit.repository;

import com.vidasalud.ms_vidasalud_audit.entity.AuditEvent;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;

public interface AuditEventRepository extends JpaRepository<AuditEvent, Long> {

    boolean existsByEventId(String eventId);

    List<AuditEvent> findByAppointmentIdOrderByEventTimestampAsc(Long appointmentId);

    @Query("""
            SELECT a
            FROM AuditEvent a
            WHERE (:actorUser IS NULL OR :actorUser = '' OR LOWER(a.actorUser) LIKE LOWER(CONCAT('%', :actorUser, '%')))
              AND (:eventType IS NULL OR :eventType = '' OR a.eventType = :eventType)
              AND (:fromTs IS NULL OR a.eventTimestamp >= :fromTs)
              AND (:toTs IS NULL OR a.eventTimestamp <= :toTs)
            ORDER BY a.eventTimestamp DESC
            """)
    List<AuditEvent> searchEvents(
            @Param("actorUser") String actorUser,
            @Param("eventType") String eventType,
            @Param("fromTs") Instant fromTs,
            @Param("toTs") Instant toTs,
            Pageable pageable
    );
}