package com.marsamaroc.escaleservice.dto;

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
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    // Champs terminal
    private Long assignedTerminalId;
    private Long assignedPortId;
    private String assignedTerminalCode;
    private String assignedTerminalName;
    private String terminalCode;
    private String terminalDesignation;
    private String portCode;
    private String portName;
    private Long portId;
    private LocalDateTime terminalAssignedAt;
    private String assignedBy;

    private List<TerminalDto> accessibleTerminals;

    public enum Role {
        OPERATOR, ADMINISTRATOR
    }

    // Méthodes utilitaires
    public boolean hasAssignedTerminal() {
        return assignedTerminalId != null;
    }

    public boolean isAdministrator() {
        return Role.ADMINISTRATOR.equals(role);
    }

    public boolean isOperator() {
        return Role.OPERATOR.equals(role);
    }

    public String getFullName() {
        if (firstName == null && lastName == null) return username;
        if (firstName == null) return lastName;
        if (lastName == null) return firstName;
        return firstName + " " + lastName;
    }
}
