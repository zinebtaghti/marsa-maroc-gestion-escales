package com.example.auth_service.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class UserProfileDto {
    private String id;
    private String username;
    private String email;
    private String firstName;
    private String lastName;
    private String phoneNumber;
    private Role role;
    private Boolean enabled;
    private String profilePicture;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    // Champs pour la photo de profil
    private String profilePictureUrl;
    private String profilePictureFilename;

    // 🔥 CHAMPS TERMINAL COMPLETS
    private Long assignedTerminalId;      // ID du terminal assigné
    private Long assignedPortId;          // ID du port (pour optimisation)
    private String assignedTerminalCode;  // Code du terminal (enrichissement)
    private String assignedTerminalName;  // Nom du terminal (enrichissement)
    private String terminalCode;          // Alias pour assignedTerminalCode
    private String terminalDesignation;   // Alias pour assignedTerminalName
    private String portCode;              // Code du port (enrichissement)
    private String portName;              // Nom du port (enrichissement)
    private Long portId;                  // Alias pour assignedPortId

    // Métadonnées d'assignation
    private LocalDateTime terminalAssignedAt;    // Date d'assignation
    private String assignedBy;                   // Qui a fait l'assignation

    // 🔥 CHANGEMENT : Utiliser TerminalDto externe au lieu de classe interne
    private List<TerminalDto> accessibleTerminals;

    public enum Role {
        OPERATOR, ADMINISTRATOR
    }

    // Getters et setters pour les champs existants
    public String getProfilePictureUrl() {
        return profilePictureUrl;
    }

    public void setProfilePictureUrl(String profilePictureUrl) {
        this.profilePictureUrl = profilePictureUrl;
    }

    public String getProfilePictureFilename() {
        return profilePictureFilename;
    }

    public void setProfilePictureFilename(String profilePictureFilename) {
        this.profilePictureFilename = profilePictureFilename;
    }

    // 🔥 GETTERS/SETTERS TERMINAL
    public Long getAssignedTerminalId() {
        return assignedTerminalId;
    }

    public void setAssignedTerminalId(Long assignedTerminalId) {
        this.assignedTerminalId = assignedTerminalId;
    }

    public Long getAssignedPortId() {
        return assignedPortId;
    }

    public void setAssignedPortId(Long assignedPortId) {
        this.assignedPortId = assignedPortId;
    }

    public String getAssignedTerminalCode() {
        return assignedTerminalCode;
    }

    public void setAssignedTerminalCode(String assignedTerminalCode) {
        this.assignedTerminalCode = assignedTerminalCode;
        this.terminalCode = assignedTerminalCode; // Synchroniser l'alias
    }

    public String getAssignedTerminalName() {
        return assignedTerminalName;
    }

    public void setAssignedTerminalName(String assignedTerminalName) {
        this.assignedTerminalName = assignedTerminalName;
        this.terminalDesignation = assignedTerminalName; // Synchroniser l'alias
    }

    public String getTerminalCode() {
        return terminalCode != null ? terminalCode : assignedTerminalCode;
    }

    public void setTerminalCode(String terminalCode) {
        this.terminalCode = terminalCode;
        this.assignedTerminalCode = terminalCode; // Synchroniser
    }

    public String getTerminalDesignation() {
        return terminalDesignation != null ? terminalDesignation : assignedTerminalName;
    }

    public void setTerminalDesignation(String terminalDesignation) {
        this.terminalDesignation = terminalDesignation;
        this.assignedTerminalName = terminalDesignation; // Synchroniser
    }

    public String getPortCode() {
        return portCode;
    }

    public void setPortCode(String portCode) {
        this.portCode = portCode;
    }

    public String getPortName() {
        return portName;
    }

    public void setPortName(String portName) {
        this.portName = portName;
    }

    public Long getPortId() {
        return portId != null ? portId : assignedPortId;
    }

    public void setPortId(Long portId) {
        this.portId = portId;
        this.assignedPortId = portId; // Synchroniser
    }

    public LocalDateTime getTerminalAssignedAt() {
        return terminalAssignedAt;
    }

    public void setTerminalAssignedAt(LocalDateTime terminalAssignedAt) {
        this.terminalAssignedAt = terminalAssignedAt;
    }

    public String getAssignedBy() {
        return assignedBy;
    }

    public void setAssignedBy(String assignedBy) {
        this.assignedBy = assignedBy;
    }

    public List<TerminalDto> getAccessibleTerminals() {
        return accessibleTerminals;
    }

    public void setAccessibleTerminals(List<TerminalDto> accessibleTerminals) {
        this.accessibleTerminals = accessibleTerminals;
    }

    // 🔥 MÉTHODES UTILITAIRES

    /**
     * Vérifie si l'utilisateur a un terminal assigné
     */
    public boolean hasAssignedTerminal() {
        return assignedTerminalId != null;
    }

    /**
     * Vérifie si l'utilisateur est un administrateur
     */
    public boolean isAdministrator() {
        return Role.ADMINISTRATOR.equals(role);
    }

    /**
     * Vérifie si l'utilisateur est un opérateur
     */
    public boolean isOperator() {
        return Role.OPERATOR.equals(role);
    }

    /**
     * Retourne le nom complet de l'utilisateur
     */
    public String getFullName() {
        if (firstName == null && lastName == null) {
            return username;
        }
        if (firstName == null) {
            return lastName;
        }
        if (lastName == null) {
            return firstName;
        }
        return firstName + " " + lastName;
    }

    /**
     * Retourne une description du terminal assigné
     */
    public String getTerminalDescription() {
        if (!hasAssignedTerminal()) {
            return "Aucun terminal assigné";
        }

        StringBuilder desc = new StringBuilder();
        String code = getTerminalCode();
        String designation = getTerminalDesignation();

        if (code != null) {
            desc.append(code);
        }
        if (designation != null) {
            if (desc.length() > 0) desc.append(" - ");
            desc.append(designation);
        }
        if (portName != null) {
            if (desc.length() > 0) desc.append(" (");
            desc.append(portName);
            desc.append(")");
        }

        return desc.length() > 0 ? desc.toString() : "Terminal ID: " + assignedTerminalId;
    }
}