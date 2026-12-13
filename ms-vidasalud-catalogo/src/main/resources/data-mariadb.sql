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