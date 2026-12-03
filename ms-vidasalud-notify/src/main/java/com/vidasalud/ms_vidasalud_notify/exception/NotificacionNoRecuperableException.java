package com.vidasalud.ms_vidasalud_notify.exception;

/**
 * Error definitivo: el mensaje no se puede procesar aunque se reintente
 * (datos inválidos, flujo desconocido, etc.). Se envía a la DLQ.
 */
public class NotificacionNoRecuperableException extends RuntimeException {

    public NotificacionNoRecuperableException(String message) {
        super(message);
    }

    public NotificacionNoRecuperableException(String message, Throwable cause) {
        super(message, cause);
    }
}
