/*package com.example.auth_service.service;

import com.example.auth_service.dto.UserProfileDto;
import com.example.auth_service.exception.AuthException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.keycloak.admin.client.Keycloak;
import org.keycloak.admin.client.resource.RealmResource;
import org.keycloak.admin.client.resource.UserResource;
import org.keycloak.representations.idm.RoleRepresentation;
import org.keycloak.representations.idm.UserRepresentation;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.retry.annotation.Backoff;
import org.springframework.retry.annotation.Retryable;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.function.Supplier;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class KeycloakWrapperService {

    private final Keycloak keycloak;

    @Value("${keycloak.realm}")
    private String realm;

    /**
     * Méthode générique pour exécuter des opérations Keycloak avec gestion d'erreurs
     */
/*
    public <T> T executeKeycloakOperation(Supplier<T> operation, String operationName) {
        try {
            return operation.get();
        } catch (Exception e) {
            // Vérifier si l'erreur est liée aux métadonnées de profil
            if (isProfileMetadataError(e)) {
                log.warn("Profile metadata error detected in {}, this is a known compatibility issue", operationName);
                throw new AuthException("Profile metadata error in " + operationName + ": " + e.getMessage());
            } else {
                log.error("Error in {}: {}", operationName, e.getMessage(), e);
                throw new AuthException("Error in " + operationName + ": " + e.getMessage());
            }
        }
    }

    /**
     * Récupérer un utilisateur par ID de manière sûre
     */
/*
    @Retryable(value = {Exception.class}, maxAttempts = 3, backoff = @Backoff(delay = 1000))
    public UserProfileDto getUserByIdSafe(String userId) {
        return executeKeycloakOperation(() -> {
            RealmResource realmResource = keycloak.realm(realm);

            try {
                // Première tentative : utiliser la méthode directe sans métadonnées
                UserResource userResource = realmResource.users().get(userId);

                // Créer une représentation minimaliste pour éviter les métadonnées
                UserRepresentation user = getUserRepresentationSafe(userResource);

                return convertToDtoSafeWithoutMetadata(user, userResource);

            } catch (Exception e) {
                if (isProfileMetadataError(e)) {
                    log.warn("Profile metadata error, trying alternative approach for user: {}", userId);
                    return getUserByIdAlternative(userId);
                }
                throw e;
            }
        }, "getUserByIdSafe");
    }

    /**
     * Récupérer un utilisateur par nom d'utilisateur de manière sûre
     */
/*
    @Retryable(value = {Exception.class}, maxAttempts = 3, backoff = @Backoff(delay = 1000))
    public UserProfileDto getUserByUsernameSafe(String username) {
        return executeKeycloakOperation(() -> {
            RealmResource realmResource = keycloak.realm(realm);

            try {
                // Utiliser search avec une limite et exact match
                List<UserRepresentation> users = realmResource.users()
                        .search(username, 0, 10, true); // exact = true pour correspondance exacte

                // Filtrer pour obtenir une correspondance exacte (double sécurité)
                UserRepresentation user = users.stream()
                        .filter(u -> username.equals(u.getUsername()))
                        .findFirst()
                        .orElseThrow(() -> new AuthException("User not found: " + username));

                UserResource userResource = realmResource.users().get(user.getId());
                return convertToDtoSafeWithoutMetadata(user, userResource);

            } catch (Exception e) {
                if (isProfileMetadataError(e)) {
                    log.warn("Profile metadata error, trying alternative search for username: {}", username);
                    return getUserByUsernameAlternative(username);
                }
                throw e;
            }
        }, "getUserByUsernameSafe");
    }

    /**
     * Récupérer un utilisateur par email de manière sûre
     */
/*
    @Retryable(value = {Exception.class}, maxAttempts = 3, backoff = @Backoff(delay = 1000))
    public UserProfileDto getUserByEmailSafe(String email) {
        return executeKeycloakOperation(() -> {
            RealmResource realmResource = keycloak.realm(realm);

            try {
                // Utiliser search général au lieu de searchByEmail
                List<UserRepresentation> users = realmResource.users()
                        .search(null, null, null, email, 0, 10);

                // Filtrer pour obtenir une correspondance exacte
                UserRepresentation user = users.stream()
                        .filter(u -> email.equals(u.getEmail()))
                        .findFirst()
                        .orElseThrow(() -> new AuthException("User not found with email: " + email));

                UserResource userResource = realmResource.users().get(user.getId());
                return convertToDtoSafeWithoutMetadata(user, userResource);

            } catch (Exception e) {
                if (isProfileMetadataError(e)) {
                    log.warn("Profile metadata error, trying alternative search for email: {}", email);
                    return getUserByEmailAlternative(email);
                }
                throw e;
            }
        }, "getUserByEmailSafe");
    }

    /**
     * Récupérer tous les utilisateurs de manière sûre
     */
/*
    @Retryable(value = {Exception.class}, maxAttempts = 3, backoff = @Backoff(delay = 1000))
    public List<UserProfileDto> getAllUsersSafe() {
        return executeKeycloakOperation(() -> {
            RealmResource realmResource = keycloak.realm(realm);

            try {
                // Utiliser list() au lieu de search() pour éviter les métadonnées
                List<UserRepresentation> users = realmResource.users().list(0, 1000);

                return users.stream()
                        .map(user -> {
                            try {
                                UserResource userResource = realmResource.users().get(user.getId());
                                return convertToDtoSafeWithoutMetadata(user, userResource);
                            } catch (Exception e) {
                                if (isProfileMetadataError(e)) {
                                    log.warn("Profile metadata error for user {}, using minimal data", user.getUsername());
                                    return convertToDtoMinimal(user);
                                }
                                log.warn("Error converting user {}: {}", user.getUsername(), e.getMessage());
                                return null;
                            }
                        })
                        .filter(userDto -> userDto != null)
                        .collect(Collectors.toList());

            } catch (Exception e) {
                if (isProfileMetadataError(e)) {
                    log.warn("Profile metadata error in getAllUsers, trying alternative approach");
                    return getAllUsersAlternative();
                }
                throw e;
            }
        }, "getAllUsersSafe");
    }

    /**
     * Récupérer UserRepresentation de manière sûre
     */
/*
    private UserRepresentation getUserRepresentationSafe(UserResource userResource) {
        try {
            return userResource.toRepresentation();
        } catch (Exception e) {
            if (isProfileMetadataError(e)) {
                log.warn("Profile metadata error in toRepresentation, creating minimal representation");
                // Créer une représentation minimaliste
                UserRepresentation user = new UserRepresentation();
                // Les propriétés de base seront récupérées différemment
                return user;
            }
            throw e;
        }
    }

    /**
     * Méthode alternative pour récupérer un utilisateur par ID
     */
/*
    private UserProfileDto getUserByIdAlternative(String userId) {
        try {
            RealmResource realmResource = keycloak.realm(realm);

            // Récupérer via la liste des utilisateurs (évite les métadonnées)
            List<UserRepresentation> users = realmResource.users().list(0, 1000);

            UserRepresentation user = users.stream()
                    .filter(u -> userId.equals(u.getId()))
                    .findFirst()
                    .orElseThrow(() -> new AuthException("User not found: " + userId));

            UserResource userResource = realmResource.users().get(user.getId());
            return convertToDtoSafeWithoutMetadata(user, userResource);

        } catch (Exception e) {
            log.error("Alternative method failed for user ID: {}", userId, e);
            throw new AuthException("Failed to retrieve user by ID: " + e.getMessage());
        }
    }

    /**
     * Méthode alternative pour récupérer un utilisateur par nom d'utilisateur
     */
/*
    private UserProfileDto getUserByUsernameAlternative(String username) {
        try {
            RealmResource realmResource = keycloak.realm(realm);

            // Utiliser list() et filtrer manuellement
            List<UserRepresentation> users = realmResource.users().list(0, 1000);

            UserRepresentation user = users.stream()
                    .filter(u -> username.equals(u.getUsername()))
                    .findFirst()
                    .orElseThrow(() -> new AuthException("User not found: " + username));

            return convertToDtoMinimal(user);

        } catch (Exception e) {
            log.error("Alternative method failed for username: {}", username, e);
            throw new AuthException("Failed to retrieve user by username: " + e.getMessage());
        }
    }

    /**
     * Méthode alternative pour récupérer un utilisateur par email
     */
/*
    private UserProfileDto getUserByEmailAlternative(String email) {
        try {
            RealmResource realmResource = keycloak.realm(realm);

            // Utiliser list() et filtrer manuellement
            List<UserRepresentation> users = realmResource.users().list(0, 1000);

            UserRepresentation user = users.stream()
                    .filter(u -> email.equals(u.getEmail()))
                    .findFirst()
                    .orElseThrow(() -> new AuthException("User not found with email: " + email));

            return convertToDtoMinimal(user);

        } catch (Exception e) {
            log.error("Alternative method failed for email: {}", email, e);
            throw new AuthException("Failed to retrieve user by email: " + e.getMessage());
        }
    }

    /**
     * Méthode alternative pour récupérer tous les utilisateurs
     */
/*
    private List<UserProfileDto> getAllUsersAlternative() {
        try {
            RealmResource realmResource = keycloak.realm(realm);

            // Utiliser list() avec pagination
            List<UserRepresentation> users = realmResource.users().list(0, 1000);

            return users.stream()
                    .map(this::convertToDtoMinimal)
                    .filter(userDto -> userDto != null)
                    .collect(Collectors.toList());

        } catch (Exception e) {
            log.error("Alternative method failed for getAllUsers", e);
            throw new AuthException("Failed to retrieve all users: " + e.getMessage());
        }
    }

    /**
     * Vérifier si l'erreur est liée aux métadonnées de profil
     */
/*
    private boolean isProfileMetadataError(Exception e) {
        String message = e.getMessage();
        return message != null && (
                message.contains("multivalued") ||
                        message.contains("UserProfileAttributeMetadata") ||
                        message.contains("userProfileMetadata") ||
                        message.contains("UnrecognizedPropertyException") ||
                        message.contains("profile metadata") ||
                        message.contains("ProfileMetadata")
        );
    }

    /**
     * Convertir vers DTO de manière minimale (sans appels supplémentaires)
     */
/*
    private UserProfileDto convertToDtoMinimal(UserRepresentation user) {
        try {
            UserProfileDto dto = new UserProfileDto();
            dto.setId(user.getId());
            dto.setUsername(user.getUsername());
            dto.setEmail(user.getEmail());
            dto.setFirstName(user.getFirstName());
            dto.setLastName(user.getLastName());
            dto.setEnabled(user.isEnabled() != null ? user.isEnabled() : true);

            // Extract phone number from attributes
            if (user.getAttributes() != null && user.getAttributes().get("phoneNumber") != null) {
                List<String> phoneNumbers = user.getAttributes().get("phoneNumber");
                if (!phoneNumbers.isEmpty()) {
                    dto.setPhoneNumber(phoneNumbers.get(0));
                }
            }

            // Role par défaut
            dto.setRole(UserProfileDto.Role.OPERATOR);

            // Set timestamps
            if (user.getCreatedTimestamp() != null) {
                dto.setCreatedAt(LocalDateTime.ofInstant(
                        Instant.ofEpochMilli(user.getCreatedTimestamp()),
                        ZoneId.systemDefault()
                ));
            }
            dto.setUpdatedAt(LocalDateTime.now());

            return dto;
        } catch (Exception e) {
            log.error("Error in minimal conversion for user: {}", user.getUsername(), e);
            return null;
        }
    }

    /**
     * Convertir vers DTO sans récupérer les métadonnées
     */
/*
    private UserProfileDto convertToDtoSafeWithoutMetadata(UserRepresentation user, UserResource userResource) {
        UserProfileDto dto = new UserProfileDto();
        dto.setId(user.getId());
        dto.setUsername(user.getUsername());
        dto.setEmail(user.getEmail());
        dto.setFirstName(user.getFirstName());
        dto.setLastName(user.getLastName());
        dto.setEnabled(user.isEnabled() != null ? user.isEnabled() : true);

        // Extract phone number from attributes
        if (user.getAttributes() != null && user.getAttributes().get("phoneNumber") != null) {
            List<String> phoneNumbers = user.getAttributes().get("phoneNumber");
            if (!phoneNumbers.isEmpty()) {
                dto.setPhoneNumber(phoneNumbers.get(0));
            }
        }

        // Extract role from Keycloak roles de manière sûre
        try {
            List<RoleRepresentation> roles = userResource.roles().realmLevel().listEffective();
            if (!roles.isEmpty()) {
                for (RoleRepresentation role : roles) {
                    try {
                        // Correction : Utiliser !equals() au lieu de ! sur String
                        String defaultRoleName = "default-roles-" + realm.toLowerCase();
                        if (!defaultRoleName.equals(role.getName()) &&
                                !"offline_access".equals(role.getName()) &&
                                !"uma_authorization".equals(role.getName())) {

                            UserProfileDto.Role userRole = UserProfileDto.Role.valueOf(role.getName().toUpperCase());
                            dto.setRole(userRole);
                            break;
                        }
                    } catch (IllegalArgumentException e) {
                        log.debug("Role {} not found in enum, skipping", role.getName());
                    }
                }
            }

            if (dto.getRole() == null) {
                dto.setRole(UserProfileDto.Role.OPERATOR);
                log.debug("No valid role found for user {}, assigned default role OPERATOR", user.getUsername());
            }
        } catch (Exception e) {
            log.warn("Error retrieving roles for user {}, using default role", user.getUsername());
            dto.setRole(UserProfileDto.Role.OPERATOR);
        }

        // Set timestamps
        if (user.getCreatedTimestamp() != null) {
            dto.setCreatedAt(LocalDateTime.ofInstant(
                    Instant.ofEpochMilli(user.getCreatedTimestamp()),
                    ZoneId.systemDefault()
            ));
        }
        dto.setUpdatedAt(LocalDateTime.now());

        return dto;
    }

    /**
     * Méthode de conversion standard avec gestion d'erreurs
     */
/*
    private UserProfileDto convertToDtoSafe(UserRepresentation user, UserResource userResource) {
        try {
            return convertToDtoSafeWithoutMetadata(user, userResource);
        } catch (Exception e) {
            if (isProfileMetadataError(e)) {
                log.warn("Profile metadata error during conversion for user: {}, using minimal conversion", user.getUsername());
                return convertToDtoMinimal(user);
            }
            throw e;
        }
    }
}*/