package com.example.auth_service.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class TerminalDto {
    private Long id;
    private String code;
    private String designation;
    private String description;
    private Long portId;
    private String cargoTypeCode;

    // Dimensions
    private Double longueur;
    private Double largeur;
    private Double profondeur;
    private Long capaciteMaximale;
    private String equipements;

    // Statut
    private String statut; // TerminalStatus as String

    // Relations
    private List<QuaiDto> quais;

    // Champs de traçabilité
    private String createdBy;
    private LocalDateTime dateCreation;
    private String updatedBy;
    private LocalDateTime dateModification;

    // Champs enrichis (depuis les services externes)
    private PortDto port;
    private String portCode;
    private String portDesignation;
    private String cargoTypeDesignation;

    // Champs calculés
    private Integer nombreQuais;
    private Integer nombreParcs;
    private Double volume;
    private Double efficiency;
    private Boolean operational;

    // Méthodes utilitaires
    public Double calculateVolume() {
        if (longueur != null && largeur != null && profondeur != null) {
            return longueur * largeur * profondeur;
        }
        return 0.0;
    }

    public Double calculateEfficiency() {
        Double vol = calculateVolume();
        if (vol > 0 && capaciteMaximale != null) {
            return capaciteMaximale / vol;
        }
        return 0.0;
    }

    public boolean isOperational() {
        return "ACTIF".equals(statut) || "OPERATIONAL".equals(statut);
    }
}