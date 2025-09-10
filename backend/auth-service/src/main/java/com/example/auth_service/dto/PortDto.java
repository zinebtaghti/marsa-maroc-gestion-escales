package com.example.auth_service.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class PortDto {
    private Long id;
    private String code;           // 5 caractères (ex: MACAS)
    private String designation;    // Port de Casablanca
    private String createdBy;
    private LocalDateTime createdAt;
    private String updatedBy;
    private LocalDateTime updatedAt;

    // 🔥 CORRECTION : Méthodes utilitaires de l'entité
    public String getCountryCode() {
        return code != null && code.length() >= 2 ? code.substring(0, 2) : "";
    }

    public String getPortCode() {
        return code != null && code.length() >= 5 ? code.substring(2) : "";
    }

    // 🔥 CORRECTION : Méthode getName() qui manquait
    public String getName() {
        return designation; // getName() retourne la désignation
    }

    public void setName(String name) {
        this.designation = name; // Setter pour compatibilité
    }
}