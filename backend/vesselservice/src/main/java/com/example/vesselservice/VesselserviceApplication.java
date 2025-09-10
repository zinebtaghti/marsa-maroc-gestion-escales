package com.example.vesselservice;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;

/**
 * Vessel Service Application - Microservice pour la gestion des navires
 *
 * @author Marsa Maroc Team
 * @version 1.0.0
 */
@SpringBootApplication
@EnableDiscoveryClient
@EnableJpaAuditing
public class VesselserviceApplication {

	public static void main(String[] args) {
		SpringApplication.run(VesselserviceApplication.class, args);
	}
}