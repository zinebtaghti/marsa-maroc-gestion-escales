package com.example.auth_service.controller;

import com.example.auth_service.dto.*;
import com.example.auth_service.service.AuthService;
import com.example.auth_service.service.KeycloakRestService;
import com.example.auth_service.service.ProfileService;
import com.example.auth_service.client.TerminalServiceClient;
import com.example.auth_service.exception.AuthException;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
@Slf4j
public class AuthController {

    private final AuthService authService;
    private final KeycloakRestService keycloakRestService;
    private final ProfileService profileService;
    private final TerminalServiceClient terminalServiceClient;

    // =================== AUTHENTIFICATION ===================

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest loginRequest) {
        log.info("Login attempt for user: {}", loginRequest.getUsername());
        try {
            LoginResponse response = authService.login(loginRequest);
            log.info("Login successful for user: {}", loginRequest.getUsername());
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("Login failed for user: {}", loginRequest.getUsername(), e);
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new LoginResponse(null, null, null, null, null));
        }
    }

    @PostMapping("/refresh")
    public ResponseEntity<?> refreshToken(@RequestBody Map<String, String> request) {
        try {
            String refreshToken = request.get("refresh_token");
            if (refreshToken == null || refreshToken.trim().isEmpty()) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "Refresh token is required"));
            }

            LoginResponse response = authService.refreshToken(refreshToken);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("Token refresh failed", e);
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Token refresh failed: " + e.getMessage()));
        }
    }
    @PutMapping("/admin/users/{userId}")
    @PreAuthorize("hasRole('ADMINISTRATOR')")
    public ResponseEntity<?> updateUser(
            @PathVariable String userId,
            @Valid @RequestBody UpdateUserRequest updateRequest,
            Authentication authentication) {

        log.info("Update user attempt for userId: {} by admin: {}",
                userId, authentication.getName());

        try {
            // Vérifier que l'utilisateur existe
            UserProfileDto existingUser;
            try {
                existingUser = keycloakRestService.getUserById(userId);
            } catch (Exception e) {
                log.error("User not found: {}", userId);
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of("error", "User not found"));
            }

            // Vérifier la disponibilité de l'email si changé
            if (updateRequest.hasEmailUpdate() &&
                    !updateRequest.getEmail().equals(existingUser.getEmail())) {

                if (!keycloakRestService.isEmailAvailable(updateRequest.getEmail())) {
                    return ResponseEntity.status(HttpStatus.CONFLICT)
                            .body(Map.of("error", "Email is already in use"));
                }
            }

            // Valider le terminal si fourni
            if (updateRequest.hasTerminalUpdate()) {
                try {
                    TerminalDto terminal = terminalServiceClient.getTerminalById(
                            updateRequest.getAssignedTerminalId());
                    if (terminal == null) {
                        return ResponseEntity.badRequest()
                                .body(Map.of("error", "Terminal not found with ID: " +
                                        updateRequest.getAssignedTerminalId()));
                    }
                } catch (Exception e) {
                    log.error("Terminal validation failed for ID: {}",
                            updateRequest.getAssignedTerminalId(), e);
                    return ResponseEntity.badRequest()
                            .body(Map.of("error", "Invalid terminal ID"));
                }
            }

            // Vérifier que l'admin ne change pas son propre rôle en OPERATOR
            if (updateRequest.hasRoleUpdate()) {
                Jwt jwt = (Jwt) authentication.getPrincipal();
                String currentUserId = jwt.getSubject();

                if (userId.equals(currentUserId) &&
                        updateRequest.getRole() == UserProfileDto.Role.OPERATOR) {
                    return ResponseEntity.badRequest()
                            .body(Map.of("error", "You cannot demote your own administrator role"));
                }
            }

            // Effectuer la mise à jour
            UserProfileDto updatedUser = keycloakRestService.updateUser(userId, updateRequest);

            log.info("User updated successfully: {} by admin: {}",
                    userId, authentication.getName());

            // Construire une réponse détaillée
            Map<String, Object> response = new HashMap<>();
            response.put("message", "User updated successfully");
            response.put("user", updatedUser);
            response.put("updatedFields", buildUpdatedFieldsList(updateRequest));
            response.put("timestamp", System.currentTimeMillis());

            return ResponseEntity.ok(response);

        } catch (AuthException e) {
            log.error("Auth error updating user: {}", userId, e);
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            log.error("Failed to update user: {}", userId, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to update user: " + e.getMessage()));
        }
    }
    private List<String> buildUpdatedFieldsList(UpdateUserRequest updateRequest) {
        List<String> updatedFields = new ArrayList<>();

        if (updateRequest.hasEmailUpdate()) {
            updatedFields.add("email");
        }
        if (updateRequest.hasNameUpdate()) {
            if (updateRequest.getFirstName() != null) updatedFields.add("firstName");
            if (updateRequest.getLastName() != null) updatedFields.add("lastName");
        }
        if (updateRequest.hasPhoneUpdate()) {
            updatedFields.add("phoneNumber");
        }
        if (updateRequest.hasRoleUpdate()) {
            updatedFields.add("role");
        }
        if (updateRequest.hasTerminalUpdate()) {
            updatedFields.add("assignedTerminalId");
        }

        return updatedFields;
    }

    @GetMapping("/validate")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'OPERATOR')")
    public ResponseEntity<?> validateToken(Authentication authentication) {
        try {
            Jwt jwt = (Jwt) authentication.getPrincipal();
            UserProfileDto user = profileService.getCurrentUserProfile();

            Map<String, Object> response = new HashMap<>();
            response.put("valid", true);
            response.put("user", user);
            response.put("roles", authentication.getAuthorities());
            response.put("tokenInfo", Map.of(
                    "subject", jwt.getSubject(),
                    "issuer", jwt.getIssuer(),
                    "expiration", jwt.getExpiresAt()
            ));

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("Token validation failed", e);
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Token validation failed"));
        }
    }

    @PostMapping("/logout")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'OPERATOR')")
    public ResponseEntity<?> logout(Authentication authentication) {
        try {
            String username = authentication.getName();
            log.info("Logout request for user: {}", username);

            // Ici vous pourriez implémenter une invalidation côté serveur
            // ou simplement logger la déconnexion

            return ResponseEntity.ok(Map.of(
                    "message", "Logged out successfully",
                    "timestamp", System.currentTimeMillis()
            ));
        } catch (Exception e) {
            log.error("Logout failed", e);
            return ResponseEntity.ok(Map.of("message", "Logout completed"));
        }
    }

    // =================== GESTION UTILISATEURS (ADMIN) ===================

    @PostMapping("/register")
    @PreAuthorize("hasRole('ADMINISTRATOR')")
    public ResponseEntity<?> register(
            @Valid @RequestBody RegisterRequest registerRequest,
            Authentication authentication) {
        log.info("Registration attempt for user: {} by admin: {}",
                registerRequest.getUsername(), authentication.getName());

        try {
            // Vérifications disponibilité
            if (!keycloakRestService.isUsernameAvailable(registerRequest.getUsername())) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "Username is already taken"));
            }

            if (!keycloakRestService.isEmailAvailable(registerRequest.getEmail())) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "Email is already in use"));
            }

            // Validation terminal si fourni
            if (registerRequest.getAssignedTerminalId() != null) {
                try {
                    TerminalDto terminal = terminalServiceClient.getTerminalById(
                            registerRequest.getAssignedTerminalId());
                    if (terminal == null) {
                        return ResponseEntity.badRequest()
                                .body(Map.of("error", "Terminal not found with ID: " +
                                        registerRequest.getAssignedTerminalId()));
                    }
                } catch (Exception e) {
                    return ResponseEntity.badRequest()
                            .body(Map.of("error", "Invalid terminal ID"));
                }
            }

            // Créer l'utilisateur
            String userId = keycloakRestService.createUser(registerRequest);
            UserProfileDto response = keycloakRestService.getUserById(userId);

            log.info("User registered successfully: {} by admin: {}",
                    registerRequest.getUsername(), authentication.getName());
            return ResponseEntity.status(HttpStatus.CREATED).body(response);

        } catch (Exception e) {
            log.error("Registration failed for user: {}", registerRequest.getUsername(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Registration failed: " + e.getMessage()));
        }
    }

    @GetMapping("/admin/users")
    @PreAuthorize("hasRole('ADMINISTRATOR')")
    public ResponseEntity<?> getAllUsers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) Long terminalId) {

        try {
            List<UserProfileDto> allUsers = keycloakRestService.getAllUsers();

            // Filtrer selon les critères
            List<UserProfileDto> filteredUsers = allUsers.stream()
                    .filter(user -> search == null || search.trim().isEmpty() ||
                            user.getUsername().toLowerCase().contains(search.toLowerCase()) ||
                            (user.getEmail() != null && user.getEmail().toLowerCase().contains(search.toLowerCase())))
                    .filter(user -> role == null || role.trim().isEmpty() ||
                            (user.getRole() != null && role.equalsIgnoreCase(user.getRole().name())))
                    .filter(user -> terminalId == null ||
                            (user.getAssignedTerminalId() != null && user.getAssignedTerminalId().equals(terminalId)))
                    .collect(Collectors.toList());

            // Pagination manuelle
            int start = page * size;
            int end = Math.min(start + size, filteredUsers.size());
            List<UserProfileDto> pageUsers = filteredUsers.subList(start, end);

            Map<String, Object> response = new HashMap<>();
            response.put("users", pageUsers);
            response.put("totalElements", filteredUsers.size());
            response.put("totalPages", (int) Math.ceil((double) filteredUsers.size() / size));
            response.put("currentPage", page);
            response.put("size", size);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("Failed to get all users", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to retrieve users: " + e.getMessage()));
        }
    }

    @GetMapping("/admin/users/{userId}")
    @PreAuthorize("hasRole('ADMINISTRATOR')")
    public ResponseEntity<?> getUserById(@PathVariable String userId) {
        try {
            UserProfileDto user = keycloakRestService.getUserById(userId);
            return ResponseEntity.ok(user);
        } catch (Exception e) {
            log.error("Failed to get user by ID: {}", userId, e);
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", "User not found"));
        }
    }

    @PutMapping("/admin/users/{userId}/enable")
    @PreAuthorize("hasRole('ADMINISTRATOR')")
    public ResponseEntity<?> enableUser(@PathVariable String userId, Authentication authentication) {
        try {
            keycloakRestService.enableUser(userId);
            log.info("User {} enabled by admin: {}", userId, authentication.getName());
            return ResponseEntity.ok(Map.of("message", "User enabled successfully"));
        } catch (Exception e) {
            log.error("Failed to enable user: {}", userId, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to enable user"));
        }
    }

    @PutMapping("/admin/users/{userId}/disable")
    @PreAuthorize("hasRole('ADMINISTRATOR')")
    public ResponseEntity<?> disableUser(@PathVariable String userId, Authentication authentication) {
        try {
            // Vérifier que l'admin ne se désactive pas lui-même
            Jwt jwt = (Jwt) authentication.getPrincipal();
            if (userId.equals(jwt.getSubject())) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "You cannot disable your own account"));
            }

            keycloakRestService.disableUser(userId);
            log.info("User {} disabled by admin: {}", userId, authentication.getName());
            return ResponseEntity.ok(Map.of("message", "User disabled successfully"));
        } catch (Exception e) {
            log.error("Failed to disable user: {}", userId, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to disable user"));
        }
    }

    @DeleteMapping("/admin/users/{userId}")
    @PreAuthorize("hasRole('ADMINISTRATOR')")
    public ResponseEntity<?> deleteUser(@PathVariable String userId, Authentication authentication) {
        try {
            // Vérifier que l'admin ne se supprime pas lui-même
            Jwt jwt = (Jwt) authentication.getPrincipal();
            if (userId.equals(jwt.getSubject())) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "You cannot delete your own account"));
            }

            keycloakRestService.deleteUser(userId);
            log.info("User {} deleted by admin: {}", userId, authentication.getName());
            return ResponseEntity.ok(Map.of("message", "User deleted successfully"));
        } catch (Exception e) {
            log.error("Failed to delete user: {}", userId, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to delete user"));
        }
    }

    // =================== GESTION TERMINAUX ===================

    @PutMapping("/admin/users/{userId}/assign-terminal")
    @PreAuthorize("hasRole('ADMINISTRATOR')")
    public ResponseEntity<?> assignTerminalToUser(
            @PathVariable String userId,
            @RequestBody Map<String, Long> request,
            Authentication authentication) {

        try {
            Long terminalId = request.get("terminalId");
            if (terminalId == null) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "Terminal ID is required"));
            }

            // Vérifier que le terminal existe
            TerminalDto terminal = terminalServiceClient.getTerminalById(terminalId);
            if (terminal == null) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "Terminal not found"));
            }

            // Assigner le terminal
            UserProfileDto updatedUser = keycloakRestService.assignTerminalToUser(userId, terminalId);

            log.info("Terminal {} assigned to user {} by admin: {}",
                    terminalId, userId, authentication.getName());

            return ResponseEntity.ok(Map.of(
                    "message", "Terminal assigned successfully",
                    "user", updatedUser
            ));
        } catch (Exception e) {
            log.error("Failed to assign terminal to user: {}", userId, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to assign terminal"));
        }
    }

    @DeleteMapping("/admin/users/{userId}/unassign-terminal")
    @PreAuthorize("hasRole('ADMINISTRATOR')")
    public ResponseEntity<?> unassignTerminalFromUser(
            @PathVariable String userId,
            Authentication authentication) {

        try {
            UserProfileDto updatedUser = keycloakRestService.unassignTerminalFromUser(userId);

            log.info("Terminal unassigned from user {} by admin: {}",
                    userId, authentication.getName());

            return ResponseEntity.ok(Map.of(
                    "message", "Terminal unassigned successfully",
                    "user", updatedUser
            ));
        } catch (Exception e) {
            log.error("Failed to unassign terminal from user: {}", userId, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to unassign terminal"));
        }
    }

    @PutMapping("/switch-terminal")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<?> switchTerminal(
            @RequestBody Map<String, Long> request,
            Authentication authentication) {

        try {
            Jwt jwt = (Jwt) authentication.getPrincipal();
            String userId = jwt.getSubject();
            Long newTerminalId = request.get("terminalId");

            if (newTerminalId == null) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "Terminal ID is required"));
            }

            // Vérifier que l'operator peut accéder à ce terminal (même port)
            UserProfileDto currentUser = profileService.getCurrentUserProfile();
            if (currentUser.getAssignedTerminalId() == null) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "No terminal currently assigned"));
            }

            // Vérifier que les terminaux sont dans le même port
            TerminalDto currentTerminal = terminalServiceClient.getTerminalById(
                    currentUser.getAssignedTerminalId());
            TerminalDto newTerminal = terminalServiceClient.getTerminalById(newTerminalId);

            if (!currentTerminal.getPortId().equals(newTerminal.getPortId())) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "Cannot switch to terminal in different port"));
            }

            // Effectuer le switch
            UserProfileDto updatedUser = keycloakRestService.assignTerminalToUser(userId, newTerminalId);

            log.info("User {} switched from terminal {} to terminal {}",
                    userId, currentUser.getAssignedTerminalId(), newTerminalId);

            return ResponseEntity.ok(Map.of(
                    "message", "Terminal switched successfully",
                    "user", updatedUser,
                    "previousTerminal", currentTerminal,
                    "newTerminal", newTerminal
            ));
        } catch (Exception e) {
            log.error("Failed to switch terminal", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to switch terminal"));
        }
    }

    @GetMapping("/my-accessible-terminals")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<?> getMyAccessibleTerminals(Authentication authentication) {
        try {
            UserProfileDto currentUser = profileService.getCurrentUserProfile();

            if (currentUser.getAssignedTerminalId() == null) {
                return ResponseEntity.ok(Map.of(
                        "terminals", List.of(),
                        "message", "No terminal assigned"
                ));
            }

            // Récupérer le terminal assigné
            TerminalDto assignedTerminal = terminalServiceClient.getTerminalById(
                    currentUser.getAssignedTerminalId());

            // Récupérer tous les terminaux du même port
            List<TerminalDto> accessibleTerminals = terminalServiceClient
                    .getTerminalsByPortId(assignedTerminal.getPortId());

            return ResponseEntity.ok(Map.of(
                    "terminals", accessibleTerminals,
                    "assignedTerminal", assignedTerminal,
                    "totalCount", accessibleTerminals.size()
            ));
        } catch (Exception e) {
            log.error("Failed to get accessible terminals", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to get accessible terminals"));
        }
    }

    // =================== UTILITAIRES ET STATISTIQUES ===================

    @GetMapping("/check-availability")
    public ResponseEntity<?> checkAvailability(
            @RequestParam(required = false) String username,
            @RequestParam(required = false) String email) {

        try {
            Map<String, Boolean> result = new HashMap<>();

            if (username != null) {
                result.put("usernameAvailable", keycloakRestService.isUsernameAvailable(username));
            }

            if (email != null) {
                result.put("emailAvailable", keycloakRestService.isEmailAvailable(email));
            }

            if (result.isEmpty()) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "Either username or email parameter is required"));
            }

            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("Failed to check availability", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to check availability"));
        }
    }

    @GetMapping("/admin/statistics")
    @PreAuthorize("hasRole('ADMINISTRATOR')")
    public ResponseEntity<?> getUserStatistics() {
        try {
            UserStatisticsDto statistics = keycloakRestService.getUserStatistics();

            // Ajouter des statistiques par terminal
            List<UserProfileDto> users = keycloakRestService.getAllUsers();
            Map<Long, Long> usersByTerminal = users.stream()
                    .filter(user -> user.getAssignedTerminalId() != null)
                    .collect(Collectors.groupingBy(
                            UserProfileDto::getAssignedTerminalId,
                            Collectors.counting()
                    ));

            Map<String, Object> enrichedStats = new HashMap<>();
            enrichedStats.put("userStats", statistics);
            enrichedStats.put("usersByTerminal", usersByTerminal);
            enrichedStats.put("unassignedUsers", users.stream()
                    .filter(user -> user.getAssignedTerminalId() == null)
                    .count());
            enrichedStats.put("timestamp", System.currentTimeMillis());

            return ResponseEntity.ok(enrichedStats);
        } catch (Exception e) {
            log.error("Error getting statistics", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to get statistics"));
        }
    }

    @GetMapping("/admin/users/search")
    @PreAuthorize("hasRole('ADMINISTRATOR')")
    public ResponseEntity<?> searchUsers(
            @RequestParam(required = false) String username,
            @RequestParam(required = false) String email,
            @RequestParam(required = false) Long terminalId) {

        try {
            List<UserProfileDto> results = null;

            if (username != null) {
                try {
                    UserProfileDto user = keycloakRestService.getUserByUsername(username);
                    results = List.of(user);
                } catch (AuthException e) {
                    results = List.of();
                }
            } else if (email != null) {
                try {
                    UserProfileDto user = keycloakRestService.getUserByEmail(email);
                    results = List.of(user);
                } catch (AuthException e) {
                    results = List.of();
                }
            } else if (terminalId != null) {
                List<UserProfileDto> allUsers = keycloakRestService.getAllUsers();
                results = allUsers.stream()
                        .filter(user -> terminalId.equals(user.getAssignedTerminalId()))
                        .collect(Collectors.toList());
            } else {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "At least one search parameter is required"));
            }

            return ResponseEntity.ok(Map.of(
                    "users", results,
                    "totalFound", results.size()
            ));
        } catch (Exception e) {
            log.error("Failed to search users", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to search users"));
        }
    }

    @GetMapping("/profile/me")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'OPERATOR')")
    public ResponseEntity<?> getCurrentProfile(Authentication authentication) {
        try {
            UserProfileDto profile = profileService.getCurrentUserProfile();

            Map<String, Object> response = new HashMap<>();
            response.put("user", profile);
            response.put("permissions", Map.of(
                    "canCreateUsers", authentication.getAuthorities().stream()
                            .anyMatch(a -> a.getAuthority().equals("ROLE_ADMINISTRATOR")),
                    "canSwitchTerminals", authentication.getAuthorities().stream()
                            .anyMatch(a -> a.getAuthority().equals("ROLE_OPERATOR")) &&
                            profile.getAssignedTerminalId() != null
            ));

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("Failed to get current profile", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to get profile"));
        }
    }

    @GetMapping("/debug/jwt-info")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'OPERATOR')")
    public ResponseEntity<?> getJwtDebugInfo(Authentication authentication) {
        try {
            Jwt jwt = (Jwt) authentication.getPrincipal();

            Map<String, Object> debugInfo = new HashMap<>();
            debugInfo.put("subject", jwt.getSubject());
            debugInfo.put("issuer", jwt.getIssuer());
            debugInfo.put("audience", jwt.getAudience());
            debugInfo.put("expiresAt", jwt.getExpiresAt());
            debugInfo.put("issuedAt", jwt.getIssuedAt());
            debugInfo.put("claims", jwt.getClaims());
            debugInfo.put("authorities", authentication.getAuthorities());
            debugInfo.put("name", authentication.getName());

            return ResponseEntity.ok(debugInfo);
        } catch (Exception e) {
            log.error("Failed to get JWT debug info", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to get debug info"));
        }
    }

    // =================== CLASSES INTERNES ===================

    public static class UserStatisticsDto {
        private long totalUsers;
        private long enabledUsers;
        private long disabledUsers;
        private long operatorUsers;
        private long administratorUsers;

        public UserStatisticsDto() {}

        public UserStatisticsDto(long totalUsers, long enabledUsers, long disabledUsers,
                                 long operatorUsers, long administratorUsers) {
            this.totalUsers = totalUsers;
            this.enabledUsers = enabledUsers;
            this.disabledUsers = disabledUsers;
            this.operatorUsers = operatorUsers;
            this.administratorUsers = administratorUsers;
        }

        // Getters and setters
        public long getTotalUsers() { return totalUsers; }
        public void setTotalUsers(long totalUsers) { this.totalUsers = totalUsers; }

        public long getEnabledUsers() { return enabledUsers; }
        public void setEnabledUsers(long enabledUsers) { this.enabledUsers = enabledUsers; }

        public long getDisabledUsers() { return disabledUsers; }
        public void setDisabledUsers(long disabledUsers) { this.disabledUsers = disabledUsers; }

        public long getOperatorUsers() { return operatorUsers; }
        public void setOperatorUsers(long operatorUsers) { this.operatorUsers = operatorUsers; }

        public long getAdministratorUsers() { return administratorUsers; }
        public void setAdministratorUsers(long administratorUsers) { this.administratorUsers = administratorUsers; }
    }
    /**
     * 🔥 ENDPOINT DEBUG pour tester l'API Terminal (corrigé)
     */
    @GetMapping("/debug/terminal/{id}")
    @PreAuthorize("hasRole('ADMINISTRATOR')")
    public ResponseEntity<?> debugTerminal(@PathVariable Long id) {
        try {
            TerminalDto terminal = terminalServiceClient.getTerminalById(id);

            Map<String, Object> debugInfo = new HashMap<>();
            debugInfo.put("terminalFound", terminal != null);

            if (terminal != null) {
                debugInfo.put("terminalId", terminal.getId());
                debugInfo.put("terminalCode", terminal.getCode());
                debugInfo.put("terminalDesignation", terminal.getDesignation());
                debugInfo.put("portId", terminal.getPortId());
                debugInfo.put("portCode", terminal.getPortCode());
                debugInfo.put("portDesignation", terminal.getPortDesignation());

                // 🔥 Informations spécifiques au port
                Map<String, Object> portInfo = new HashMap<>();
                portInfo.put("portId", terminal.getPortId());
                portInfo.put("portCode", terminal.getPortCode());
                portInfo.put("portDesignation", terminal.getPortDesignation());
                portInfo.put("portObject", terminal.getPort());
                debugInfo.put("portInfo", portInfo);

                // 🔥 Vérifier tous les champs disponibles
                Map<String, Object> allFields = new HashMap<>();
                allFields.put("id", terminal.getId());
                allFields.put("code", terminal.getCode());
                allFields.put("designation", terminal.getDesignation());
                allFields.put("description", terminal.getDescription());
                allFields.put("portId", terminal.getPortId());
                allFields.put("cargoTypeCode", terminal.getCargoTypeCode());
                allFields.put("longueur", terminal.getLongueur());
                allFields.put("largeur", terminal.getLargeur());
                allFields.put("profondeur", terminal.getProfondeur());
                allFields.put("capaciteMaximale", terminal.getCapaciteMaximale());
                allFields.put("equipements", terminal.getEquipements());
                allFields.put("statut", terminal.getStatut());
                allFields.put("createdBy", terminal.getCreatedBy());
                allFields.put("updatedBy", terminal.getUpdatedBy());
                allFields.put("dateCreation", terminal.getDateCreation());
                allFields.put("dateModification", terminal.getDateModification());
                allFields.put("port", terminal.getPort());
                allFields.put("portCode", terminal.getPortCode());
                allFields.put("portDesignation", terminal.getPortDesignation());
                allFields.put("cargoTypeDesignation", terminal.getCargoTypeDesignation());
                allFields.put("nombreQuais", terminal.getNombreQuais());
                allFields.put("nombreParcs", terminal.getNombreParcs());
                allFields.put("volume", terminal.getVolume());
                allFields.put("efficiency", terminal.getEfficiency());
                allFields.put("operational", terminal.getOperational());

                debugInfo.put("allFields", allFields);

                // 🔥 Test des méthodes utilitaires
                Map<String, Object> utilityMethods = new HashMap<>();
                utilityMethods.put("calculateVolume", terminal.calculateVolume());
                utilityMethods.put("calculateEfficiency", terminal.calculateEfficiency());
                utilityMethods.put("isOperational", terminal.isOperational());
                debugInfo.put("utilityMethods", utilityMethods);
            }

            return ResponseEntity.ok(debugInfo);
        } catch (Exception e) {
            log.error("Error debugging terminal {}", id, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to get terminal info: " + e.getMessage()));
        }
    }
}