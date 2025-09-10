package com.example.auth_service.service;

import com.example.auth_service.controller.AuthController;
import com.example.auth_service.dto.RegisterRequest;
import com.example.auth_service.dto.UpdateUserRequest;
import com.example.auth_service.dto.UserProfileDto;
import com.example.auth_service.dto.TerminalDto;
import com.example.auth_service.client.TerminalServiceClient;
import com.example.auth_service.exception.AuthException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.retry.annotation.Backoff;
import org.springframework.retry.annotation.Retryable;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class KeycloakRestService {

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;
    private final TerminalServiceClient terminalServiceClient;

    @Value("${keycloak.server-url}")
    private String keycloakUrl;

    @Value("${keycloak.realm}")
    private String realm;

    @Value("${keycloak.admin-username}")
    private String adminUsername;

    @Value("${keycloak.admin-password}")
    private String adminPassword;

    // Cache pour le token admin
    private String cachedAdminToken;
    private LocalDateTime tokenExpiry;

    // =================== CRÉATION UTILISATEUR AVEC TERMINAL ===================

    /**
     * Créer un utilisateur dans Keycloak avec assignation terminal optionnelle
     */
    public String createUser(RegisterRequest request) {
        try {
            String accessToken = getAdminAccessToken();

            // Vérifier et enrichir les données terminal si fourni
            Long portId = null;
            if (request.getAssignedTerminalId() != null) {
                try {
                    TerminalDto terminal = terminalServiceClient.getTerminalById(request.getAssignedTerminalId());
                    if (terminal == null) {
                        throw new AuthException("Terminal not found with ID: " + request.getAssignedTerminalId());
                    }
                    portId = terminal.getPortId();
                    log.info("Terminal {} found for user creation, port: {}",
                            request.getAssignedTerminalId(), portId);
                } catch (Exception e) {
                    log.error("Error validating terminal {}: {}", request.getAssignedTerminalId(), e.getMessage());
                    throw new AuthException("Invalid terminal ID: " + request.getAssignedTerminalId());
                }
            }

            // Créer l'utilisateur avec les attributs terminal
            Map<String, Object> user = buildUserRepresentation(request, portId);

            String url = keycloakUrl + "/admin/realms/" + realm + "/users";
            HttpHeaders headers = createAuthHeaders(accessToken);
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(user, headers);

            ResponseEntity<String> response = restTemplate.exchange(
                    url, HttpMethod.POST, entity, String.class
            );

            if (response.getStatusCode() == HttpStatus.CREATED) {
                String userId = extractUserIdFromLocation(response.getHeaders().getLocation().toString());

                // Assigner le rôle
                assignRoleToUser(userId, request.getRole().name(), accessToken);

                log.info("User created successfully - ID: {}, Terminal: {}, Port: {}",
                        userId, request.getAssignedTerminalId(), portId);

                return userId;
            } else {
                throw new AuthException("Failed to create user: " + response.getStatusCode());
            }

        } catch (Exception e) {
            log.error("Error creating user with terminal assignment", e);
            throw new AuthException("Failed to create user: " + e.getMessage());
        }
    }
    public UserProfileDto updateUser(String userId, UpdateUserRequest updateRequest) {
        try {
            log.info("Updating user in Keycloak: {}", userId);

            String accessToken = getAdminAccessToken();

            // 1. Récupérer l'utilisateur existant via REST API
            UserProfileDto currentUser = getUserById(userId);

            // 2. Construire le payload de mise à jour
            Map<String, Object> userUpdate = new HashMap<>();
            userUpdate.put("id", userId);
            userUpdate.put("username", currentUser.getUsername()); // Préserver le username

            // Mettre à jour les champs modifiés ou préserver les existants
            userUpdate.put("email", updateRequest.getEmail() != null ?
                    updateRequest.getEmail() : currentUser.getEmail());
            userUpdate.put("firstName", updateRequest.getFirstName() != null ?
                    updateRequest.getFirstName() : currentUser.getFirstName());
            userUpdate.put("lastName", updateRequest.getLastName() != null ?
                    updateRequest.getLastName() : currentUser.getLastName());
            userUpdate.put("enabled", currentUser.getEnabled());
            userUpdate.put("emailVerified", true);

            // 3. Gérer les attributs personnalisés
            Map<String, List<String>> attributes = new HashMap<>();

            // Préserver les attributs existants et ajouter/modifier les nouveaux
            if (updateRequest.getPhoneNumber() != null) {
                attributes.put("phoneNumber", List.of(updateRequest.getPhoneNumber()));
            } else if (currentUser.getPhoneNumber() != null) {
                attributes.put("phoneNumber", List.of(currentUser.getPhoneNumber()));
            }

            // Gérer l'assignation de terminal
            if (updateRequest.getAssignedTerminalId() != null) {
                // Vérifier que le terminal existe
                try {
                    TerminalDto terminal = terminalServiceClient.getTerminalById(updateRequest.getAssignedTerminalId());
                    if (terminal == null) {
                        throw new AuthException("Terminal not found with ID: " + updateRequest.getAssignedTerminalId());
                    }

                    attributes.put("assigned_terminal_id", List.of(updateRequest.getAssignedTerminalId().toString()));
                    attributes.put("assigned_port_id", List.of(terminal.getPortId().toString()));
                    attributes.put("terminal_assigned_at", List.of(Instant.now().toString()));

                    log.info("Terminal {} assigned to user {} during update",
                            updateRequest.getAssignedTerminalId(), userId);

                } catch (Exception e) {
                    log.error("Error validating terminal {}: {}", updateRequest.getAssignedTerminalId(), e.getMessage());
                    throw new AuthException("Invalid terminal ID: " + updateRequest.getAssignedTerminalId());
                }
            } else if (currentUser.getAssignedTerminalId() != null) {
                // Préserver l'assignation existante si pas de changement demandé
                attributes.put("assigned_terminal_id", List.of(currentUser.getAssignedTerminalId().toString()));
                if (currentUser.getAssignedPortId() != null) {
                    attributes.put("assigned_port_id", List.of(currentUser.getAssignedPortId().toString()));
                }
                if (currentUser.getTerminalAssignedAt() != null) {
                    attributes.put("terminal_assigned_at", List.of(
                            currentUser.getTerminalAssignedAt().atZone(ZoneId.systemDefault()).toInstant().toString()));
                }
            }

            // Préserver le rôle existant si pas de changement demandé
            if (currentUser.getRole() != null) {
                attributes.put("role", List.of(currentUser.getRole().name()));
            }

            userUpdate.put("attributes", attributes);

            // 4. Effectuer la mise à jour via REST API
            String url = keycloakUrl + "/admin/realms/" + realm + "/users/" + userId;
            HttpHeaders headers = createAuthHeaders(accessToken);
            HttpEntity<Map<String, Object>> request = new HttpEntity<>(userUpdate, headers);

            ResponseEntity<Void> response = restTemplate.exchange(url, HttpMethod.PUT, request, Void.class);

            if (!response.getStatusCode().is2xxSuccessful()) {
                throw new AuthException("Failed to update user: HTTP " + response.getStatusCode());
            }

            // 5. Mettre à jour les rôles si nécessaire
            if (updateRequest.getRole() != null) {
                updateUserRoleViaRest(userId, updateRequest.getRole().name(), accessToken);
            }

            log.info("User updated successfully in Keycloak: {}", userId);

            // 6. Retourner l'utilisateur mis à jour
            return getUserById(userId);

        } catch (AuthException e) {
            // Re-throw AuthException as-is
            throw e;
        } catch (Exception e) {
            log.error("Failed to update user in Keycloak: {}", userId, e);
            throw new AuthException("Failed to update user: " + e.getMessage());
        }
    }
    private void updateUserRoleViaRest(String userId, String newRole, String accessToken) {
        try {
            log.info("Updating role for user {} to {}", userId, newRole);

            // 1. Récupérer les rôles actuels de l'utilisateur
            String currentRolesUrl = keycloakUrl + "/admin/realms/" + realm + "/users/" + userId + "/role-mappings/realm";
            HttpHeaders headers = createAuthHeaders(accessToken);
            HttpEntity<String> entity = new HttpEntity<>(headers);

            ResponseEntity<JsonNode[]> currentRolesResponse = restTemplate.exchange(
                    currentRolesUrl, HttpMethod.GET, entity, JsonNode[].class
            );

            // 2. Identifier les rôles à supprimer (sauf les rôles système)
            List<JsonNode> rolesToRemove = new ArrayList<>();
            if (currentRolesResponse.getStatusCode() == HttpStatus.OK && currentRolesResponse.getBody() != null) {
                String defaultRoleName = "default-roles-" + realm.toLowerCase();

                Arrays.stream(currentRolesResponse.getBody())
                        .filter(role -> {
                            String roleName = role.path("name").asText();
                            return !defaultRoleName.equals(roleName) &&
                                    !"offline_access".equals(roleName) &&
                                    !"uma_authorization".equals(roleName);
                        })
                        .forEach(rolesToRemove::add);
            }

            // 3. Supprimer les anciens rôles
            if (!rolesToRemove.isEmpty()) {
                String deleteRolesUrl = keycloakUrl + "/admin/realms/" + realm + "/users/" + userId + "/role-mappings/realm";
                HttpEntity<List<JsonNode>> deleteEntity = new HttpEntity<>(rolesToRemove, headers);
                restTemplate.exchange(deleteRolesUrl, HttpMethod.DELETE, deleteEntity, Void.class);
                log.debug("Removed {} old roles from user {}", rolesToRemove.size(), userId);
            }

            // 4. Ajouter le nouveau rôle
            assignRoleToUser(userId, newRole.toUpperCase(), accessToken);

            log.info("Role successfully updated for user {} to {}", userId, newRole);

        } catch (Exception e) {
            log.error("Error updating role for user {} to {}: {}", userId, newRole, e.getMessage());
            throw new AuthException("Failed to update user role: " + e.getMessage());
        }
    }

    // =================== GESTION ASSIGNATION TERMINAL ===================

    /**
     * Assigner un terminal à un utilisateur existant
     */
    public UserProfileDto assignTerminalToUser(String userId, Long terminalId) {
        try {
            log.info("Assigning terminal {} to user {}", terminalId, userId);

            // Vérifier que le terminal existe et récupérer ses infos
            TerminalDto terminal = terminalServiceClient.getTerminalById(terminalId);
            if (terminal == null) {
                throw new AuthException("Terminal not found with ID: " + terminalId);
            }

            String accessToken = getAdminAccessToken();
            UserProfileDto currentUser = getUserById(userId);

            // Mettre à jour les attributs utilisateur
            updateUserTerminalAssignment(userId, terminalId, terminal.getPortId(), accessToken, currentUser);

            log.info("Terminal {} successfully assigned to user {} (Port: {})",
                    terminalId, userId, terminal.getPortId());

            // Retourner l'utilisateur mis à jour
            return getUserById(userId);

        } catch (Exception e) {
            log.error("Error assigning terminal {} to user {}: {}", terminalId, userId, e.getMessage());
            throw new AuthException("Failed to assign terminal: " + e.getMessage());
        }
    }

    /**
     * Désassigner le terminal d'un utilisateur
     */
    public UserProfileDto unassignTerminalFromUser(String userId) {
        try {
            log.info("Unassigning terminal from user {}", userId);

            String accessToken = getAdminAccessToken();
            UserProfileDto currentUser = getUserById(userId);

            // Supprimer les attributs terminal
            removeUserTerminalAssignment(userId, accessToken, currentUser);

            log.info("Terminal successfully unassigned from user {}", userId);

            // Retourner l'utilisateur mis à jour
            return getUserById(userId);

        } catch (Exception e) {
            log.error("Error unassigning terminal from user {}: {}", userId, e.getMessage());
            throw new AuthException("Failed to unassign terminal: " + e.getMessage());
        }
    }

    // =================== MÉTHODES EXISTANTES ÉTENDUES ===================

    @Retryable(value = {Exception.class}, maxAttempts = 3, backoff = @Backoff(delay = 1000))
    public UserProfileDto getUserById(String userId) {
        try {
            String accessToken = getAdminAccessToken();
            String url = keycloakUrl + "/admin/realms/" + realm + "/users/" + userId;
            HttpHeaders headers = createAuthHeaders(accessToken);
            HttpEntity<String> entity = new HttpEntity<>(headers);

            ResponseEntity<JsonNode> response = restTemplate.exchange(
                    url, HttpMethod.GET, entity, JsonNode.class
            );

            if (response.getStatusCode() == HttpStatus.OK) {
                return convertToUserProfileDto(response.getBody(), accessToken);
            } else {
                throw new AuthException("User not found: " + userId);
            }

        } catch (Exception e) {
            log.error("Error getting user by ID: {}", userId, e);
            throw new AuthException("Failed to get user: " + e.getMessage());
        }
    }

    @Retryable(value = {Exception.class}, maxAttempts = 3, backoff = @Backoff(delay = 1000))
    public UserProfileDto getUserByUsername(String username) {
        try {
            String accessToken = getAdminAccessToken();
            String url = keycloakUrl + "/admin/realms/" + realm + "/users?username=" + username + "&exact=true";
            HttpHeaders headers = createAuthHeaders(accessToken);
            HttpEntity<String> entity = new HttpEntity<>(headers);

            ResponseEntity<JsonNode[]> response = restTemplate.exchange(
                    url, HttpMethod.GET, entity, JsonNode[].class
            );

            if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null && response.getBody().length > 0) {
                JsonNode user = Arrays.stream(response.getBody())
                        .filter(u -> username.equals(u.path("username").asText()))
                        .findFirst()
                        .orElseThrow(() -> new AuthException("User not found: " + username));

                return convertToUserProfileDto(user, accessToken);
            } else {
                throw new AuthException("User not found: " + username);
            }

        } catch (Exception e) {
            log.error("Error getting user by username: {}", username, e);
            throw new AuthException("Failed to get user: " + e.getMessage());
        }
    }

    @Retryable(value = {Exception.class}, maxAttempts = 3, backoff = @Backoff(delay = 1000))
    public UserProfileDto getUserByEmail(String email) {
        try {
            String accessToken = getAdminAccessToken();
            String url = keycloakUrl + "/admin/realms/" + realm + "/users?email=" + email + "&exact=true";
            HttpHeaders headers = createAuthHeaders(accessToken);
            HttpEntity<String> entity = new HttpEntity<>(headers);

            ResponseEntity<JsonNode[]> response = restTemplate.exchange(
                    url, HttpMethod.GET, entity, JsonNode[].class
            );

            if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null && response.getBody().length > 0) {
                JsonNode user = Arrays.stream(response.getBody())
                        .filter(u -> email.equals(u.path("email").asText()))
                        .findFirst()
                        .orElseThrow(() -> new AuthException("User not found with email: " + email));

                return convertToUserProfileDto(user, accessToken);
            } else {
                throw new AuthException("User not found with email: " + email);
            }

        } catch (Exception e) {
            log.error("Error getting user by email: {}", email, e);
            throw new AuthException("Failed to get user: " + e.getMessage());
        }
    }

    @Retryable(value = {Exception.class}, maxAttempts = 3, backoff = @Backoff(delay = 1000))
    public List<UserProfileDto> getAllUsers() {
        try {
            String accessToken = getAdminAccessToken();
            String url = keycloakUrl + "/admin/realms/" + realm + "/users?max=1000";
            HttpHeaders headers = createAuthHeaders(accessToken);
            HttpEntity<String> entity = new HttpEntity<>(headers);

            ResponseEntity<JsonNode[]> response = restTemplate.exchange(
                    url, HttpMethod.GET, entity, JsonNode[].class
            );

            if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
                return Arrays.stream(response.getBody())
                        .map(user -> {
                            try {
                                return convertToUserProfileDto(user, accessToken);
                            } catch (Exception e) {
                                log.warn("Error converting user {}: {}", user.path("username").asText(), e.getMessage());
                                return null;
                            }
                        })
                        .filter(Objects::nonNull)
                        .collect(Collectors.toList());
            } else {
                return new ArrayList<>();
            }

        } catch (Exception e) {
            log.error("Error getting all users", e);
            throw new AuthException("Failed to get users: " + e.getMessage());
        }
    }

    // =================== MÉTHODES UTILITAIRES ===================

    public void deleteUser(String userId) {
        try {
            String accessToken = getAdminAccessToken();
            String url = keycloakUrl + "/admin/realms/" + realm + "/users/" + userId;
            HttpHeaders headers = createAuthHeaders(accessToken);
            HttpEntity<String> entity = new HttpEntity<>(headers);

            restTemplate.exchange(url, HttpMethod.DELETE, entity, String.class);
            log.info("User deleted successfully: {}", userId);

        } catch (Exception e) {
            log.error("Error deleting user: {}", userId, e);
            throw new AuthException("Failed to delete user: " + e.getMessage());
        }
    }

    public void enableUser(String userId) {
        updateUserStatus(userId, true);
    }

    public void disableUser(String userId) {
        updateUserStatus(userId, false);
    }

    public boolean isUsernameAvailable(String username) {
        try {
            String accessToken = getAdminAccessToken();
            String url = keycloakUrl + "/admin/realms/" + realm + "/users?username=" + username + "&exact=true";
            HttpHeaders headers = createAuthHeaders(accessToken);
            HttpEntity<String> entity = new HttpEntity<>(headers);

            ResponseEntity<JsonNode[]> response = restTemplate.exchange(
                    url, HttpMethod.GET, entity, JsonNode[].class
            );

            return response.getBody() == null || response.getBody().length == 0 ||
                    Arrays.stream(response.getBody()).noneMatch(u -> username.equals(u.path("username").asText()));

        } catch (Exception e) {
            log.error("Error checking username availability: {}", username, e);
            return false;
        }
    }

    public boolean isEmailAvailable(String email) {
        try {
            String accessToken = getAdminAccessToken();
            String url = keycloakUrl + "/admin/realms/" + realm + "/users?email=" + email + "&exact=true";
            HttpHeaders headers = createAuthHeaders(accessToken);
            HttpEntity<String> entity = new HttpEntity<>(headers);

            ResponseEntity<JsonNode[]> response = restTemplate.exchange(
                    url, HttpMethod.GET, entity, JsonNode[].class
            );

            return response.getBody() == null || response.getBody().length == 0 ||
                    Arrays.stream(response.getBody()).noneMatch(u -> email.equals(u.path("email").asText()));

        } catch (Exception e) {
            log.error("Error checking email availability: {}", email, e);
            return false;
        }
    }

    public AuthController.UserStatisticsDto getUserStatistics() {
        try {
            String accessToken = getAdminAccessToken();
            String url = keycloakUrl + "/admin/realms/" + realm + "/users?max=10000";
            HttpHeaders headers = createAuthHeaders(accessToken);
            HttpEntity<String> entity = new HttpEntity<>(headers);

            ResponseEntity<JsonNode[]> response = restTemplate.exchange(
                    url, HttpMethod.GET, entity, JsonNode[].class
            );

            if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
                List<JsonNode> users = Arrays.asList(response.getBody());

                long totalUsers = users.size();
                long enabledUsers = users.stream()
                        .mapToLong(user -> user.path("enabled").asBoolean(true) ? 1 : 0)
                        .sum();
                long disabledUsers = totalUsers - enabledUsers;

                long operatorUsers = 0;
                long administratorUsers = 0;

                for (JsonNode user : users) {
                    try {
                        String userId = user.path("id").asText();
                        String userRole = getUserRoleFromKeycloak(userId, accessToken);

                        if ("OPERATOR".equalsIgnoreCase(userRole)) {
                            operatorUsers++;
                        } else if ("ADMINISTRATOR".equalsIgnoreCase(userRole)) {
                            administratorUsers++;
                        }
                    } catch (Exception e) {
                        log.warn("Error getting role for user {}: {}", user.path("username").asText(), e.getMessage());
                        operatorUsers++;
                    }
                }

                return new AuthController.UserStatisticsDto(
                        totalUsers, enabledUsers, disabledUsers, operatorUsers, administratorUsers
                );
            } else {
                return new AuthController.UserStatisticsDto(0, 0, 0, 0, 0);
            }

        } catch (Exception e) {
            log.error("Error getting user statistics", e);
            throw new AuthException("Failed to get user statistics: " + e.getMessage());
        }
    }

    // =================== MÉTHODES PRIVÉES ===================

    private String getAdminAccessToken() {
        try {
            if (cachedAdminToken != null && tokenExpiry != null && LocalDateTime.now().isBefore(tokenExpiry)) {
                return cachedAdminToken;
            }

            String url = keycloakUrl + "/realms/master/protocol/openid-connect/token";
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

            MultiValueMap<String, String> formData = new LinkedMultiValueMap<>();
            formData.add("client_id", "admin-cli");
            formData.add("username", adminUsername);
            formData.add("password", adminPassword);
            formData.add("grant_type", "password");

            HttpEntity<MultiValueMap<String, String>> entity = new HttpEntity<>(formData, headers);
            ResponseEntity<JsonNode> response = restTemplate.exchange(
                    url, HttpMethod.POST, entity, JsonNode.class
            );

            if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
                String accessToken = response.getBody().path("access_token").asText();
                int expiresIn = response.getBody().path("expires_in").asInt(300);

                cachedAdminToken = accessToken;
                tokenExpiry = LocalDateTime.now().plusSeconds(expiresIn - 30);

                return accessToken;
            } else {
                throw new AuthException("Failed to get admin token");
            }

        } catch (Exception e) {
            log.error("Error getting admin access token", e);
            throw new AuthException("Failed to get admin access token: " + e.getMessage());
        }
    }

    private HttpHeaders createAuthHeaders(String accessToken) {
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(accessToken);
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setAccept(Collections.singletonList(MediaType.APPLICATION_JSON));
        return headers;
    }

    private Map<String, Object> buildUserRepresentation(RegisterRequest request, Long portId) {
        Map<String, Object> user = new HashMap<>();
        user.put("username", request.getUsername());
        user.put("email", request.getEmail());
        user.put("firstName", request.getFirstName());
        user.put("lastName", request.getLastName());
        user.put("enabled", true);
        user.put("emailVerified", true);

        Map<String, Object> credential = new HashMap<>();
        credential.put("type", "password");
        credential.put("value", request.getPassword());
        credential.put("temporary", false);
        user.put("credentials", Collections.singletonList(credential));

        // 🔥 ATTRIBUTS FINAUX - SEULEMENT LES ESSENTIELS
        Map<String, List<String>> attributes = new HashMap<>();

        // Données personnelles
        if (request.getPhoneNumber() != null) {
            attributes.put("phoneNumber", Collections.singletonList(request.getPhoneNumber()));
        }

        // ✅ TERMINAL - SEULEMENT LES IDs
        if (request.getAssignedTerminalId() != null) {
            attributes.put("assigned_terminal_id", Collections.singletonList(request.getAssignedTerminalId().toString()));
            attributes.put("terminal_assigned_at", Collections.singletonList(Instant.now().toString()));

            if (portId != null) {
                attributes.put("assigned_port_id", Collections.singletonList(portId.toString()));
            }
        }

        user.put("attributes", attributes);
        return user;
    }
    private void updateUserTerminalAssignment(String userId, Long terminalId, Long portId, String accessToken, UserProfileDto currentUser) {
        try {
            String url = keycloakUrl + "/admin/realms/" + realm + "/users/" + userId;
            HttpHeaders headers = createAuthHeaders(accessToken);

            // Construire le payload complet pour préserver les données existantes
            Map<String, Object> userUpdate = new HashMap<>();
            userUpdate.put("id", userId);
            userUpdate.put("username", currentUser.getUsername());
            userUpdate.put("firstName", currentUser.getFirstName());
            userUpdate.put("lastName", currentUser.getLastName());
            userUpdate.put("email", currentUser.getEmail());
            userUpdate.put("enabled", currentUser.getEnabled());
            userUpdate.put("emailVerified", true);

            // Mettre à jour les attributs
            Map<String, List<String>> attributes = new HashMap<>();

            // Préserver les attributs existants
            if (currentUser.getPhoneNumber() != null) {
                attributes.put("phoneNumber", Collections.singletonList(currentUser.getPhoneNumber()));
            }
            if (currentUser.getRole() != null) {
                attributes.put("role", Collections.singletonList(currentUser.getRole().name()));
            }

            // Ajouter/mettre à jour les attributs terminal
            attributes.put("assigned_terminal_id", Collections.singletonList(terminalId.toString()));
            attributes.put("assigned_port_id", Collections.singletonList(portId.toString()));
            attributes.put("terminal_assigned_at", Collections.singletonList(Instant.now().toString()));

            userUpdate.put("attributes", attributes);

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(userUpdate, headers);
            ResponseEntity<Void> response = restTemplate.exchange(url, HttpMethod.PUT, request, Void.class);

            if (!response.getStatusCode().is2xxSuccessful()) {
                throw new AuthException("Failed to update user terminal assignment: HTTP " + response.getStatusCode());
            }

        } catch (Exception e) {
            log.error("Error updating user terminal assignment", e);
            throw new AuthException("Failed to update terminal assignment: " + e.getMessage());
        }
    }

    private void removeUserTerminalAssignment(String userId, String accessToken, UserProfileDto currentUser) {
        try {
            String url = keycloakUrl + "/admin/realms/" + realm + "/users/" + userId;
            HttpHeaders headers = createAuthHeaders(accessToken);

            // Construire le payload complet pour préserver les données existantes
            Map<String, Object> userUpdate = new HashMap<>();
            userUpdate.put("id", userId);
            userUpdate.put("username", currentUser.getUsername());
            userUpdate.put("firstName", currentUser.getFirstName());
            userUpdate.put("lastName", currentUser.getLastName());
            userUpdate.put("email", currentUser.getEmail());
            userUpdate.put("enabled", currentUser.getEnabled());
            userUpdate.put("emailVerified", true);

            // Mettre à jour les attributs en supprimant ceux du terminal
            Map<String, List<String>> attributes = new HashMap<>();

            // Préserver seulement les attributs non-terminal
            if (currentUser.getPhoneNumber() != null) {
                attributes.put("phoneNumber", Collections.singletonList(currentUser.getPhoneNumber()));
            }
            if (currentUser.getRole() != null) {
                attributes.put("role", Collections.singletonList(currentUser.getRole().name()));
            }

            // NE PAS inclure les attributs terminal
            userUpdate.put("attributes", attributes);

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(userUpdate, headers);
            ResponseEntity<Void> response = restTemplate.exchange(url, HttpMethod.PUT, request, Void.class);

            if (!response.getStatusCode().is2xxSuccessful()) {
                throw new AuthException("Failed to remove user terminal assignment: HTTP " + response.getStatusCode());
            }

        } catch (Exception e) {
            log.error("Error removing user terminal assignment", e);
            throw new AuthException("Failed to remove terminal assignment: " + e.getMessage());
        }
    }

    private void ensureRoleExists(String roleName, String accessToken) {
        try {
            String url = keycloakUrl + "/admin/realms/" + realm + "/roles/" + roleName;
            HttpHeaders headers = createAuthHeaders(accessToken);
            HttpEntity<String> entity = new HttpEntity<>(headers);

            restTemplate.exchange(url, HttpMethod.GET, entity, JsonNode.class);
            log.debug("Role {} already exists", roleName);
        } catch (Exception e) {
            log.info("Creating role: {}", roleName);
            createRole(roleName, accessToken);
        }
    }

    private void createRole(String roleName, String accessToken) {
        try {
            String url = keycloakUrl + "/admin/realms/" + realm + "/roles";
            HttpHeaders headers = createAuthHeaders(accessToken);

            Map<String, Object> role = new HashMap<>();
            role.put("name", roleName);
            role.put("description", "Role " + roleName + " created automatically");

            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(role, headers);
            restTemplate.exchange(url, HttpMethod.POST, entity, String.class);
            log.info("Role {} created successfully", roleName);
        } catch (Exception e) {
            log.error("Error creating role: {}", roleName, e);
            throw new AuthException("Failed to create role: " + e.getMessage());
        }
    }

    private void assignRoleToUser(String userId, String roleName, String accessToken) {
        try {
            // S'assurer que le rôle existe
            ensureRoleExists(roleName, accessToken);

            // Récupérer la représentation du rôle
            String roleUrl = keycloakUrl + "/admin/realms/" + realm + "/roles/" + roleName;
            HttpHeaders headers = createAuthHeaders(accessToken);
            HttpEntity<String> roleEntity = new HttpEntity<>(headers);

            ResponseEntity<JsonNode> roleResponse = restTemplate.exchange(
                    roleUrl, HttpMethod.GET, roleEntity, JsonNode.class
            );

            // Assigner le rôle à l'utilisateur
            String assignUrl = keycloakUrl + "/admin/realms/" + realm + "/users/" + userId + "/role-mappings/realm";
            HttpEntity<List<JsonNode>> assignEntity = new HttpEntity<>(
                    Collections.singletonList(roleResponse.getBody()), headers
            );

            restTemplate.exchange(assignUrl, HttpMethod.POST, assignEntity, String.class);
            log.info("Role {} assigned to user {}", roleName, userId);
        } catch (Exception e) {
            log.error("Error assigning role {} to user {}", roleName, userId, e);
            throw new AuthException("Failed to assign role to user: " + e.getMessage());
        }
    }

    private void updateUserStatus(String userId, boolean enabled) {
        try {
            String accessToken = getAdminAccessToken();
            String url = keycloakUrl + "/admin/realms/" + realm + "/users/" + userId;
            HttpHeaders headers = createAuthHeaders(accessToken);

            Map<String, Object> user = new HashMap<>();
            user.put("enabled", enabled);

            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(user, headers);
            restTemplate.exchange(url, HttpMethod.PUT, entity, String.class);

            log.info("User {} successfully: {}", enabled ? "enabled" : "disabled", userId);
        } catch (Exception e) {
            log.error("Error {} user: {}", enabled ? "enabling" : "disabling", userId, e);
            throw new AuthException("Failed to " + (enabled ? "enable" : "disable") + " user: " + e.getMessage());
        }
    }

    private UserProfileDto convertToUserProfileDto(JsonNode userNode, String accessToken) {
        UserProfileDto userProfile = new UserProfileDto();
        userProfile.setId(userNode.path("id").asText());
        userProfile.setUsername(userNode.path("username").asText());
        userProfile.setEmail(userNode.path("email").asText());
        userProfile.setFirstName(userNode.path("firstName").asText());
        userProfile.setLastName(userNode.path("lastName").asText());
        userProfile.setEnabled(userNode.path("enabled").asBoolean(true));

        // 🔥 EXTRAIRE LES ATTRIBUTS TERMINAL
        JsonNode attributesNode = userNode.path("attributes");
        if (attributesNode.isObject()) {
            // Attributs classiques
            JsonNode phoneNode = attributesNode.path("phoneNumber");
            if (phoneNode.isArray() && phoneNode.size() > 0) {
                userProfile.setPhoneNumber(phoneNode.get(0).asText());
            }

            // 🔥 ATTRIBUTS TERMINAL
            JsonNode terminalIdNode = attributesNode.path("assigned_terminal_id");
            if (terminalIdNode.isArray() && terminalIdNode.size() > 0) {
                try {
                    Long terminalId = Long.parseLong(terminalIdNode.get(0).asText());
                    userProfile.setAssignedTerminalId(terminalId);

                    // Enrichir avec les données terminal
                    enrichUserWithTerminalData(userProfile, terminalId);
                } catch (NumberFormatException e) {
                    log.warn("Invalid terminal ID format for user {}: {}",
                            userProfile.getId(), terminalIdNode.get(0).asText());
                }
            }

            JsonNode portIdNode = attributesNode.path("assigned_port_id");
            if (portIdNode.isArray() && portIdNode.size() > 0) {
                try {
                    Long portId = Long.parseLong(portIdNode.get(0).asText());
                    userProfile.setAssignedPortId(portId);
                } catch (NumberFormatException e) {
                    log.warn("Invalid port ID format for user {}: {}",
                            userProfile.getId(), portIdNode.get(0).asText());
                }
            }

            JsonNode assignedAtNode = attributesNode.path("terminal_assigned_at");
            if (assignedAtNode.isArray() && assignedAtNode.size() > 0) {
                try {
                    Instant instant = Instant.parse(assignedAtNode.get(0).asText());
                    userProfile.setTerminalAssignedAt(LocalDateTime.ofInstant(instant, ZoneId.systemDefault()));
                } catch (Exception e) {
                    log.warn("Invalid terminal assignment date for user {}: {}",
                            userProfile.getId(), assignedAtNode.get(0).asText());
                }
            }
        }

        // Extraire les rôles
        try {
            String userId = userNode.path("id").asText();
            String rolesUrl = keycloakUrl + "/admin/realms/" + realm + "/users/" + userId + "/role-mappings/realm";
            HttpHeaders headers = createAuthHeaders(accessToken);
            HttpEntity<String> entity = new HttpEntity<>(headers);

            ResponseEntity<JsonNode[]> rolesResponse = restTemplate.exchange(
                    rolesUrl, HttpMethod.GET, entity, JsonNode[].class
            );

            if (rolesResponse.getStatusCode() == HttpStatus.OK && rolesResponse.getBody() != null) {
                String defaultRoleName = "default-roles-" + realm.toLowerCase();

                Optional<JsonNode> userRole = Arrays.stream(rolesResponse.getBody())
                        .filter(role -> {
                            String roleName = role.path("name").asText();
                            return !defaultRoleName.equals(roleName) &&
                                    !"offline_access".equals(roleName) &&
                                    !"uma_authorization".equals(roleName);
                        })
                        .findFirst();

                if (userRole.isPresent()) {
                    try {
                        String roleName = userRole.get().path("name").asText();
                        userProfile.setRole(UserProfileDto.Role.valueOf(roleName.toUpperCase()));
                    } catch (IllegalArgumentException e) {
                        userProfile.setRole(UserProfileDto.Role.OPERATOR);
                    }
                } else {
                    userProfile.setRole(UserProfileDto.Role.OPERATOR);
                }
            } else {
                userProfile.setRole(UserProfileDto.Role.OPERATOR);
            }
        } catch (Exception e) {
            log.warn("Error retrieving roles for user {}, using default role", userProfile.getUsername());
            userProfile.setRole(UserProfileDto.Role.OPERATOR);
        }

        // Timestamps
        Long createdTimestamp = userNode.path("createdTimestamp").asLong(0);
        if (createdTimestamp > 0) {
            userProfile.setCreatedAt(LocalDateTime.ofInstant(
                    Instant.ofEpochMilli(createdTimestamp),
                    ZoneId.systemDefault()
            ));
        }
        userProfile.setUpdatedAt(LocalDateTime.now());

        return userProfile;
    }

    private void enrichUserWithTerminalData(UserProfileDto userProfile, Long terminalId) {
        try {
            TerminalDto terminal = terminalServiceClient.getTerminalById(terminalId);
            if (terminal != null) {
                userProfile.setTerminalCode(terminal.getCode());
                userProfile.setTerminalDesignation(terminal.getDesignation());

                if (terminal.getPort() != null) {
                    userProfile.setPortCode(terminal.getPortCode());
                    userProfile.setPortName(terminal.getPort().getName());
                    // Synchroniser le portId si pas déjà fait
                    if (userProfile.getAssignedPortId() == null) {
                        userProfile.setAssignedPortId(terminal.getPortId());
                    }
                }

                log.debug("User {} enriched with terminal data: {} - {}",
                        userProfile.getId(), terminal.getCode(), terminal.getDesignation());
            } else {
                log.warn("Terminal {} not found for user {}", terminalId, userProfile.getId());
            }
        } catch (Exception e) {
            log.warn("Error enriching user {} with terminal {} data: {}",
                    userProfile.getId(), terminalId, e.getMessage());
        }
    }

    private String getUserRoleFromKeycloak(String userId, String accessToken) {
        try {
            String rolesUrl = keycloakUrl + "/admin/realms/" + realm + "/users/" + userId + "/role-mappings/realm";
            HttpHeaders headers = createAuthHeaders(accessToken);
            HttpEntity<String> entity = new HttpEntity<>(headers);

            ResponseEntity<JsonNode[]> rolesResponse = restTemplate.exchange(
                    rolesUrl, HttpMethod.GET, entity, JsonNode[].class
            );

            if (rolesResponse.getStatusCode() == HttpStatus.OK && rolesResponse.getBody() != null) {
                String defaultRoleName = "default-roles-" + realm.toLowerCase();

                Optional<JsonNode> userRole = Arrays.stream(rolesResponse.getBody())
                        .filter(role -> {
                            String roleName = role.path("name").asText();
                            return !defaultRoleName.equals(roleName) &&
                                    !"offline_access".equals(roleName) &&
                                    !"uma_authorization".equals(roleName);
                        })
                        .findFirst();

                if (userRole.isPresent()) {
                    return userRole.get().path("name").asText().toUpperCase();
                }
            }

            return "OPERATOR";
        } catch (Exception e) {
            log.warn("Error retrieving role for user {}: {}", userId, e.getMessage());
            return "OPERATOR";
        }
    }

    private String extractUserIdFromLocation(String location) {
        return location.replaceAll(".*/([^/]+)$", "$1");
    }
}