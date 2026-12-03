package com.vidasalud.ms_vidasalud_notify.exception;

/**
 * Error transitorio: conviene reintentar la entrega (por ejemplo, una
 * dependencia externa temporalmente no disponible). El mensaje se reencola.
 */
public class NotificacionReintentableException extends RuntimeException {

    public NotificacionReintentableException(String message) {
        super(message);
    }

    public NotificacionReintentableException(String message, Throwable cause) {
        super(message, cause);
    }
}
