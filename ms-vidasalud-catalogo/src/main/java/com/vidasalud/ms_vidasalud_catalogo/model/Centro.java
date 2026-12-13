package com.vidasalud.ms_vidasalud_catalogo.model;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Table(name = "centro")
@Data
public class Centro {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nombre;
    private String tipo;
    private String direccion;
    private String ciudad;
    private String telefono;
    private Boolean activa;
}