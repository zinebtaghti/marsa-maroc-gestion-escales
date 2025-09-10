package com.example.auth_service.service;

import com.example.auth_service.dto.*;
import com.example.auth_service.exception.AuthException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthService {

    private final KeycloakRestService keycloakService;
    private final RestTemplate restTemplate;

    @Value("${keycloak.server-url}")
    private String keycloakServerUrl;

    @Value("${keycloak.realm}")
    private String realm;

    @Value("${keycloak.client-id}")
    private String clientId;

    @Value("${keycloak.admin.client-secret}")
    private String clientSecret;

    /**
     * 🔥 MÉTHODE LOGIN ENRICHIE avec informations terminal
     */
    public LoginResponse login(LoginRequest request) {
        try {
            log.debug("Login attempt for user: {}", request.getUsername());

            // Authentification Keycloak
            String tokenUrl = keycloakServerUrl + "/realms/" + realm + "/protocol/openid-connect/token";

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

            MultiValueMap<String, String> formData = new LinkedMultiValueMap<>();
            formData.add("grant_type", "password");
            formData.add("client_id", clientId);
            formData.add("client_secret", clientSecret);
            formData.add("username", request.getUsername());
            formData.add("password", request.getPassword());

            HttpEntity<MultiValueMap<String, String>> entity = new HttpEntity<>(formData, headers);
            ResponseEntity<Map> response = restTemplate.postForEntity(tokenUrl, entity, Map.class);

            if (response.getStatusCode() == HttpStatus.OK) {
                Map<String, Object> tokenData = response.getBody();

                // 🔥 RÉCUPÉRER LES INFOS UTILISATEUR ENRICHIES
                UserProfileDto userDto = keycloakService.getUserByUsername(request.getUsername());

                log.info("Login successful for user: {} (Terminal: {}, Port: {})",
                        request.getUsername(),
                        userDto.getAssignedTerminalId(),
                        userDto.getAssignedPortId());

                return new LoginResponse(
                        (String) tokenData.get("access_token"),
                        (String) tokenData.get("refresh_token"),
                        "Bearer",
                        ((Number) tokenData.get("expires_in")).longValue(),
                        userDto
                );
            }

            throw new AuthException("Invalid credentials");

        } catch (Exception e) {
            log.error("Login failed for user: {}", request.getUsername(), e);
            throw new AuthException("Login failed: " + e.getMessage());
        }
    }

    /**
     * 🔥 NOUVELLE MÉTHODE: Refresh token avec maintien des infos utilisateur
     */
    public LoginResponse refreshToken(String refreshToken) {
        try {
            log.debug("Refreshing token");

            String tokenUrl = keycloakServerUrl + "/realms/" + realm + "/protocol/openid-connect/token";

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

            MultiValueMap<String, String> formData = new LinkedMultiValueMap<>();
            formData.add("grant_type", "refresh_token");
            formData.add("client_id", clientId);
            formData.add("client_secret", clientSecret);
            formData.add("refresh_token", refreshToken);

            HttpEntity<MultiValueMap<String, String>> entity = new HttpEntity<>(formData, headers);
            ResponseEntity<Map> response = restTemplate.postForEntity(tokenUrl, entity, Map.class);

            if (response.getStatusCode() == HttpStatus.OK) {
                Map<String, Object> tokenData = response.getBody();

                // Décoder le nouveau token pour récupérer le username
                String accessToken = (String) tokenData.get("access_token");
                String username = extractUsernameFromToken(accessToken);

                // Récupérer les infos utilisateur mises à jour
                UserProfileDto userDto = keycloakService.getUserByUsername(username);

                log.debug("Token refreshed successfully for user: {}", username);

                return new LoginResponse(
                        accessToken,
                        (String) tokenData.get("refresh_token"),
                        "Bearer",
                        ((Number) tokenData.get("expires_in")).longValue(),
                        userDto
                );
            }

            throw new AuthException("Invalid refresh token");

        } catch (Exception e) {
            log.error("Token refresh failed", e);
            throw new AuthException("Token refresh failed: " + e.getMessage());
        }
    }

    /**
     * 🔥 MÉTHODE REGISTER SIMPLIFIÉE (délègue à KeycloakRestService)
     */
    public UserProfileDto register(RegisterRequest request) {
        try {
            log.debug("Registration attempt for user: {}", request.getUsername());

            // Déléguer la création à KeycloakRestService qui gère les terminaux
            String keycloakUserId = keycloakService.createUser(request);

            // Récupérer l'utilisateur créé avec toutes les informations enrichies
            UserProfileDto userDto = keycloakService.getUserById(keycloakUserId);

            log.info("User registered successfully: {} (Terminal: {}, Port: {})",
                    request.getUsername(),
                    userDto.getAssignedTerminalId(),
                    userDto.getAssignedPortId());

            return userDto;

        } catch (Exception e) {
            log.error("Registration failed for user: {}", request.getUsername(), e);
            throw new AuthException("Registration failed: " + e.getMessage());
        }
    }

    /**
     * 🔥 NOUVELLE MÉTHODE: Validation token avec infos utilisateur
     */
    public TokenValidationResponse validateToken(String token) {
        try {
            log.debug("Validating token");

            String introspectUrl = keycloakServerUrl + "/realms/" + realm + "/protocol/openid-connect/token/introspect";

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
            headers.setBasicAuth(clientId, clientSecret);

            MultiValueMap<String, String> formData = new LinkedMultiValueMap<>();
            formData.add("token", token);

            HttpEntity<MultiValueMap<String, String>> entity = new HttpEntity<>(formData, headers);
            ResponseEntity<Map> response = restTemplate.postForEntity(introspectUrl, entity, Map.class);

            if (response.getStatusCode() == HttpStatus.OK) {
                Map<String, Object> introspectionData = response.getBody();
                boolean active = (Boolean) introspectionData.getOrDefault("active", false);

                if (active) {
                    String username = (String) introspectionData.get("username");
                    UserProfileDto userDto = keycloakService.getUserByUsername(username);

                    return TokenValidationResponse.builder()
                            .valid(true)
                            .user(userDto)
                            .expiresAt(((Number) introspectionData.get("exp")).longValue())
                            .build();
                }
            }

            return TokenValidationResponse.builder().valid(false).build();

        } catch (Exception e) {
            log.error("Token validation failed", e);
            return TokenValidationResponse.builder().valid(false).build();
        }
    }

    /**
     * 🔥 NOUVELLE MÉTHODE: Logout (révocation token)
     */
    public void logout(String refreshToken) {
        try {
            log.debug("Logout attempt");

            String revokeUrl = keycloakServerUrl + "/realms/" + realm + "/protocol/openid-connect/revoke";

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
            headers.setBasicAuth(clientId, clientSecret);

            MultiValueMap<String, String> formData = new LinkedMultiValueMap<>();
            formData.add("token", refreshToken);
            formData.add("token_type_hint", "refresh_token");

            HttpEntity<MultiValueMap<String, String>> entity = new HttpEntity<>(formData, headers);
            restTemplate.postForEntity(revokeUrl, entity, String.class);

            log.debug("Logout successful - token revoked");

        } catch (Exception e) {
            log.warn("Logout failed (token may already be invalid): {}", e.getMessage());
            // Ne pas lever d'exception car le logout doit toujours réussir côté client
        }
    }

    // =================== MÉTHODES UTILITAIRES ===================

    /**
     * Extrait le username d'un JWT token (version simplifiée)
     */
    private String extractUsernameFromToken(String token) {
        try {
            // Version simplifiée - en production, utilisez une bibliothèque JWT
            String[] parts = token.split("\\.");
            if (parts.length < 2) {
                throw new AuthException("Invalid token format");
            }

            // Décoder le payload (partie centrale du JWT)
            String payload = new String(java.util.Base64.getUrlDecoder().decode(parts[1]));

            // Parser JSON simple pour extraire le username
            // En production, utilisez ObjectMapper ou une lib JWT
            if (payload.contains("\"preferred_username\"")) {
                int start = payload.indexOf("\"preferred_username\":\"") + 22;
                int end = payload.indexOf("\"", start);
                return payload.substring(start, end);
            }

            throw new AuthException("Username not found in token");

        } catch (Exception e) {
            log.error("Error extracting username from token", e);
            throw new AuthException("Invalid token");
        }
    }

    // =================== CLASSES INTERNES ===================

    @lombok.Builder
    @lombok.Data
    public static class TokenValidationResponse {
        private boolean valid;
        private UserProfileDto user;
        private Long expiresAt;
        private String error;
    }
}