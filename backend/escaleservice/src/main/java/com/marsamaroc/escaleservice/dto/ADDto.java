package com.marsamaroc.escaleservice.dto;

import com.marsamaroc.escaleservice.entity.AD;
import com.marsamaroc.escaleservice.enums.TypeVisite;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
public class ADDto {
    private Long id;
    private String numeroAd;
    private Long navireId;
    private Long terminalId;
    private Long agentMaritimeId;
    private LocalDateTime dateEta;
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

    public ADDto(AD entity) {
        this.id = entity.getId();
        this.numeroAd = entity.getNumeroAd();
        this.navireId = entity.getNavireId();
        this.terminalId = entity.getTerminalId();
        this.agentMaritimeId = entity.getAgentMaritimeId();
        this.dateEta = entity.getDateEta();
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
}