package com.marsamaroc.escaleservice.service;

import com.marsamaroc.escaleservice.dto.TerminalDto;
import com.marsamaroc.escaleservice.dto.UserProfileDto;
import com.marsamaroc.escaleservice.enums.TypeVisite;
import com.marsamaroc.escaleservice.exception.AccessDeniedException;
import com.marsamaroc.escaleservice.exception.BusinessRuleException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class TerminalPermissionService {

    private final UserService userService;
    private final TerminalServiceClient terminalServiceClient;

    /**
     * Valide qu'un utilisateur peut créer une AD/DAP/Visite sur un terminal
     */
    public void validateTerminalAccess(Long terminalId, String operation) {
        log.debug("Validation accès terminal {} pour opération: {}", terminalId, operation);

        UserProfileDto user = userService.getCurrentUserProfile();

        // Les administrateurs ont accès à tout
        if (user.isAdministrator()) {
            log.debug("Accès autorisé - Utilisateur administrateur");
            return;
        }

        // Les opérateurs doivent avoir un terminal assigné
        if (!user.hasAssignedTerminal()) {
            throw new AccessDeniedException(
                    "Accès refusé: Aucun terminal assigné à l'utilisateur " + user.getUsername()
            );
        }

        // Vérifier si l'utilisateur peut accéder à ce terminal
        if (!canUserAccessTerminal(user, terminalId)) {
            throw new AccessDeniedException(String.format(
                    "Accès refusé: L'utilisateur %s ne peut pas effectuer l'opération '%s' sur le terminal %d. " +
                            "Seuls les terminaux du port %s (ID: %d) sont accessibles.",
                    user.getUsername(),
                    operation,
                    terminalId,
                    user.getPortName(),
                    user.getAssignedPortId()
            ));
        }

        log.debug("Accès autorisé - Terminal {} accessible par l'utilisateur {}", terminalId, user.getUsername());
    }

    /**
     * Valide qu'un utilisateur peut accéder à une visite maritime existante
     */
    public void validateVisiteAccess(Long visiteId, Long terminalIdFromVisite, String operation) {
        log.debug("Validation accès visite {} (terminal {}) pour opération: {}",
                visiteId, terminalIdFromVisite, operation);

        validateTerminalAccess(terminalIdFromVisite, operation);
    }

    /**
     * Valide la configuration des ports selon le type de visite et les permissions de l'utilisateur
     */
    public void validatePortConfiguration(TypeVisite typeVisite, Long portChargementId, Long portDechargementId, String operation) {
        log.debug("Validation configuration ports pour type visite: {}, chargement: {}, déchargement: {}",
                typeVisite, portChargementId, portDechargementId);

        UserProfileDto user = userService.getCurrentUserProfile();

        // Les administrateurs ont plus de flexibilité mais doivent respecter la logique métier de base
        if (user.isAdministrator()) {
            validateBasicPortRules(typeVisite, portChargementId, portDechargementId);
            return;
        }

        // Pour les opérateurs, validation stricte basée sur leur port assigné
        if (!user.hasAssignedTerminal()) {
            throw new AccessDeniedException("Accès refusé: Aucun port assigné à l'utilisateur " + user.getUsername());
        }

        Long userPortId = user.getAssignedPortId();
        String userPortName = user.getPortName();

        // Vérifier que la configuration est valide selon le type de visite
        if (!typeVisite.isValidPortConfiguration(userPortId, portChargementId, portDechargementId)) {
            throw new BusinessRuleException(String.format(
                    "Configuration des ports invalide pour %s. %s",
                    operation,
                    typeVisite.getPortConstraintDescription(userPortId, userPortName)
            ));
        }

        log.debug("Configuration ports validée pour l'utilisateur {} - Type: {}", user.getUsername(), typeVisite);
    }

    /**
     * Retourne les terminaux accessibles par l'utilisateur actuel
     */
    public List<TerminalDto> getUserAccessibleTerminals() {
        log.info("🔍 DEBUG: Début getUserAccessibleTerminals()");

        UserProfileDto user = userService.getCurrentUserProfile();

        // LOGS DE DEBUG DÉTAILLÉS
        log.info("🔍 DEBUG: UserProfile récupéré");
        log.info("🔍 DEBUG: - Username: '{}'", user != null ? user.getUsername() : "NULL");
        log.info("🔍 DEBUG: - isAdministrator: {}", user != null ? user.isAdministrator() : "NULL");
        log.info("🔍 DEBUG: - isOperator: {}", user != null ? user.isOperator() : "NULL");
        log.info("🔍 DEBUG: - hasAssignedTerminal: {}", user != null ? user.hasAssignedTerminal() : "NULL");
        log.info("🔍 DEBUG: - getAssignedPortId: {}", user != null ? user.getAssignedPortId() : "NULL");
        log.info("🔍 DEBUG: - getPortName: '{}'", user != null ? user.getPortName() : "NULL");

        if (user.isAdministrator()) {
            log.info("🔍 DEBUG: Utilisateur admin - récupération de tous les terminaux");
            List<TerminalDto> allTerminals = terminalServiceClient.getAllTerminals();
            log.info("🔍 DEBUG: Terminaux admin trouvés: {}", allTerminals.size());
            return allTerminals;
        }

        if (user.isOperator() && user.hasAssignedTerminal()) {
            Long portId = user.getAssignedPortId();
            log.info("🔍 DEBUG: Utilisateur opérateur - récupération terminaux du port: {}", portId);
            List<TerminalDto> portTerminals = terminalServiceClient.getTerminalsByPortId(portId);
            log.info("🔍 DEBUG: Terminaux port {} trouvés: {}", portId, portTerminals.size());

            if (!portTerminals.isEmpty()) {
                portTerminals.forEach(terminal ->
                        log.info("🔍 DEBUG: - Terminal ID: {}, Nom: {}, Port ID: {}",
                                terminal.getId(), terminal.getDesignation(), terminal.getPortId())
                );
            }

            return portTerminals;
        }

        log.warn("🔍 DEBUG: Aucune condition remplie - retour liste vide");
        log.warn("🔍 DEBUG: - isOperator: {}, hasAssignedTerminal: {}",
                user.isOperator(), user.hasAssignedTerminal());

        return List.of();
    }
    /**
     * Filtre une liste de terminaux selon les permissions utilisateur
     */
    public List<TerminalDto> filterAccessibleTerminals(List<TerminalDto> terminals) {
        UserProfileDto user = userService.getCurrentUserProfile();

        if (user.isAdministrator()) {
            return terminals; // Accès complet
        }

        if (user.isOperator() && user.hasAssignedTerminal()) {
            Long userPortId = user.getAssignedPortId();
            return terminals.stream()
                    .filter(terminal -> userPortId.equals(terminal.getPortId()))
                    .toList();
        }

        return List.of(); // Aucun accès
    }

    /**
     * Vérifie si un utilisateur peut accéder à un terminal spécifique
     */
    private boolean canUserAccessTerminal(UserProfileDto user, Long terminalId) {
        if (user.isAdministrator()) {
            return true;
        }

        if (user.isOperator() && user.hasAssignedTerminal()) {
            // Récupérer le terminal pour vérifier son port
            TerminalDto terminal = terminalServiceClient.getTerminalById(terminalId);
            if (terminal == null) {
                return false;
            }

            // L'utilisateur peut accéder aux terminaux de son port
            return user.getAssignedPortId().equals(terminal.getPortId());
        }

        return false;
    }

    /**
     * Validation des règles métier de base pour les ports
     */
    private void validateBasicPortRules(TypeVisite typeVisite, Long portChargementId, Long portDechargementId) {
        // Les ports de chargement et déchargement ne peuvent pas être identiques
        if (portChargementId.equals(portDechargementId)) {
            throw new BusinessRuleException(
                    "Le port de chargement et le port de déchargement ne peuvent pas être identiques"
            );
        }
    }

    /**
     * Retourne la description des contraintes pour un type de visite donné
     */
    public String getPortConstraintsDescription(TypeVisite typeVisite) {
        UserProfileDto user = userService.getCurrentUserProfile();

        if (user.hasAssignedTerminal()) {
            return typeVisite.getPortConstraintDescription(user.getAssignedPortId(), user.getPortName());
        }

        return "Contraintes de ports basées sur le type de visite sélectionné";
    }
}