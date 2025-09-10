package com.example.auth_service.config;

import feign.RequestInterceptor;
import feign.RequestTemplate;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cloud.openfeign.EnableFeignClients;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;

/**
 * Configuration Feign pour le Auth Service
 */
@Configuration
@EnableFeignClients(basePackages = "com.example.auth_service.client") // 🔥 AJOUTÉ
@Slf4j
public class FeignConfig {

    @Bean
    public RequestInterceptor requestInterceptor() {
        return new JwtRequestInterceptor();
    }

    @Slf4j
    public static class JwtRequestInterceptor implements RequestInterceptor {

        @Override
        public void apply(RequestTemplate template) {
            try {
                Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

                if (authentication != null && authentication.getPrincipal() instanceof Jwt) {
                    Jwt jwt = (Jwt) authentication.getPrincipal();
                    String tokenValue = jwt.getTokenValue();

                    template.header("Authorization", "Bearer " + tokenValue);
                    log.debug("JWT token propagated to Feign request: {} {}",
                            template.method(), template.url());
                } else {
                    log.debug("No JWT token available for Feign request: {} {}",
                            template.method(), template.url());
                }
            } catch (Exception e) {
                log.warn("Error propagating JWT token to Feign request", e);
            }
        }
    }
}