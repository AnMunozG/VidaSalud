package com.vidasalud.ms_vidasalud_notify.config;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.DirectExchange;
import org.springframework.amqp.core.ExchangeBuilder;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.QueueBuilder;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.support.converter.DefaultJackson2JavaTypeMapper;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Topología de notificaciones: 3 colas de flujo + sus 3 DLQ.
 *
 * <pre>
 * Cola              Propósito                                        DLQ                    Direct         Topic
 * q.cmd.email       Email/push al paciente                           q.cmd.email.dlq        email.send     email.*
 * q.cmd.admission   Ticket de admisión / llamado a box clínico       q.cmd.admission.dlq    admission.ticket admission.#
 * q.cmd.record      Generación de PDF (comprobante/resumen)          q.cmd.record.dlq       record.gen     record.*
 * </pre>
 *
 * <p>Sólo ms-vidasalud-notify declara las colas, las DLQ y los bindings.
 * ms-vidasalud-atenciones únicamente declara el exchange directo al que
 * publica, para no duplicar la topología.</p>
 *
 * <p>Las colas principales se enlazan a un exchange direct y a uno topic.
 * Las DLQ sólo existen en el exchange por defecto (se enrutan por nombre de
 * cola), por lo que un mensaje rechazado nunca vuelve al flujo original.</p>
 *
 * <p>Todos los nombres se configuran en {@code application.properties}; así
 * ambos servicios usan los mismos valores sin repetir constantes en el código.</p>
 */
@Configuration
public class RabbitMQConfig {

    @Value("${app.rabbitmq.exchange.direct}")
    private String exchangeDirect;

    @Value("${app.rabbitmq.exchange.topic}")
    private String exchangeTopic;

    @Value("${app.rabbitmq.queue.email}")
    private String queueEmail;

    @Value("${app.rabbitmq.dlq.email}")
    private String dlqEmail;

    @Value("${app.rabbitmq.routing-key.email}")
    private String routingKeyEmailDirect;

    @Value("${app.rabbitmq.routing-key.email-topic}")
    private String routingKeyEmailTopic;

    @Value("${app.rabbitmq.queue.admission}")
    private String queueAdmission;

    @Value("${app.rabbitmq.dlq.admission}")
    private String dlqAdmission;

    @Value("${app.rabbitmq.routing-key.admission}")
    private String routingKeyAdmissionDirect;

    @Value("${app.rabbitmq.routing-key.admission-topic}")
    private String routingKeyAdmissionTopic;

    @Value("${app.rabbitmq.queue.record}")
    private String queueRecord;

    @Value("${app.rabbitmq.dlq.record}")
    private String dlqRecord;

    @Value("${app.rabbitmq.routing-key.record}")
    private String routingKeyRecordDirect;

    @Value("${app.rabbitmq.routing-key.record-topic}")
    private String routingKeyRecordTopic;

    @Bean
    public DirectExchange notifyDirectExchange() {
        return ExchangeBuilder.directExchange(exchangeDirect).durable(true).build();
    }

    @Bean
    public TopicExchange notifyTopicExchange() {
        return ExchangeBuilder.topicExchange(exchangeTopic).durable(true).build();
    }

    // ------------------------------------------------------------------
    // Flujo email
    // ------------------------------------------------------------------

    @Bean
    public Queue emailQueue() {
        return QueueBuilder.durable(queueEmail)
                .withArgument("x-dead-letter-exchange", "")
                .withArgument("x-dead-letter-routing-key", dlqEmail)
                .build();
    }

    @Bean
    public Queue emailDeadLetterQueue() {
        return QueueBuilder.durable(dlqEmail).build();
    }

    @Bean
    public Binding emailDirectBinding() {
        return BindingBuilder.bind(emailQueue()).to(notifyDirectExchange()).with(routingKeyEmailDirect);
    }

    @Bean
    public Binding emailTopicBinding() {
        return BindingBuilder.bind(emailQueue()).to(notifyTopicExchange()).with(routingKeyEmailTopic);
    }

    // ------------------------------------------------------------------
    // Flujo admission
    // ------------------------------------------------------------------

    @Bean
    public Queue admissionQueue() {
        return QueueBuilder.durable(queueAdmission)
                .withArgument("x-dead-letter-exchange", "")
                .withArgument("x-dead-letter-routing-key", dlqAdmission)
                .build();
    }

    @Bean
    public Queue admissionDeadLetterQueue() {
        return QueueBuilder.durable(dlqAdmission).build();
    }

    @Bean
    public Binding admissionDirectBinding() {
        return BindingBuilder.bind(admissionQueue()).to(notifyDirectExchange()).with(routingKeyAdmissionDirect);
    }

    @Bean
    public Binding admissionTopicBinding() {
        return BindingBuilder.bind(admissionQueue()).to(notifyTopicExchange()).with(routingKeyAdmissionTopic);
    }

    // ------------------------------------------------------------------
    // Flujo record
    // ------------------------------------------------------------------

    @Bean
    public Queue recordQueue() {
        return QueueBuilder.durable(queueRecord)
                .withArgument("x-dead-letter-exchange", "")
                .withArgument("x-dead-letter-routing-key", dlqRecord)
                .build();
    }

    @Bean
    public Queue recordDeadLetterQueue() {
        return QueueBuilder.durable(dlqRecord).build();
    }

    @Bean
    public Binding recordDirectBinding() {
        return BindingBuilder.bind(recordQueue()).to(notifyDirectExchange()).with(routingKeyRecordDirect);
    }

    @Bean
    public Binding recordTopicBinding() {
        return BindingBuilder.bind(recordQueue()).to(notifyTopicExchange()).with(routingKeyRecordTopic);
    }

    /**
     * El consumidor es quien deserializa, por lo que fuerza el tipo del
     * parámetro del listener en vez de confiar en la cabecera {@code __TypeId__}
     * (que apunta a la clase del microservicio productor).
     */
    @Bean
    public Jackson2JsonMessageConverter messageConverter() {
        Jackson2JsonMessageConverter converter = new Jackson2JsonMessageConverter();
        DefaultJackson2JavaTypeMapper mapper = new DefaultJackson2JavaTypeMapper();
        mapper.setTypePrecedence(DefaultJackson2JavaTypeMapper.TypePrecedence.INFERRED);
        converter.setJavaTypeMapper(mapper);
        return converter;
    }
}
