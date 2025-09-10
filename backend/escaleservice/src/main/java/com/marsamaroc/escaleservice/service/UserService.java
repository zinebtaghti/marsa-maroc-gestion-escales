package com.marsamaroc.escaleservice.service;

import com.marsamaroc.escaleservice.client.UserServiceClient;
import com.marsamaroc.escaleservice.dto.TerminalDto;
import com.marsamaroc.escaleservice.dto.UserProfileDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class UserService {

    private final UserServiceClient userServiceClient;

    public UserProfileDto getCurrentUserProfile() {
        try {
            log.info("🔍 DEBUG: Début getCurrentUserProfile()");
            Map<String, Object> response = userServiceClient.getCurrentProfile();

            // LOGGING DÉTAILLÉ DE LA RÉPONSE
            log.info("🔍 DEBUG: Réponse complète user-service: {}", response);
            log.info("🔍 DEBUG: Clés disponibles: {}", response.keySet());

            @SuppressWarnings("unchecked")
            Map<String, Object> userData = (Map<String, Object>) response.get("user");

            if (userData == null) {
                log.error("🔍 DEBUG: userData est null dans la réponse");
                log.error("🔍 DEBUG: Structure complète de la réponse: {}", response);
                throw new RuntimeException("Données utilisateur non trouvées dans la réponse");
            }

            log.info("🔍 DEBUG: userData trouvé: {}", userData);
            log.info("🔍 DEBUG: Clés userData: {}", userData.keySet());

            UserProfileDto userProfile = mapToUserProfileDto(userData);

            // LOGGING DU RÉSULTAT FINAL
            log.info("🔍 DEBUG: UserProfile mappé:");
            log.info("🔍 DEBUG: - Username: {}", userProfile.getUsername());
            log.info("🔍 DEBUG: - Role: {}", userProfile.getRole());
            log.info("🔍 DEBUG: - AssignedTerminalId: {}", userProfile.getAssignedTerminalId());
            log.info("🔍 DEBUG: - AssignedPortId: {}", userProfile.getAssignedPortId());
            log.info("🔍 DEBUG: - PortName: {}", userProfile.getPortName());
            log.info("🔍 DEBUG: - hasAssignedTerminal(): {}", userProfile.hasAssignedTerminal());
            log.info("🔍 DEBUG: - isAdministrator(): {}", userProfile.isAdministrator());
            log.info("🔍 DEBUG: - isOperator(): {}", userProfile.isOperator());

            return userProfile;

        } catch (Exception e) {
            log.error("Erreur lors de la récupération du profil utilisateur: {}", e.getMessage(), e);
            throw new RuntimeException("Impossible de récupérer le profil utilisateur", e);
        }
    }

    public List<TerminalDto> getUserAccessibleTerminals() {
        try {
            log.info("🔍 DEBUG: Début getUserAccessibleTerminals()");
            Map<String, Object> response = userServiceClient.getMyAccessibleTerminals();

            log.info("🔍 DEBUG: Réponse terminaux: {}", response);

            @SuppressWarnings("unchecked")
            List<Map<String, Object>> terminalsData = (List<Map<String, Object>>) response.get("terminals");

            if (terminalsData == null) {
                log.warn("🔍 DEBUG: terminalsData est null");
                return List.of();
            }

            log.info("🔍 DEBUG: Nombre de terminaux reçus: {}", terminalsData.size());

            List<TerminalDto> terminals = terminalsData.stream()
                    .map(this::mapToTerminalDto)
                    .toList();

            // LOG des terminaux mappés
            terminals.forEach(terminal ->
                    log.info("🔍 DEBUG: Terminal mappé - ID: {}, Nom: {}, Port ID: {}",
                            terminal.getId(), terminal.getDesignation(), terminal.getPortId())
            );

            return terminals;

        } catch (Exception e) {
            log.error("Erreur lors de la récupération des terminaux accessibles: {}", e.getMessage(), e);
            return List.of();
        }
    }

    public boolean canUserAccessTerminal(Long terminalId) {
        try {
            log.info("🔍 DEBUG: Test accès terminal {} par l'utilisateur", terminalId);

            UserProfileDto user = getCurrentUserProfile();

            // Les administrateurs ont accès à tous les terminaux
            if (user.isAdministrator()) {
                log.info("🔍 DEBUG: Accès autorisé - utilisateur administrateur");
                return true;
            }

            // Les opérateurs ne peuvent accéder qu'aux terminaux de leur port
            if (user.isOperator() && user.hasAssignedTerminal()) {
                log.info("🔍 DEBUG: Utilisateur opérateur avec terminal assigné");

                List<TerminalDto> accessibleTerminals = getUserAccessibleTerminals();
                log.info("🔍 DEBUG: Terminaux accessibles trouvés: {}", accessibleTerminals.size());

                boolean canAccess = accessibleTerminals.stream()
                        .anyMatch(terminal -> terminal.getId().equals(terminalId));

                log.info("🔍 DEBUG: Résultat accès terminal {}: {}", terminalId, canAccess);
                return canAccess;
            }

            log.warn("🔍 DEBUG: Accès refusé - conditions non remplies");
            return false;

        } catch (Exception e) {
            log.error("Erreur lors de la vérification d'accès au terminal {}: {}", terminalId, e.getMessage());
            return false;
        }
    }

    public Long getUserPortId() {
        try {
            UserProfileDto user = getCurrentUserProfile();
            return user.getAssignedPortId();
        } catch (Exception e) {
            log.error("Erreur lors de la récupération du port utilisateur: {}", e.getMessage());
            return null;
        }
    }

    /**
     * 🔧 DEBUG: Méthode pour tester la connectivité avec user-service
     */
    public Map<String, Object> debugUserServiceConnection() {
        try {
            log.info("🔧 DEBUG: Test connexion user-service");
            Map<String, Object> response = userServiceClient.getCurrentProfile();
            log.info("🔧 DEBUG: Connexion réussie - réponse: {}", response);
            return response;
        } catch (Exception e) {
            log.error("🔧 DEBUG: Erreur connexion user-service: {}", e.getMessage(), e);
            throw e;
        }
    }

    private UserProfileDto mapToUserProfileDto(Map<String, Object> data) {
        log.info("🔍 DEBUG: Début mapToUserProfileDto avec données: {}", data);

        UserProfileDto user = new UserProfileDto();

        // Mapping des champs de base
        user.setId(getStringValue(data, "id"));
        user.setUsername(getStringValue(data, "username"));
        user.setEmail(getStringValue(data, "email"));
        user.setFirstName(getStringValue(data, "firstName"));
        user.setLastName(getStringValue(data, "lastName"));
        user.setPhoneNumber(getStringValue(data, "phoneNumber"));
        user.setEnabled(getBooleanValue(data, "enabled"));

        log.info("🔍 DEBUG: Champs de base mappés - Username: {}", user.getUsername());

        // Gestion du rôle avec plus de robustesse
        Object roleObj = data.get("role");
        log.info("🔍 DEBUG: roleObj brut: {} (type: {})", roleObj, roleObj != null ? roleObj.getClass() : "null");

        if (roleObj instanceof String) {
            try {
                user.setRole(UserProfileDto.Role.valueOf((String) roleObj));
                log.info("🔍 DEBUG: Role mappé: {}", user.getRole());
            } catch (IllegalArgumentException e) {
                log.warn("🔍 DEBUG: Role invalide: {}, utilisation OPERATOR par défaut", roleObj);
                user.setRole(UserProfileDto.Role.OPERATOR);
            }
        } else {
            log.warn("🔍 DEBUG: Role non String ou null, utilisation OPERATOR par défaut");
            user.setRole(UserProfileDto.Role.OPERATOR);
        }

        // Gestion des champs terminal avec logs détaillés
        user.setAssignedTerminalId(getLongValue(data, "assignedTerminalId"));
        user.setAssignedPortId(getLongValue(data, "assignedPortId"));
        user.setAssignedTerminalCode(getStringValue(data, "assignedTerminalCode"));
        user.setAssignedTerminalName(getStringValue(data, "assignedTerminalName"));
        user.setPortCode(getStringValue(data, "portCode"));
        user.setPortName(getStringValue(data, "portName"));

        // Vérifier d'autres variantes possibles des noms de champs
        if (user.getAssignedPortId() == null) {
            user.setAssignedPortId(getLongValue(data, "portId"));
            log.info("🔍 DEBUG: Essai mapping portId alternatif: {}", user.getAssignedPortId());
        }

        if (user.getPortName() == null) {
            user.setPortName(getStringValue(data, "port_name"));
            user.setPortName(user.getPortName() != null ? user.getPortName() : getStringValue(data, "portDesignation"));
            log.info("🔍 DEBUG: Essai mapping portName alternatif: {}", user.getPortName());
        }

        log.info("🔍 DEBUG: Mapping terminal terminé:");
        log.info("🔍 DEBUG: - assignedTerminalId: {}", user.getAssignedTerminalId());
        log.info("🔍 DEBUG: - assignedPortId: {}", user.getAssignedPortId());
        log.info("🔍 DEBUG: - portName: {}", user.getPortName());
        log.info("🔍 DEBUG: - hasAssignedTerminal(): {}", user.hasAssignedTerminal());

        return user;
    }

    private TerminalDto mapToTerminalDto(Map<String, Object> data) {
        log.info("🔍 DEBUG: Mapping terminal: {}", data);

        TerminalDto terminal = new TerminalDto();

        terminal.setId(getLongValue(data, "id"));
        terminal.setCode(getStringValue(data, "code"));
        terminal.setDesignation(getStringValue(data, "designation"));
        terminal.setDescription(getStringValue(data, "description"));
        terminal.setPortId(getLongValue(data, "portId"));
        terminal.setCargoTypeCode(getStringValue(data, "cargoTypeCode"));

        log.info("🔍 DEBUG: Terminal mappé - ID: {}, Designation: {}, Port ID: {}",
                terminal.getId(), terminal.getDesignation(), terminal.getPortId());

        return terminal;
    }

    // Méthodes utilitaires pour extraction sécurisée des valeurs
    private String getStringValue(Map<String, Object> data, String key) {
        Object value = data.get(key);
        if (value == null) {
            log.debug("🔍 DEBUG: Clé '{}' non trouvée ou null", key);
            return null;
        }
        String result = value.toString();
        log.debug("🔍 DEBUG: Clé '{}' = '{}'", key, result);
        return result;
    }

    private Long getLongValue(Map<String, Object> data, String key) {
        Object value = data.get(key);
        if (value == null) {
            log.debug("🔍 DEBUG: Clé '{}' non trouvée ou null", key);
            return null;
        }

        try {
            if (value instanceof Number) {
                Long result = ((Number) value).longValue();
                log.debug("🔍 DEBUG: Clé '{}' = {} (Number)", key, result);
                return result;
            } else if (value instanceof String) {
                Long result = Long.parseLong((String) value);
                log.debug("🔍 DEBUG: Clé '{}' = {} (String parsée)", key, result);
                return result;
            } else {
                log.warn("🔍 DEBUG: Clé '{}' a un type inattendu: {} ({})", key, value, value.getClass());
                return null;
            }
        } catch (NumberFormatException e) {
            log.warn("🔍 DEBUG: Impossible de parser '{}' en Long pour la clé '{}'", value, key);
            return null;
        }
    }

    private Boolean getBooleanValue(Map<String, Object> data, String key) {
        Object value = data.get(key);
        if (value == null) {
            log.debug("🔍 DEBUG: Clé '{}' non trouvée ou null", key);
            return null;
        }

        if (value instanceof Boolean) {
            Boolean result = (Boolean) value;
            log.debug("🔍 DEBUG: Clé '{}' = {}", key, result);
            return result;
        } else if (value instanceof String) {
            Boolean result = Boolean.parseBoolean((String) value);
            log.debug("🔍 DEBUG: Clé '{}' = {} (String parsée)", key, result);
            return result;
        } else {
            log.warn("🔍 DEBUG: Clé '{}' a un type inattendu: {} ({})", key, value, value.getClass());
            return null;
        }
    }
}