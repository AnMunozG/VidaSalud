-- Esquema de auditoría (MariaDB). Idempotente: se ejecuta en cada arranque.
-- Nombres en minúsculas: en Linux MariaDB distingue mayúsculas en tablas y
-- Spring los emite en minúsculas (AUDIT_EVENTS -> audit_events).
CREATE TABLE IF NOT EXISTS audit_events (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    event_id        VARCHAR(100) NOT NULL,
    appointment_id  BIGINT       NOT NULL,
    event_type      VARCHAR(80)  NOT NULL,
    actor_user      VARCHAR(150),
    actor_role      VARCHAR(60),
    event_timestamp DATETIME(6)  NOT NULL,
    origin          VARCHAR(120),
    center_id       BIGINT,
    payload_json    LONGTEXT     NOT NULL,
    created_at      DATETIME(6)  NOT NULL,
    CONSTRAINT uk_audit_event_id UNIQUE (event_id),
    INDEX idx_audit_appointment (appointment_id),
    INDEX idx_audit_actor_user (actor_user),
    INDEX idx_audit_event_type (event_type),
    INDEX idx_audit_event_ts (event_timestamp)
);
