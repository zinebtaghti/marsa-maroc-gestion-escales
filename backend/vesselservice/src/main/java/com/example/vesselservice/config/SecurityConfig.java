package com.example.vesselservice.config;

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
 * Configuration de sécurité pour le Vessel Service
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
                // Configuration CORS moderne
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                // Désactivation CSRF pour les APIs REST
                .csrf(csrf -> csrf.disable())
                // Configuration de session stateless
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                // Configuration des autorisations
                .authorizeHttpRequests(authz -> authz
                        // Endpoints publics (health check, etc.)
                        .requestMatchers("/actuator/**").permitAll()
                        // Tous les autres endpoints nécessitent une authentification
                        .anyRequest().authenticated()
                )
                // Configuration OAuth2 Resource Server
                .oauth2ResourceServer(oauth2 -> oauth2
                        .jwt(jwt -> jwt
                                .jwtAuthenticationConverter(jwtAuthenticationConverter())
                        )
                );

        return http.build();
    }

    /**
     * Configuration CORS pour Spring Security
     * ✅ SOLUTION DÉFINITIVE : Utilisez allowedOriginPatterns
     */
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();

        // ✅ SOLUTION DÉFINITIVE : Utilisez allowedOriginPatterns
        configuration.setAllowedOriginPatterns(Arrays.asList(
                "http://localhost:4200",    // Angular
                "http://localhost:3000",    // React (optionnel)
                "https://*.marsamaroc.ma"   // Production (optionnel)
        ));

        // ❌ NE PLUS UTILISER (cause le conflit) :
        // configuration.setAllowedOrigins(List.of("http://localhost:4200"));

        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"));
        configuration.setAllowedHeaders(Arrays.asList("*"));
        configuration.setAllowCredentials(true);
        configuration.setMaxAge(3600L);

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
            // Extraire les rôles depuis realm_access.roles
            Map<String, Object> realmAccess = jwt.getClaimAsMap("realm_access");
            if (realmAccess != null && realmAccess.get("roles") != null) {
                @SuppressWarnings("unchecked")
                List<String> roles = (List<String>) realmAccess.get("roles");
                return roles.stream()
                        .map(role -> new SimpleGrantedAuthority("ROLE_" + role.toUpperCase()))
                        .collect(Collectors.toList());
            }

            // Alternative: extraire depuis resource_access si realm_access n'existe pas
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