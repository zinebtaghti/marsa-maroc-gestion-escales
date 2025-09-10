package com.example.auth_service.config;

import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfigurationSource;

import java.util.*;
import java.util.stream.Collectors;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity(prePostEnabled = true)
@Slf4j
public class SecurityConfig {

    private final CorsConfigurationSource corsConfigurationSource;

    public SecurityConfig(CorsConfigurationSource corsConfigurationSource) {
        this.corsConfigurationSource = corsConfigurationSource;
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                // ⬅️ CORS doit être configuré EN PREMIER
                .cors(cors -> cors.configurationSource(corsConfigurationSource))
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(authz -> authz
                        // ⬅️ Endpoints publics (sans authentification)
                        .requestMatchers("/auth/login", "/auth/refresh", "/auth/check-availability").permitAll()
                        .requestMatchers("/auth/debug/token").permitAll() // 🔥 Pour debug temporaire
                        .requestMatchers("/actuator/**").permitAll()
                        .requestMatchers("/swagger-ui/**", "/v3/api-docs/**").permitAll()
                        .requestMatchers("/error").permitAll()
                        // ⬅️ Préflight requests (OPTIONS)
                        .requestMatchers("OPTIONS", "/**").permitAll()

                        // 🔥 ENDPOINTS PROTÉGÉS avec rôles spécifiques
                        .requestMatchers("/auth/register").hasRole("ADMINISTRATOR")
                        .requestMatchers("/auth/admin/**").hasRole("ADMINISTRATOR")
                        .requestMatchers("/auth/switch-terminal").hasRole("OPERATOR")
                        .requestMatchers("/auth/my-accessible-terminals").hasRole("OPERATOR")
                        .requestMatchers("/auth/profile/**").hasAnyRole("ADMINISTRATOR", "OPERATOR")

                        // ⬅️ Tout le reste nécessite une authentification
                        .anyRequest().authenticated()
                )
                .oauth2ResourceServer(oauth2 -> oauth2
                        .jwt(jwt -> jwt
                                .jwtAuthenticationConverter(jwtAuthenticationConverter())
                        )
                );

        return http.build();
    }

    @Bean
    public JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtAuthenticationConverter authenticationConverter = new JwtAuthenticationConverter();
        authenticationConverter.setJwtGrantedAuthoritiesConverter(jwtGrantedAuthoritiesConverter());
        authenticationConverter.setPrincipalClaimName("preferred_username");
        return authenticationConverter;
    }

    /**
     * 🔥 CLASSE INTERNE STATIQUE pour éviter le problème de Converter générique
     */
    public static class JwtGrantedAuthoritiesConverter implements Converter<Jwt, Collection<GrantedAuthority>> {

        @Override
        public Collection<GrantedAuthority> convert(Jwt jwt) {
            Collection<GrantedAuthority> authorities = new ArrayList<>();

            log.debug("Processing JWT for user: {}", jwt.getClaimAsString("preferred_username"));
            log.debug("JWT Claims: {}", jwt.getClaims().keySet());

            // 🔥 MÉTHODE 1: Extraire depuis realm_access.roles
            Map<String, Object> realmAccess = jwt.getClaimAsMap("realm_access");
            if (realmAccess != null && realmAccess.containsKey("roles")) {
                Collection<String> realmRoles = (Collection<String>) realmAccess.get("roles");
                log.debug("Realm roles found: {}", realmRoles);

                for (String role : realmRoles) {
                    if ("ADMINISTRATOR".equals(role) || "OPERATOR".equals(role)) {
                        authorities.add(new SimpleGrantedAuthority("ROLE_" + role));
                        log.debug("Added realm role: ROLE_{}", role);
                    }
                }
            }

            // 🔥 MÉTHODE 2: Extraire depuis resource_access (pour client spécifique)
            Map<String, Object> resourceAccess = jwt.getClaimAsMap("resource_access");
            if (resourceAccess != null) {
                // Essayer avec différents noms de clients
                String[] clientNames = {"auth-service", "account", jwt.getClaimAsString("aud")};

                for (String clientName : clientNames) {
                    if (clientName != null && resourceAccess.containsKey(clientName)) {
                        Map<String, Object> clientAccess = (Map<String, Object>) resourceAccess.get(clientName);
                        if (clientAccess != null && clientAccess.containsKey("roles")) {
                            Collection<String> clientRoles = (Collection<String>) clientAccess.get("roles");
                            log.debug("Client '{}' roles found: {}", clientName, clientRoles);

                            for (String role : clientRoles) {
                                if ("ADMINISTRATOR".equals(role) || "OPERATOR".equals(role)) {
                                    authorities.add(new SimpleGrantedAuthority("ROLE_" + role));
                                    log.debug("Added client role: ROLE_{}", role);
                                }
                            }
                        }
                    }
                }
            }

            // 🔥 MÉTHODE 3: Extraire depuis un claim "roles" direct
            Object rolesObject = jwt.getClaim("roles");
            if (rolesObject instanceof Collection) {
                Collection<String> directRoles = (Collection<String>) rolesObject;
                log.debug("Direct roles found: {}", directRoles);

                for (String role : directRoles) {
                    if ("ADMINISTRATOR".equals(role) || "OPERATOR".equals(role)) {
                        authorities.add(new SimpleGrantedAuthority("ROLE_" + role));
                        log.debug("Added direct role: ROLE_{}", role);
                    }
                }
            }

            // 🔥 MÉTHODE 4: Extraire depuis attribut personnalisé "role"
            String customRole = jwt.getClaimAsString("role");
            if (customRole != null && ("ADMINISTRATOR".equals(customRole) || "OPERATOR".equals(customRole))) {
                authorities.add(new SimpleGrantedAuthority("ROLE_" + customRole));
                log.debug("Added custom role: ROLE_{}", customRole);
            }

            // 🔥 LOG FINAL pour debug
            Set<String> finalRoles = authorities.stream()
                    .map(GrantedAuthority::getAuthority)
                    .collect(Collectors.toSet());

            log.info("Final authorities for user '{}': {}",
                    jwt.getClaimAsString("preferred_username"), finalRoles);

            // 🔥 FALLBACK: Si aucun rôle trouvé, assigner OPERATOR par défaut
            if (authorities.isEmpty()) {
                log.warn("No roles found for user '{}', assigning default OPERATOR role",
                        jwt.getClaimAsString("preferred_username"));
                authorities.add(new SimpleGrantedAuthority("ROLE_OPERATOR"));
            }

            return authorities;
        }
    }

    /**
     * 🔥 BEAN du convertisseur avec classe concrète
     */
    @Bean
    public Converter<Jwt, Collection<GrantedAuthority>> jwtGrantedAuthoritiesConverter() {
        return new JwtGrantedAuthoritiesConverter();
    }
}