package com.vidasalud.ms_vidasalud_atenciones.config;

import org.springframework.amqp.core.DirectExchange;
import org.springframework.amqp.core.ExchangeBuilder;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Infraestructura mínima del lado productor.
 *
 * <p>Sólo se declara el exchange directo al que publica este servicio. La
 * topología completa (colas, DLQ y bindings) la declara ms-vidasalud-notify,
 * que es el consumidor y dueño de esas reglas.</p>
 *
 * <p>Los nombres se toman de {@code application.properties} para no repetir
 * constantes entre ambos microservicios.</p>
 */
@Configuration
public class RabbitMQConfig {

    @Value("${app.rabbitmq.exchange.direct}")
    private String exchangeDirect;

    @Bean
    public DirectExchange notifyDirectExchange() {
        return ExchangeBuilder.directExchange(exchangeDirect).durable(true).build();
    }

    /**
     * El productor sólo serializa a JSON. La precedencia de tipos se configura
     * en el conversor del consumidor (ms-vidasalud-notify), que es quien
     * deserializa.
     */
    @Bean
    public Jackson2JsonMessageConverter messageConverter() {
        return new Jackson2JsonMessageConverter();
    }
}
