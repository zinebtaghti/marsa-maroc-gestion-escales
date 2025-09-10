package com.example.auth_service.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class QuaiDto {
    private Long id;
    private String code;
    private String designation;
    private String description;
    private Long terminalId;
    private Double longueur;
    private Double largeur;
    private Double profondeur;
    private String equipements;
    private String statut;

    // Relations
    private List<ParcDto> parcs;
    private TerminalDto terminal;

    // Champs calculés
    private Integer nombreParcs;

    // Traçabilité
    private String createdBy;
    private LocalDateTime dateCreation;
    private String updatedBy;
    private LocalDateTime dateModification;

    public Integer getNombreParcs() {
        return parcs != null ? parcs.size() : (nombreParcs != null ? nombreParcs : 0);
    }
}