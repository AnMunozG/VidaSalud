package com.vidasalud.ms_vidasalud_catalogo.model;

import jakarta.persistence.*;
import lombok.Data;

/**
 * Box clínico operativo de un centro.
 *
 * <p>{@code codigo} es el identificador estable que se guarda en
 * {@code atenciones.codigo_box} (por ejemplo {@code BOX-101}). El nombre es
 * solo para mostrar en la UI.</p>
 */
@Entity
@Table(name = "box_clinico")
@Data
public class Box {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String codigo;

    @Column(nullable = false, length = 120)
    private String nombre;

    @Column(name = "centro_id", nullable = false)
    private Long centroId;

    private String tipo; // atencion, dental, procedimiento

    private Boolean activo;
}
