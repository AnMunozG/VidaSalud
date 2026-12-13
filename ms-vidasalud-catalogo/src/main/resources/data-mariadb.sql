-- Seeds idempotentes de catálogo para MariaDB.
-- INSERT IGNORE: en el primer arranque se insertan; en arranques siguientes
-- (tabla ya poblada con los mismos ids) los duplicados se ignoran silenciosamente.
INSERT IGNORE INTO prestacion (id, nombre, codigo_box, cupos_disponibles, precio, categoria, duracion_min, requiere_box, activa)
VALUES (1, 'Consulta Medicina General', 'BOX-101', 15, 25000.00, 'medicina', 20, TRUE, TRUE);

INSERT IGNORE INTO prestacion (id, nombre, codigo_box, cupos_disponibles, precio, categoria, duracion_min, requiere_box, activa)
VALUES (2, 'Hemograma Completo', 'LAB-02', 30, 12500.00, 'laboratorio', 15, FALSE, TRUE);

INSERT IGNORE INTO prestacion (id, nombre, codigo_box, cupos_disponibles, precio, categoria, duracion_min, requiere_box, activa)
VALUES (3, 'Radiografía de Tórax', 'RX-01', 8, 35000.00, 'medicina', 20, TRUE, TRUE);

INSERT IGNORE INTO prestacion (id, nombre, codigo_box, cupos_disponibles, precio, categoria, duracion_min, requiere_box, activa)
VALUES (4, 'Atención Odontológica', 'BOX-204', 5, 40000.00, 'dental', 30, TRUE, TRUE);

INSERT IGNORE INTO centro (id, nombre, tipo, direccion, ciudad, telefono, activa)
VALUES (1, 'CESFAM Juan Pablo II', 'cesfam', 'Av. Las Torres 1200, Puente Alto', 'Santiago', '+56 2 2123 4500', TRUE);
INSERT IGNORE INTO centro (id, nombre, tipo, direccion, ciudad, telefono, activa)
VALUES (2, 'CESFAM Pedro Aguirre Cerda', 'cesfam', 'Vicuña Mackenna 3800, La Florida', 'Santiago', '+56 2 2345 6710', TRUE);
INSERT IGNORE INTO centro (id, nombre, tipo, direccion, ciudad, telefono, activa)
VALUES (3, 'SAPU Los Aromos', 'sapu', 'Los Aromos 850, Maipú', 'Santiago', '+56 2 2567 8899', TRUE);
INSERT IGNORE INTO centro (id, nombre, tipo, direccion, ciudad, telefono, activa)
VALUES (4, 'Clínica Dental Sonrisa', 'dental', 'Av. Providencia 2350, Providencia', 'Santiago', '+56 2 2789 1122', TRUE);
INSERT IGNORE INTO centro (id, nombre, tipo, direccion, ciudad, telefono, activa)
VALUES (5, 'Clínica Dental Belén', 'dental', 'Merced 636, Valparaíso', 'Valparaíso', '+56 32 2450 3344', TRUE);
INSERT IGNORE INTO centro (id, nombre, tipo, direccion, ciudad, telefono, activa)
VALUES (6, 'CESFAM Marta Colvin', 'cesfam', 'Gran Avenida 5610, San Miguel', 'Santiago', '+56 2 2890 5566', TRUE);
-- ── Boxes clínicos ─────────────────────────────────────────
-- Códigos estables usados por atenciones.codigo_box. Cada centro tiene sus
-- propios boxes; los centros dentales usan boxes de tipo dental.
INSERT IGNORE INTO box_clinico (id, codigo, nombre, centro_id, tipo, activo) VALUES
(1,  'BOX-101', 'Box 1',  1, 'atencion', TRUE),
(2,  'BOX-102', 'Box 2',  1, 'atencion', TRUE),
(3,  'BOX-103', 'Box 3',  1, 'atencion', TRUE),
(4,  'BOX-104', 'Box 4',  1, 'atencion', TRUE),
(5,  'BOX-105', 'Box 5',  1, 'atencion', TRUE),
(6,  'BOX-201', 'Box 1',  2, 'atencion', TRUE),
(7,  'BOX-202', 'Box 2',  2, 'atencion', TRUE),
(8,  'BOX-203', 'Box 3',  2, 'atencion', TRUE),
(9,  'BOX-204', 'Box 4',  2, 'atencion', TRUE),
(10, 'BOX-205', 'Box 5',  2, 'atencion', TRUE),
(11, 'BOX-301', 'Box 1',  3, 'atencion', TRUE),
(12, 'BOX-302', 'Box 2',  3, 'atencion', TRUE),
(13, 'BOX-303', 'Box 3',  3, 'atencion', TRUE),
(14, 'BOX-304', 'Box 4',  3, 'atencion', TRUE),
(15, 'BOX-305', 'Box 5',  3, 'atencion', TRUE),
(16, 'BOX-401', 'Box Dental 1', 4, 'dental', TRUE),
(17, 'BOX-402', 'Box Dental 2', 4, 'dental', TRUE),
(18, 'BOX-403', 'Box Dental 3', 4, 'dental', TRUE),
(19, 'BOX-404', 'Box Dental 4', 4, 'dental', TRUE),
(20, 'BOX-501', 'Box Dental 1', 5, 'dental', TRUE),
(21, 'BOX-502', 'Box Dental 2', 5, 'dental', TRUE),
(22, 'BOX-503', 'Box Dental 3', 5, 'dental', TRUE),
(23, 'BOX-504', 'Box Dental 4', 5, 'dental', TRUE),
(24, 'BOX-601', 'Box 1',  6, 'atencion', TRUE),
(25, 'BOX-602', 'Box 2',  6, 'atencion', TRUE),
(26, 'BOX-603', 'Box 3',  6, 'atencion', TRUE),
(27, 'BOX-604', 'Box 4',  6, 'atencion', TRUE),
(28, 'BOX-605', 'Box 5',  6, 'atencion', TRUE);
