package com.marsamaroc.terminalservice.dto;

import com.marsamaroc.terminalservice.enums.TerminalStatus;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class TerminalDto {
    private Long id;
    private String code;
    private String designation;
    private String description;
    private Long portId;
    private PortDto port;

    // 🔥 CHANGEMENT: String au lieu d'enum
    private String cargoTypeCode;
    private CargoTypeDto cargoType;

    // Champs enrichis
    private String portCode;
    private String portDesignation;
    private String cargoTypeDesignation;

    // Dimensions et capacité
    private Double longueur;
    private Double largeur;
    private Double profondeur;
    private Long capaciteMaximale;
    private String equipements;
    private TerminalStatus statut;

    // Traçabilité
    private String createdBy;
    private LocalDateTime dateCreation;
    private String updatedBy;
    private LocalDateTime dateModification;

    // Compatibilité frontend
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    // 🔥 Constructeur depuis entité - VERSION CORRIGÉE
    public TerminalDto(com.marsamaroc.terminalservice.entity.Terminal terminal) {
        this.id = terminal.getId();
        this.code = terminal.getCode();
        this.designation = terminal.getDesignation();
        this.description = terminal.getDescription();
        this.portId = terminal.getPortId();
        this.cargoTypeCode = terminal.getCargoTypeCode();
        this.longueur = terminal.getLongueur();
        this.largeur = terminal.getLargeur();
        this.profondeur = terminal.getProfondeur();
        this.capaciteMaximale = terminal.getCapaciteMaximale();
        this.equipements = terminal.getEquipements();
        this.statut = terminal.getStatut();
        this.createdBy = terminal.getCreatedBy();
        this.dateCreation = terminal.getDateCreation();
        this.updatedBy = terminal.getUpdatedBy();
        this.dateModification = terminal.getDateModification();

        this.createdAt = terminal.getDateCreation();
        this.updatedAt = terminal.getDateModification();

        // 🔥 IMPORTANT: Les champs enrichis doivent être remplis après
        // par le service, pas dans le constructeur
    }

    // 🔥 NOUVELLE MÉTHODE: Builder pattern pour enrichissement
    public static TerminalDto fromEntity(com.marsamaroc.terminalservice.entity.Terminal terminal) {
        return new TerminalDto(terminal);
    }

    // 🔥 MÉTHODES D'ENRICHISSEMENT
    public TerminalDto withPort(PortDto port) {
        this.port = port;
        if (port != null) {
            this.portCode = port.getCode();
            this.portDesignation = port.getName();
        }
        return this;
    }

    public TerminalDto withCargoType(CargoTypeDto cargoType) {
        this.cargoType = cargoType;
        if (cargoType != null) {
            this.cargoTypeDesignation = cargoType.getDesignation();
        }
        return this;
    }

    // 🔥 MÉTHODE pour enrichissement manuel
    public TerminalDto enrichWith(String portCode, String portDesignation, String cargoTypeDesignation) {
        this.portCode = portCode;
        this.portDesignation = portDesignation;
        this.cargoTypeDesignation = cargoTypeDesignation;
        return this;
    }
}