package com.vidasalud.ms_vidasalud_notify.service;

import com.rabbitmq.client.Channel;
import com.vidasalud.ms_vidasalud_notify.dto.EventEnvelope;
import com.vidasalud.ms_vidasalud_notify.exception.NotificacionNoRecuperableException;
import com.vidasalud.ms_vidasalud_notify.exception.NotificacionReintentableException;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.amqp.support.AmqpHeaders;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.stereotype.Service;

import java.io.IOException;

/**
 * Consumidores de los tres flujos de notificación.
 *
 * <p>El acuse es manual y depende del tipo de error:</p>
 * <ul>
 *   <li>{@link NotificacionNoRecuperableException}: datos inválidos o flujo
 *       desconocido; se hace {@code basicNack(requeue = false)} para que
 *       RabbitMQ lo enrute a la DLQ.</li>
 *   <li>{@link NotificacionReintentableException} o cualquier fallo
 *       inesperado: se hace {@code basicNack(requeue = true)} para reintentar
 *       la entrega.</li>
 * </ul>
 */
@Service
@RequiredArgsConstructor
public class NotificationListener {

    private static final Logger log = LoggerFactory.getLogger(NotificationListener.class);

    private final NotificacionProcessor processor;

    @RabbitListener(queues = "${app.rabbitmq.queue.email}")
    public void receiveEmail(EventEnvelope event, Channel channel,
                             @Header(AmqpHeaders.DELIVERY_TAG) long deliveryTag) throws IOException {
        procesar("email", event, channel, deliveryTag);
    }

    @RabbitListener(queues = "${app.rabbitmq.queue.admission}")
    public void receiveAdmission(EventEnvelope event, Channel channel,
                                 @Header(AmqpHeaders.DELIVERY_TAG) long deliveryTag) throws IOException {
        procesar("admission", event, channel, deliveryTag);
    }

    @RabbitListener(queues = "${app.rabbitmq.queue.record}")
    public void receiveRecord(EventEnvelope event, Channel channel,
                              @Header(AmqpHeaders.DELIVERY_TAG) long deliveryTag) throws IOException {
        procesar("record", event, channel, deliveryTag);
    }

    private void procesar(String flujo, EventEnvelope event,
                          Channel channel, long deliveryTag) throws IOException {
        try {
            processor.procesar(flujo, event);
        } catch (NotificacionNoRecuperableException e) {
            log.error("Error no recuperable del evento {} en {}: {}. Se envía a DLQ.",
                    idEvento(event), flujo, e.getMessage(), e);
            channel.basicNack(deliveryTag, false, false);
            return;
        } catch (NotificacionReintentableException e) {
            log.warn("Error recuperable del evento {} en {}: {}. Se reintenta.",
                    idEvento(event), flujo, e.getMessage(), e);
            channel.basicNack(deliveryTag, false, true);
            return;
        } catch (Exception e) {
            log.warn("Error inesperado del evento {} en {}: {}. Se reintenta.",
                    idEvento(event), flujo, e.getMessage(), e);
            channel.basicNack(deliveryTag, false, true);
            return;
        }

        channel.basicAck(deliveryTag, false);
        log.info("Evento {} de {} confirmado (ack)", event.getEventId(), flujo);
    }

    private String idEvento(EventEnvelope event) {
        return event != null ? event.getEventId() : "desconocido";
    }
}
