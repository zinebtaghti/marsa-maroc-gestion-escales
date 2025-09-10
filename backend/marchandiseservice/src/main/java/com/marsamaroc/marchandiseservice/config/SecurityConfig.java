package com.marsamaroc.marchandiseservice.config;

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
 * Configuration de sécurité unifiée pour le Marchandise Service
 *
 * Cette classe combine :
 * - Configuration OAuth2/JWT avec Keycloak
 * - Configuration CORS pour Angular
 * - Sécurité au niveau des méthodes
 * - Points d'accès publics (actuator, swagger, etc.)
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity(prePostEnabled = true)
public class SecurityConfig {

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                // === CONFIGURATION CORS ===
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))

                // === DÉSACTIVATION CSRF (API REST) ===
                .csrf(csrf -> csrf.disable())

                // === GESTION DES SESSIONS (STATELESS) ===
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))

                // === AUTORISATION DES REQUÊTES ===
                .authorizeHttpRequests(authz -> authz
                        // Endpoints publics (sans authentification)
                        .requestMatchers("/actuator/**").permitAll()                    // Spring Actuator
                        .requestMatchers("/h2-console/**").permitAll()                  // Console H2 (dev uniquement)
                        .requestMatchers("/swagger-ui/**", "/v3/api-docs/**").permitAll() // Swagger/OpenAPI
                        .requestMatchers("/debug/**").permitAll()                       // Debug temporaire
                        .requestMatchers("/error").permitAll()                          // Pages d'erreur

                        // Tous les autres endpoints nécessitent une authentification
                        .anyRequest().authenticated()
                )

                // === CONFIGURATION OAUTH2 RESOURCE SERVER ===
                .oauth2ResourceServer(oauth2 -> oauth2
                        .jwt(jwt -> jwt
                                .jwtAuthenticationConverter(jwtAuthenticationConverter())
                        )
                        .authenticationEntryPoint(new JwtAuthenticationEntryPoint())
                )

                // === CONFIGURATION DES HEADERS DE SÉCURITÉ ===
                .headers(headers -> headers
                        .frameOptions(frameOptions -> frameOptions.sameOrigin()) // Pour H2 console
                );

        return http.build();
    }

    /**
     * Configuration CORS centralisée
     * Remplace le besoin d'un CorsConfig séparé
     */
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();

        // === ORIGINES AUTORISÉES ===
        // Utilisation d'allowedOriginPatterns pour plus de flexibilité
        configuration.setAllowedOriginPatterns(Arrays.asList(
                "http://localhost:4200",           // Angular en développement
                "http://localhost:3000",           // React (si besoin)
                "https://*.marsamaroc.ma",         // Domaines de production
                "http://localhost:8080"            // Keycloak local
        ));

        // === MÉTHODES HTTP AUTORISÉES ===
        configuration.setAllowedMethods(Arrays.asList(
                "GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH", "HEAD"
        ));

        // === HEADERS AUTORISÉS ===
        configuration.setAllowedHeaders(Arrays.asList("*"));

        // === CREDENTIALS ET CACHE ===
        configuration.setAllowCredentials(true);        // Autoriser les cookies/credentials
        configuration.setMaxAge(3600L);                 // Cache preflight 1 heure

        // === HEADERS EXPOSÉS ===
        configuration.setExposedHeaders(Arrays.asList(
                "Authorization", "Cache-Control", "Content-Type", "X-Total-Count"
        ));

        // Appliquer la configuration à tous les chemins
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    /**
     * Convertisseur JWT pour extraire les rôles Keycloak
     * Compatible avec la structure des tokens Keycloak
     */
    @Bean
    public JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();

        // Configuration pour extraire les rôles depuis les claims JWT de Keycloak
        converter.setJwtGrantedAuthoritiesConverter(jwt -> {

            // === EXTRACTION DEPUIS REALM_ACCESS ===
            // Structure Keycloak standard : realm_access.roles
            Map<String, Object> realmAccess = jwt.getClaimAsMap("realm_access");
            if (realmAccess != null && realmAccess.get("roles") != null) {
                @SuppressWarnings("unchecked")
                List<String> roles = (List<String>) realmAccess.get("roles");
                return roles.stream()
                        .filter(role -> role != null && !role.trim().isEmpty())
                        .map(role -> new SimpleGrantedAuthority("ROLE_" + role.toUpperCase()))
                        .collect(Collectors.toList());
            }

            // === EXTRACTION DEPUIS RESOURCE_ACCESS (FALLBACK) ===
            // Structure alternative pour les clients spécifiques
            Map<String, Object> resourceAccess = jwt.getClaimAsMap("resource_access");
            if (resourceAccess != null) {
                for (Map.Entry<String, Object> entry : resourceAccess.entrySet()) {
                    @SuppressWarnings("unchecked")
                    Map<String, Object> resource = (Map<String, Object>) entry.getValue();
                    if (resource != null && resource.get("roles") != null) {
                        @SuppressWarnings("unchecked")
                        List<String> roles = (List<String>) resource.get("roles");
                        return roles.stream()
                                .filter(role -> role != null && !role.trim().isEmpty())
                                .map(role -> new SimpleGrantedAuthority("ROLE_" + role.toUpperCase()))
                                .collect(Collectors.toList());
                    }
                }
            }

            // === AUCUN RÔLE TROUVÉ ===
            // Retourner une liste vide plutôt que null
            return List.of();
        });

        return converter;
    }

    // Note: Vous pouvez maintenant supprimer le fichier CorsConfig.java
    // car toute la configuration CORS est gérée ici
}