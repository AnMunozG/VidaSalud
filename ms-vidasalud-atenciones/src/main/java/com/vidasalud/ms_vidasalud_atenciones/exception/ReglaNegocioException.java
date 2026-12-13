package com.vidasalud.ms_vidasalud_atenciones.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;

/**
 * Error de negocio con un estado HTTP explícito. El controlador de errores lo
 * traduce a un JSON {@code {"error": codigo, "mensaje": detalle}}.
 */
@Getter
public class ReglaNegocioException extends RuntimeException {

    private final HttpStatus status;
    private final String codigo;

    public ReglaNegocioException(HttpStatus status, String codigo, String mensaje) {
        super(mensaje);
        this.status = status;
        this.codigo = codigo;
    }
}
