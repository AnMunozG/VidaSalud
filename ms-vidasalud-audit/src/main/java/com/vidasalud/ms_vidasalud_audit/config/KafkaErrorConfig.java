package com.vidasalud.ms_vidasalud_audit.config;

import org.apache.kafka.common.TopicPartition;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.listener.CommonErrorHandler;
import org.springframework.kafka.listener.DeadLetterPublishingRecoverer;
import org.springframework.kafka.listener.DefaultErrorHandler;
import org.springframework.util.backoff.FixedBackOff;

@Configuration
public class KafkaErrorConfig {

    private static final Logger log = LoggerFactory.getLogger(KafkaErrorConfig.class);

    @Value("${app.kafka.topics.dlt:appointments.events.audit.DLT}")
    private String dltTopic;

    @Bean
    public CommonErrorHandler kafkaErrorHandler(KafkaTemplate<Object, Object> kafkaTemplate) {
        DeadLetterPublishingRecoverer recoverer = new DeadLetterPublishingRecoverer(
                kafkaTemplate,
                (record, ex) -> {
                    log.warn(
                            "Enviando mensaje a DLT={} tras error en topic={}, partition={}, offset={}: {}",
                            dltTopic,
                            record.topic(),
                            record.partition(),
                            record.offset(),
                            ex.getMessage()
                    );
                    return new TopicPartition(dltTopic, record.partition());
                }
        );

        // 2 reintentos adicionales (3 intentos en total) con 1 segundo de espera entre cada uno
        FixedBackOff backOff = new FixedBackOff(1000L, 2L);
        return new DefaultErrorHandler(recoverer, backOff);
    }
}