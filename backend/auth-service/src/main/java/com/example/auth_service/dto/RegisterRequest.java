package com.example.auth_service.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class RegisterRequest {
    @NotBlank(message = "Username is required")
    private String username;

    @NotBlank(message = "Password is required")
    private String password;

    @Email(message = "Email should be valid")
    @NotBlank(message = "Email is required")
    private String email;

    @NotBlank(message = "First name is required")
    private String firstName;

    @NotBlank(message = "Last name is required")
    private String lastName;

    private String phoneNumber;

    @NotNull(message = "Role is required")
    private Role role;

    // 🔥 NOUVEAU CHAMP POUR L'ASSIGNATION TERMINAL
    private Long assignedTerminalId;  // Optionnel lors de la création

    public enum Role {
        OPERATOR, ADMINISTRATOR
    }

    // 🔥 GETTERS/SETTERS POUR LE NOUVEAU CHAMP
    public Long getAssignedTerminalId() {
        return assignedTerminalId;
    }

    public void setAssignedTerminalId(Long assignedTerminalId) {
        this.assignedTerminalId = assignedTerminalId;
    }

    // 🔥 MÉTHODES UTILITAIRES

    /**
     * Vérifie si un terminal est assigné lors de la création
     */
    public boolean hasTerminalAssignment() {
        return assignedTerminalId != null;
    }

    /**
     * Vérifie si l'utilisateur sera un administrateur
     */
    public boolean isAdministrator() {
        return Role.ADMINISTRATOR.equals(role);
    }

    /**
     * Vérifie si l'utilisateur sera un opérateur
     */
    public boolean isOperator() {
        return Role.OPERATOR.equals(role);
    }
}