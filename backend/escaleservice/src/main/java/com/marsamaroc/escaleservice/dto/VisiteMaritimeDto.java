package com.marsamaroc.escaleservice.dto;

import com.marsamaroc.escaleservice.entity.VisiteMaritime;
import com.marsamaroc.escaleservice.enums.StatutVisiteMaritime;
import com.marsamaroc.escaleservice.enums.TypeVisite;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
public class VisiteMaritimeDto {
    private Long id;
    private String numeroVisite;
    private Long navireId;
    private Long terminalId;
    private Long agentMaritimeId;
    private LocalDateTime dateEta;
    private LocalDateTime dateEtd;
    private TypeVisite typeVisite;
    private StatutVisiteMaritime statut;
    private String observations;
    private String createdBy;
    private String updatedBy;
    private LocalDateTime createdAt;    // MODIFIÉ: changé de dateCreation à createdAt
    private LocalDateTime updatedAt;    // MODIFIÉ: changé de dateModification à updatedAt

    // Objets enrichis
    private NavireDto navire;
    private TerminalDto terminal;
    private AgentMaritimeDto agentMaritime;
    private ADDto ad;
    private DAPDto dap;

    public VisiteMaritimeDto(VisiteMaritime entity) {
        this.id = entity.getId();
        this.numeroVisite = entity.getNumeroVisite();
        this.navireId = entity.getNavireId();
        this.terminalId = entity.getTerminalId();
        this.agentMaritimeId = entity.getAgentMaritimeId();
        this.dateEta = entity.getDateEta();
        this.dateEtd = entity.getDateEtd();
        this.typeVisite = entity.getTypeVisite();
        this.statut = entity.getStatut();
        this.observations = entity.getObservations();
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

    public boolean hasAD() {
        return ad != null;
    }

    public boolean hasDAP() {
        return dap != null;
    }

    public boolean isComplete() {
        return hasAD() && hasDAP();
    }

    public String getTypeVisiteDescription() {
        return typeVisite != null ? typeVisite.getDescription() : null;
    }

    public boolean canBeModified() {
        return statut != StatutVisiteMaritime.CLOTUREE &&
                statut != StatutVisiteMaritime.ANNULEE;
    }

    public boolean canBeActivated() {
        return statut == StatutVisiteMaritime.VALIDEE && hasDAP();
    }

    public boolean canBeClosed() {
        return statut == StatutVisiteMaritime.ACTIVEE;
    }

    /**
     * Calcule la durée prévue de la visite en heures
     */
    public Long getDureePreyueHeures() {
        if (dateEta != null && dateEtd != null) {
            return java.time.Duration.between(dateEta, dateEtd).toHours();
        }
        return null;
    }
}