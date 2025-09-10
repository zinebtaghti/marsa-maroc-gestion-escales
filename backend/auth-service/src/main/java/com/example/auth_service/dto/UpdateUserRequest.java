package com.example.auth_service.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public class UpdateUserRequest {

    @Email(message = "Invalid email format")
    private String email;

    @Size(min = 2, max = 50, message = "First name must be between 2 and 50 characters")
    private String firstName;

    @Size(min = 2, max = 50, message = "Last name must be between 2 and 50 characters")
    private String lastName;

    @Size(max = 20, message = "Phone number must not exceed 20 characters")
    private String phoneNumber;

    private UserProfileDto.Role role; // Utiliser l'enum existant

    private Long assignedTerminalId;

    // Constructeurs
    public UpdateUserRequest() {}

    public UpdateUserRequest(String email, String firstName, String lastName,
                             String phoneNumber, UserProfileDto.Role role, Long assignedTerminalId) {
        this.email = email;
        this.firstName = firstName;
        this.lastName = lastName;
        this.phoneNumber = phoneNumber;
        this.role = role;
        this.assignedTerminalId = assignedTerminalId;
    }

    // Getters et Setters
    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getFirstName() {
        return firstName;
    }

    public void setFirstName(String firstName) {
        this.firstName = firstName;
    }

    public String getLastName() {
        return lastName;
    }

    public void setLastName(String lastName) {
        this.lastName = lastName;
    }

    public String getPhoneNumber() {
        return phoneNumber;
    }

    public void setPhoneNumber(String phoneNumber) {
        this.phoneNumber = phoneNumber;
    }

    public UserProfileDto.Role getRole() {
        return role;
    }

    public void setRole(UserProfileDto.Role role) {
        this.role = role;
    }

    // Setter alternatif pour accepter String (utile pour les API calls)
    public void setRole(String roleString) {
        if (roleString != null && !roleString.trim().isEmpty()) {
            try {
                this.role = UserProfileDto.Role.valueOf(roleString.toUpperCase());
            } catch (IllegalArgumentException e) {
                // Log l'erreur mais ne pas faire planter
                System.err.println("Invalid role: " + roleString + ", defaulting to OPERATOR");
                this.role = UserProfileDto.Role.OPERATOR;
            }
        }
    }

    public Long getAssignedTerminalId() {
        return assignedTerminalId;
    }

    public void setAssignedTerminalId(Long assignedTerminalId) {
        this.assignedTerminalId = assignedTerminalId;
    }

    // Méthodes utilitaires
    public boolean hasEmailUpdate() {
        return email != null && !email.trim().isEmpty();
    }

    public boolean hasNameUpdate() {
        return (firstName != null && !firstName.trim().isEmpty()) ||
                (lastName != null && !lastName.trim().isEmpty());
    }

    public boolean hasPhoneUpdate() {
        return phoneNumber != null && !phoneNumber.trim().isEmpty();
    }

    public boolean hasRoleUpdate() {
        return role != null;
    }

    public boolean hasTerminalUpdate() {
        return assignedTerminalId != null;
    }

    public boolean hasAnyUpdate() {
        return hasEmailUpdate() || hasNameUpdate() || hasPhoneUpdate() ||
                hasRoleUpdate() || hasTerminalUpdate();
    }

    @Override
    public String toString() {
        return "UpdateUserRequest{" +
                "email='" + email + '\'' +
                ", firstName='" + firstName + '\'' +
                ", lastName='" + lastName + '\'' +
                ", phoneNumber='" + phoneNumber + '\'' +
                ", role=" + role +
                ", assignedTerminalId=" + assignedTerminalId +
                '}';
    }
}