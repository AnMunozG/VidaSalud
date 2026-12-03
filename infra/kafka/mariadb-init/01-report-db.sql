-- MARIADB_DATABASE=audit ya lo crea la imagen; aquí se agrega el esquema de report.
CREATE DATABASE IF NOT EXISTS report;
GRANT ALL PRIVILEGES ON report.* TO 'vidasalud'@'%';
FLUSH PRIVILEGES;
