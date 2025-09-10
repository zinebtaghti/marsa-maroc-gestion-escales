package com.marsamaroc.escaleservice.dto;

import com.marsamaroc.escaleservice.entity.DAP;
import com.marsamaroc.escaleservice.enums.TypeVisite;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
public class DAPDto {
    private Long id;
    private String numeroDap;
    private Long navireId;
    private Long terminalId;
    private Long agentMaritimeId;
    private LocalDateTime dateEta;
    private LocalDateTime dateEtd;
    private TypeVisite typeVisite;
    private Long portChargementId;
    private Long portDechargementId;
    private String createdBy;
    private String updatedBy;
    private LocalDateTime createdAt;    // MODIFIÉ
    private LocalDateTime updatedAt;    // MODIFIÉ

    // Objets enrichis
    private NavireDto navire;
    private TerminalDto terminal;
    private AgentMaritimeDto agentMaritime;
    private PortDto portChargement;
    private PortDto portDechargement;

    public DAPDto(DAP entity) {
        this.id = entity.getId();
        this.numeroDap = entity.getNumeroDap();
        this.navireId = entity.getNavireId();
        this.terminalId = entity.getTerminalId();
        this.agentMaritimeId = entity.getAgentMaritimeId();
        this.dateEta = entity.getDateEta();
        this.dateEtd = entity.getDateEtd();
        this.typeVisite = entity.getTypeVisite();
        this.portChargementId = entity.getPortChargementId();
        this.portDechargementId = entity.getPortDechargementId();
        this.createdBy = entity.getCreatedBy();
        this.updatedBy = entity.getUpdatedBy();
        this.createdAt = entity.getCreatedAt();        // MODIFIÉ
        this.updatedAt = entity.getUpdatedAt();        // MODIFIÉ
    }

    // Méthodes utilitaires
    public boolean isImport() {
        return TypeVisite.IMPORT.equals(typeVisite);
    }

    public boolean isExport() {
        return TypeVisite.EXPORT.equals(typeVisite);
    }

    public String getTypeVisiteDescription() {
        return typeVisite != null ? typeVisite.getDescription() : null;
    }

    public String getPortChargementName() {
        return portChargement != null ? portChargement.getDesignation() : null;
    }

    public String getPortDechargementName() {
        return portDechargement != null ? portDechargement.getDesignation() : null;
    }

    /**
     * Calcule la durée prévue de la visite (si ETD est défini)
     */
    public Long getDureePreyueHeures() {
        if (dateEta != null && dateEtd != null) {
            return java.time.Duration.between(dateEta, dateEtd).toHours();
        }
        return null;
    }

    /**
     * Retourne un résumé des ports pour affichage
     */
    public String getPortsSummary() {
        String chargement = getPortChargementName();
        String dechargement = getPortDechargementName();

        if (chargement != null && dechargement != null) {
            return String.format("%s → %s", chargement, dechargement);
        } else if (chargement != null) {
            return "De " + chargement;
        } else if (dechargement != null) {
            return "Vers " + dechargement;
        }
        return "Ports non définis";
    }

    /**
     * Vérifie si le DAP a une durée valide
     */
    public boolean hasValidDuration() {
        return dateEta != null && dateEtd != null && dateEtd.isAfter(dateEta);
    }
}