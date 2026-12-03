-- Esquema de reportería (MariaDB). Idempotente: se ejecuta en cada arranque.
CREATE TABLE IF NOT EXISTS report_appointment_events (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    event_id        VARCHAR(100) NOT NULL,
    event_type      VARCHAR(80)  NOT NULL,
    appointment_id  BIGINT       NOT NULL,
    center_id       BIGINT,
    service_name    VARCHAR(150),
    current_status  VARCHAR(40),
    event_timestamp DATETIME(6)  NOT NULL,
    created_at      DATETIME(6)  NOT NULL,
    CONSTRAINT uk_report_event_id UNIQUE (event_id),
    INDEX idx_report_event_ts (event_timestamp),
    INDEX idx_report_appointment (appointment_id)
);
