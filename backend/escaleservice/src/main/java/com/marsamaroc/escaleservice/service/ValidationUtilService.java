package com.marsamaroc.escaleservice.service;

import com.marsamaroc.escaleservice.dto.PortDto;
import com.marsamaroc.escaleservice.dto.TerminalDto;
import com.marsamaroc.escaleservice.dto.UserProfileDto;
import com.marsamaroc.escaleservice.enums.TypeVisite;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ValidationUtilService {

    private final UserService userService;
    private final PortServiceClient portServiceClient;
    private final TerminalServiceClient terminalServiceClient;

    /**
     * Retourne les ports valides pour le chargement selon le type de visite
     */
    public List<PortDto> getValidPortsForChargement(TypeVisite typeVisite) {
        UserProfileDto user = userService.getCurrentUserProfile();
        List<PortDto> allPorts = portServiceClient.getAllPorts();

        if (user.isAdministrator()) {
            return allPorts; // Administrateur peut choisir n'importe quel port
        }

        if (!user.hasAssignedTerminal()) {
            return List.of(); // Pas de port assigné
        }

        Long userPortId = user.getAssignedPortId();

        switch (typeVisite) {
            case EXPORT:
                // Pour export, le port de chargement doit être celui de l'utilisateur
                return allPorts.stream()
                        .filter(port -> userPortId.equals(port.getId()))
                        .collect(Collectors.toList());
            case IMPORT:
                // Pour import, le port de chargement peut être n'importe lequel sauf celui de l'utilisateur
                return allPorts.stream()
                        .filter(port -> !userPortId.equals(port.getId()))
                        .collect(Collectors.toList());
            default:
                return List.of();
        }
    }

    /**
     * Retourne les ports valides pour le déchargement selon le type de visite
     */
    public List<PortDto> getValidPortsForDechargement(TypeVisite typeVisite) {
        UserProfileDto user = userService.getCurrentUserProfile();
        List<PortDto> allPorts = portServiceClient.getAllPorts();

        if (user.isAdministrator()) {
            return allPorts; // Administrateur peut choisir n'importe quel port
        }

        if (!user.hasAssignedTerminal()) {
            return List.of(); // Pas de port assigné
        }

        Long userPortId = user.getAssignedPortId();

        switch (typeVisite) {
            case IMPORT:
                // Pour import, le port de déchargement doit être celui de l'utilisateur
                return allPorts.stream()
                        .filter(port -> userPortId.equals(port.getId()))
                        .collect(Collectors.toList());
            case EXPORT:
                // Pour export, le port de déchargement peut être n'importe lequel sauf celui de l'utilisateur
                return allPorts.stream()
                        .filter(port -> !userPortId.equals(port.getId()))
                        .collect(Collectors.toList());
            default:
                return List.of();
        }
    }

    /**
     * Valide qu'un port est accessible pour l'opération demandée
     */
    public boolean isPortAccessibleForOperation(Long portId, String operation) {
        UserProfileDto user = userService.getCurrentUserProfile();

        if (user.isAdministrator()) {
            return true; // Administrateur a accès à tous les ports
        }

        if (!user.hasAssignedTerminal()) {
            return false; // Pas de port assigné
        }

        // L'utilisateur a toujours accès à son propre port
        return user.getAssignedPortId().equals(portId);
    }

    /**
     * Retourne des suggestions de configuration pour un type de visite
     */
    public ConfigurationSuggestion getConfigurationSuggestion(TypeVisite typeVisite) {
        UserProfileDto user = userService.getCurrentUserProfile();

        ConfigurationSuggestion suggestion = new ConfigurationSuggestion();
        suggestion.setTypeVisite(typeVisite);

        if (user.hasAssignedTerminal()) {
            suggestion.setUserPortId(user.getAssignedPortId());
            suggestion.setUserPortName(user.getPortName());
            suggestion.setConstraints(typeVisite.getPortConstraintDescription(
                    user.getAssignedPortId(), user.getPortName()));

            // Terminaux recommandés (ceux du port de l'utilisateur)
            List<TerminalDto> recommendedTerminals = terminalServiceClient
                    .getTerminalsByPortId(user.getAssignedPortId());
            suggestion.setRecommendedTerminals(recommendedTerminals);

            // Ports recommandés selon le type
            suggestion.setValidPortsForChargement(getValidPortsForChargement(typeVisite));
            suggestion.setValidPortsForDechargement(getValidPortsForDechargement(typeVisite));

            // Informations supplémentaires
            suggestion.setTotalAccessibleTerminals(recommendedTerminals.size());
            suggestion.setTotalValidPortsChargement(suggestion.getValidPortsForChargement().size());
            suggestion.setTotalValidPortsDechargement(suggestion.getValidPortsForDechargement().size());

            // Messages d'aide contextuels
            suggestion.setHelpMessage(generateHelpMessage(typeVisite, user));
        } else {
            suggestion.setConstraints("Aucun port assigné - contactez votre administrateur");
            suggestion.setHelpMessage("Vous devez avoir un terminal assigné pour créer des visites maritimes");
        }

        return suggestion;
    }

    /**
     * Génère un message d'aide contextuel
     */
    private String generateHelpMessage(TypeVisite typeVisite, UserProfileDto user) {
        StringBuilder help = new StringBuilder();

        switch (typeVisite) {
            case IMPORT:
                help.append("Visite d'IMPORT : Le navire arrive dans votre port (")
                        .append(user.getPortName())
                        .append("). Vous devez :\n")
                        .append("• Sélectionner un port de chargement différent du vôtre\n")
                        .append("• Le port de déchargement sera automatiquement votre port\n")
                        .append("• Choisir un terminal de votre port pour l'accostage");
                break;

            case EXPORT:
                help.append("Visite d'EXPORT : Le navire part de votre port (")
                        .append(user.getPortName())
                        .append("). Vous devez :\n")
                        .append("• Le port de chargement sera automatiquement votre port\n")
                        .append("• Sélectionner un port de déchargement différent du vôtre\n")
                        .append("• Choisir un terminal de votre port pour le chargement");
                break;
        }

        return help.toString();
    }

    /**
     * Valide une configuration complète avant soumission
     */
    public ValidationResult validateCompleteConfiguration(
            TypeVisite typeVisite,
            Long terminalId,
            Long portChargementId,
            Long portDechargementId) {

        ValidationResult result = new ValidationResult();
        result.setValid(true);

        UserProfileDto user = userService.getCurrentUserProfile();

        // Validation du terminal
        if (!user.isAdministrator()) {
            List<TerminalDto> accessibleTerminals = terminalServiceClient.getTerminalsByPortId(user.getAssignedPortId());
            boolean terminalAccessible = accessibleTerminals.stream()
                    .anyMatch(t -> t.getId().equals(terminalId));

            if (!terminalAccessible) {
                result.setValid(false);
                result.addError("Terminal non accessible pour votre utilisateur");
            }
        }

        // Validation des ports
        if (!typeVisite.isValidPortConfiguration(user.getAssignedPortId(), portChargementId, portDechargementId)) {
            result.setValid(false);
            result.addError(typeVisite.getPortConstraintDescription(user.getAssignedPortId(), user.getPortName()));
        }

        // Vérifier que les ports existent
        if (!portServiceClient.validatePortExists(portChargementId)) {
            result.setValid(false);
            result.addError("Port de chargement introuvable");
        }

        if (!portServiceClient.validatePortExists(portDechargementId)) {
            result.setValid(false);
            result.addError("Port de déchargement introuvable");
        }

        if (result.isValid()) {
            result.setMessage("Configuration valide pour " + typeVisite.getDescription());
        }

        return result;
    }

    // ===== CLASSES INTERNES =====

    /**
     * Classe pour les suggestions de configuration
     */
    public static class ConfigurationSuggestion {
        private TypeVisite typeVisite;
        private Long userPortId;
        private String userPortName;
        private String constraints;
        private String helpMessage;
        private List<TerminalDto> recommendedTerminals;
        private List<PortDto> validPortsForChargement;
        private List<PortDto> validPortsForDechargement;
        private int totalAccessibleTerminals;
        private int totalValidPortsChargement;
        private int totalValidPortsDechargement;

        // Getters et setters
        public TypeVisite getTypeVisite() { return typeVisite; }
        public void setTypeVisite(TypeVisite typeVisite) { this.typeVisite = typeVisite; }

        public Long getUserPortId() { return userPortId; }
        public void setUserPortId(Long userPortId) { this.userPortId = userPortId; }

        public String getUserPortName() { return userPortName; }
        public void setUserPortName(String userPortName) { this.userPortName = userPortName; }

        public String getConstraints() { return constraints; }
        public void setConstraints(String constraints) { this.constraints = constraints; }

        public String getHelpMessage() { return helpMessage; }
        public void setHelpMessage(String helpMessage) { this.helpMessage = helpMessage; }

        public List<TerminalDto> getRecommendedTerminals() { return recommendedTerminals; }
        public void setRecommendedTerminals(List<TerminalDto> recommendedTerminals) {
            this.recommendedTerminals = recommendedTerminals;
        }

        public List<PortDto> getValidPortsForChargement() { return validPortsForChargement; }
        public void setValidPortsForChargement(List<PortDto> validPortsForChargement) {
            this.validPortsForChargement = validPortsForChargement;
        }

        public List<PortDto> getValidPortsForDechargement() { return validPortsForDechargement; }
        public void setValidPortsForDechargement(List<PortDto> validPortsForDechargement) {
            this.validPortsForDechargement = validPortsForDechargement;
        }

        public int getTotalAccessibleTerminals() { return totalAccessibleTerminals; }
        public void setTotalAccessibleTerminals(int totalAccessibleTerminals) {
            this.totalAccessibleTerminals = totalAccessibleTerminals;
        }

        public int getTotalValidPortsChargement() { return totalValidPortsChargement; }
        public void setTotalValidPortsChargement(int totalValidPortsChargement) {
            this.totalValidPortsChargement = totalValidPortsChargement;
        }

        public int getTotalValidPortsDechargement() { return totalValidPortsDechargement; }
        public void setTotalValidPortsDechargement(int totalValidPortsDechargement) {
            this.totalValidPortsDechargement = totalValidPortsDechargement;
        }
    }

    /**
     * Classe pour les résultats de validation
     */
    public static class ValidationResult {
        private boolean valid;
        private String message;
        private List<String> errors = new java.util.ArrayList<>();

        public boolean isValid() { return valid; }
        public void setValid(boolean valid) { this.valid = valid; }

        public String getMessage() { return message; }
        public void setMessage(String message) { this.message = message; }

        public List<String> getErrors() { return errors; }
        public void setErrors(List<String> errors) { this.errors = errors; }

        public void addError(String error) { this.errors.add(error); }

        public String getErrorsAsString() {
            return String.join("; ", errors);
        }
    }
}