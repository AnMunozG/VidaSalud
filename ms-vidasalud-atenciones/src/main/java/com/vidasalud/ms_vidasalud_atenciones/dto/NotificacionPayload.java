package com.vidasalud.ms_vidasalud_atenciones.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;

/**
 * Carga tipada de una notificación de atención.
 *
 * <p>Debe mantener los mismos campos que el DTO homólogo de
 * ms-vidasalud-notify para que el conversor JSON los mapee sin problemas.</p>
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NotificacionPayload implements Serializable {

    private Long atencionId;
    private String pacienteId;
    private String pacienteNombre;
    private String to;
    private Long prestacionId;
    private String fechaHora;
    private String estado;
    private Long centroId;
    private String subject;
    private String body;
    private String documento;
}
