INSERT INTO prestacion (nombre, codigo_box, cupos_disponibles, precio, categoria, duracion_min, requiere_box, activa) 
VALUES ('Consulta Medicina General', 'BOX-101', 15, 25000.00, 'medicina', 20, TRUE, TRUE);

INSERT INTO prestacion (nombre, codigo_box, cupos_disponibles, precio, categoria, duracion_min, requiere_box, activa) 
VALUES ('Hemograma Completo', 'LAB-02', 30, 12500.00, 'laboratorio', 15, FALSE, TRUE);

INSERT INTO prestacion (nombre, codigo_box, cupos_disponibles, precio, categoria, duracion_min, requiere_box, activa) 
VALUES ('Radiografía de Tórax', 'RX-01', 8, 35000.00, 'medicina', 20, TRUE, TRUE);

INSERT INTO prestacion (nombre, codigo_box, cupos_disponibles, precio, categoria, duracion_min, requiere_box, activa) 
VALUES ('Atención Odontológica', 'BOX-204', 5, 40000.00, 'dental', 30, TRUE, TRUE);

INSERT INTO centro (nombre, tipo, direccion, ciudad, telefono, activa) VALUES ('CESFAM Juan Pablo II', 'cesfam', 'Av. Las Torres 1200, Puente Alto', 'Santiago', '+56 2 2123 4500', TRUE);
INSERT INTO centro (nombre, tipo, direccion, ciudad, telefono, activa) VALUES ('CESFAM Pedro Aguirre Cerda', 'cesfam', 'Vicuña Mackenna 3800, La Florida', 'Santiago', '+56 2 2345 6710', TRUE);
INSERT INTO centro (nombre, tipo, direccion, ciudad, telefono, activa) VALUES ('SAPU Los Aromos', 'sapu', 'Los Aromos 850, Maipú', 'Santiago', '+56 2 2567 8899', TRUE);
INSERT INTO centro (nombre, tipo, direccion, ciudad, telefono, activa) VALUES ('Clínica Dental Sonrisa', 'dental', 'Av. Providencia 2350, Providencia', 'Santiago', '+56 2 2789 1122', TRUE);
INSERT INTO centro (nombre, tipo, direccion, ciudad, telefono, activa) VALUES ('Clínica Dental Belén', 'dental', 'Merced 636, Valparaíso', 'Valparaíso', '+56 32 2450 3344', TRUE);
INSERT INTO centro (nombre, tipo, direccion, ciudad, telefono, activa) VALUES ('CESFAM Marta Colvin', 'cesfam', 'Gran Avenida 5610, San Miguel', 'Santiago', '+56 2 2890 5566', TRUE);
-- Boxes clínicos (perfil H2 local).
INSERT INTO box_clinico (codigo, nombre, centro_id, tipo, activo) VALUES ('BOX-101', 'Box 1', 1, 'atencion', TRUE);
INSERT INTO box_clinico (codigo, nombre, centro_id, tipo, activo) VALUES ('BOX-102', 'Box 2', 1, 'atencion', TRUE);
INSERT INTO box_clinico (codigo, nombre, centro_id, tipo, activo) VALUES ('BOX-103', 'Box 3', 1, 'atencion', TRUE);
INSERT INTO box_clinico (codigo, nombre, centro_id, tipo, activo) VALUES ('BOX-201', 'Box 1', 2, 'atencion', TRUE);
INSERT INTO box_clinico (codigo, nombre, centro_id, tipo, activo) VALUES ('BOX-202', 'Box 2', 2, 'atencion', TRUE);
INSERT INTO box_clinico (codigo, nombre, centro_id, tipo, activo) VALUES ('BOX-203', 'Box 3', 2, 'atencion', TRUE);
INSERT INTO box_clinico (codigo, nombre, centro_id, tipo, activo) VALUES ('BOX-301', 'Box 1', 3, 'atencion', TRUE);
INSERT INTO box_clinico (codigo, nombre, centro_id, tipo, activo) VALUES ('BOX-302', 'Box 2', 3, 'atencion', TRUE);
INSERT INTO box_clinico (codigo, nombre, centro_id, tipo, activo) VALUES ('BOX-303', 'Box 3', 3, 'atencion', TRUE);
INSERT INTO box_clinico (codigo, nombre, centro_id, tipo, activo) VALUES ('BOX-401', 'Box Dental 1', 4, 'dental', TRUE);
INSERT INTO box_clinico (codigo, nombre, centro_id, tipo, activo) VALUES ('BOX-402', 'Box Dental 2', 4, 'dental', TRUE);
INSERT INTO box_clinico (codigo, nombre, centro_id, tipo, activo) VALUES ('BOX-501', 'Box Dental 1', 5, 'dental', TRUE);
INSERT INTO box_clinico (codigo, nombre, centro_id, tipo, activo) VALUES ('BOX-502', 'Box Dental 2', 5, 'dental', TRUE);
INSERT INTO box_clinico (codigo, nombre, centro_id, tipo, activo) VALUES ('BOX-601', 'Box 1', 6, 'atencion', TRUE);
INSERT INTO box_clinico (codigo, nombre, centro_id, tipo, activo) VALUES ('BOX-602', 'Box 2', 6, 'atencion', TRUE);
INSERT INTO box_clinico (codigo, nombre, centro_id, tipo, activo) VALUES ('BOX-603', 'Box 3', 6, 'atencion', TRUE);
