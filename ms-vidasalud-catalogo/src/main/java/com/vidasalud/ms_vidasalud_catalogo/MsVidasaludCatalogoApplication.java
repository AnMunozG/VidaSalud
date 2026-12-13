package com.vidasalud.ms_vidasalud_catalogo;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication(scanBasePackages = {"com.vidasalud.ms_vidasalud_catalogo", "com.vidasalud.catalogo"})
public class MsVidasaludCatalogoApplication {

	public static void main(String[] args) {
		SpringApplication.run(MsVidasaludCatalogoApplication.class, args);
	}

}
