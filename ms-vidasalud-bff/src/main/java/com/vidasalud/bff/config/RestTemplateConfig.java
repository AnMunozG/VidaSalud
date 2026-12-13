package com.vidasalud.bff.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestTemplate;

import java.time.Duration;

/**
 * Cliente HTTP que el BFF usa para reenviar las peticiones a los microservicios.
 *
 * <p>El {@code ResponseErrorHandler} configurado (que siempre dice "no hay
 * error") es intencional: el proxy debe devolver al frontend el estado y el
 * cuerpo originales del microservicio
 * (incluidos los 4xx/5xx) sin que RestTemplate lance excepciones. Solo los
 * problemas de conectividad (servicio caído) se convierten en 502 en el
 * {@link com.vidasalud.bff.controller.GatewayProxyController}.</p>
 *
 * <p>Los timeouts evitan que una petición quede colgada indefinidamente si el
 * microservicio no responde (por ejemplo, mientras auditoría se reinicia por
 * falta de memoria). Al vencer, se lanza {@code ResourceAccessException} y el
 * proxy responde 502 de inmediato.</p>
 */
@Configuration
public class RestTemplateConfig {

    @Bean
    public RestTemplate restTemplate() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(3));
        factory.setReadTimeout(Duration.ofSeconds(15));

        RestTemplate restTemplate = new RestTemplate(factory);
        restTemplate.setErrorHandler(response -> false);
        return restTemplate;
    }
}