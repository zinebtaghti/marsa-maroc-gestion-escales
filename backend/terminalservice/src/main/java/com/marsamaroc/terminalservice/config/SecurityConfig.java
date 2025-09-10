package com.marsamaroc.terminalservice.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Configuration de sécurité unifiée pour le Terminal Service
 *
 * Configure l'authentification OAuth2/JWT avec Keycloak,
 * la configuration CORS et active la sécurité au niveau des méthodes
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity(prePostEnabled = true)
public class SecurityConfig {

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                // ✅ Configuration CORS unifiée
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                // Désactivation CSRF pour les APIs REST
                .csrf(csrf -> csrf.disable())
                // Configuration de session stateless
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                // Configuration des autorisations
                .authorizeHttpRequests(authz -> authz
                        // Endpoints publics (health check, etc.)
                        .requestMatchers("/actuator/**").permitAll()
                        // Endpoints de test/debug (optionnel, à retirer en production)
                        .requestMatchers("/api/terminals/health").permitAll()
                        // Tous les autres endpoints nécessitent une authentification
                        .anyRequest().authenticated()
                )
                // Configuration OAuth2 Resource Server
                .oauth2ResourceServer(oauth2 -> oauth2
                        .jwt(jwt -> jwt
                                .jwtAuthenticationConverter(jwtAuthenticationConverter())
                        )
                        // Point d'entrée personnalisé pour les erreurs d'authentification
                        .authenticationEntryPoint(new JwtAuthenticationEntryPoint())
                )
                // Configuration des en-têtes de sécurité
                .headers(headers -> headers
                        .frameOptions(frameOptions -> frameOptions.sameOrigin())
                );

        return http.build();
    }

    /**
     * ✅ Configuration CORS unifiée pour Spring Security
     * Remplace la logique des deux configurations séparées
     */
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();

        // ✅ SOLUTION DÉFINITIVE : Utilisez allowedOriginPatterns pour plus de flexibilité
        configuration.setAllowedOriginPatterns(Arrays.asList(
                "http://localhost:4200",      // Angular Dev
                "http://localhost:3000",      // React (si nécessaire)
                "https://*.marsamaroc.ma",    // Production
                "http://localhost:*"          // Tous les ports localhost pour dev
        ));

        // ❌ Alternative directe si vous préférez des origines fixes :
        // configuration.setAllowedOrigins(Arrays.asList("http://localhost:4200"));

        // Méthodes HTTP autorisées
        configuration.setAllowedMethods(Arrays.asList(
                "GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH", "HEAD"
        ));

        // En-têtes autorisés
        configuration.setAllowedHeaders(Arrays.asList("*"));

        // En-têtes exposés au client
        configuration.setExposedHeaders(Arrays.asList(
                "Authorization", "Cache-Control", "Content-Type", "Access-Control-Allow-Origin"
        ));

        // Autoriser les credentials (cookies, authorization headers)
        configuration.setAllowCredentials(true);

        // Durée de cache pour les requêtes preflight OPTIONS
        configuration.setMaxAge(3600L); // 1 heure

        // Application de la configuration à tous les endpoints
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    /**
     * Convertisseur d'authentification JWT pour extraire les rôles de Keycloak
     */
    @Bean
    public JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();

        // Configuration pour extraire les rôles depuis les claims JWT de Keycloak
        converter.setJwtGrantedAuthoritiesConverter(jwt -> {
            // Méthode 1: Extraire les rôles depuis realm_access.roles
            Map<String, Object> realmAccess = jwt.getClaimAsMap("realm_access");
            if (realmAccess != null && realmAccess.get("roles") != null) {
                @SuppressWarnings("unchecked")
                List<String> roles = (List<String>) realmAccess.get("roles");
                return roles.stream()
                        .map(role -> new SimpleGrantedAuthority("ROLE_" + role.toUpperCase()))
                        .collect(Collectors.toList());
            }

            // Méthode 2: Alternative - extraire depuis resource_access si realm_access n'existe pas
            Map<String, Object> resourceAccess = jwt.getClaimAsMap("resource_access");
            if (resourceAccess != null) {
                for (Map.Entry<String, Object> entry : resourceAccess.entrySet()) {
                    @SuppressWarnings("unchecked")
                    Map<String, Object> resource = (Map<String, Object>) entry.getValue();
                    if (resource.get("roles") != null) {
                        @SuppressWarnings("unchecked")
                        List<String> roles = (List<String>) resource.get("roles");
                        return roles.stream()
                                .map(role -> new SimpleGrantedAuthority("ROLE_" + role.toUpperCase()))
                                .collect(Collectors.toList());
                    }
                }
            }

            // Retourner une liste vide si aucun rôle trouvé
            return List.of();
        });

        return converter;
    }
}