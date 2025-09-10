package com.marsamaroc.terminalservice.config;

import feign.RequestInterceptor;
import feign.RequestTemplate;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

@Component
@Slf4j
public class FeignJwtInterceptor implements RequestInterceptor {

    @Override
    public void apply(RequestTemplate template) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if (authentication instanceof JwtAuthenticationToken) {
            JwtAuthenticationToken jwtAuth = (JwtAuthenticationToken) authentication;
            Jwt jwt = jwtAuth.getToken();
            String token = jwt.getTokenValue();

            log.debug("🔑 Ajout du token JWT à la requête Feign: {}",
                    template.method() + " " + template.url());

            template.header("Authorization", "Bearer " + token);
        } else {
            log.warn("⚠️ Pas de token JWT disponible pour la requête Feign: {}",
                    template.method() + " " + template.url());
        }
    }
}