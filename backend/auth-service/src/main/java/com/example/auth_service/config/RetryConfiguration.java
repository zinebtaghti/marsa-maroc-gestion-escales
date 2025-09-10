package com.example.auth_service.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.retry.annotation.EnableRetry;

/**
 * Configuration pour activer les mécanismes de retry de Spring
 */
@Configuration
@EnableRetry
public class RetryConfiguration {
    // La configuration est automatiquement activée par l'annotation @EnableRetry
}