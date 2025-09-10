package com.marsamaroc.escaleservice.dto;

import com.marsamaroc.escaleservice.entity.Conteneur;
import com.marsamaroc.escaleservice.enums.EtatChargement;
import com.marsamaroc.escaleservice.enums.QuodISO;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
public class ConteneurDto {
    private Long id;
    private Long connaissementId;
    private String numeroConteneur;
    private QuodISO quodISO;
    private Boolean horsGabarit;
    private String part;
    private String numeroScelle;
    private BigDecimal tare;
    private BigDecimal poidsBrut;
    private EtatChargement etatChargement;

    // ✅ SEUL le tonnage pour les conteneurs
    private BigDecimal tonnage;

    private Long portProvenanceId;
    private Long portDestinationId;
    private Long agentMaritimeId;
    private String createdBy;
    private String updatedBy;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    // Objets enrichis
    private PortDto portProvenance;
    private PortDto portDestination;
    private AgentMaritimeDto agentMaritime;

    public ConteneurDto(Conteneur entity) {
        this.id = entity.getId();
        this.connaissementId = entity.getConnaissement().getId();
        this.numeroConteneur = entity.getNumeroConteneur();
        this.quodISO = entity.getQuodISO();
        this.horsGabarit = entity.getHorsGabarit();
        this.part = entity.getPart();
        this.numeroScelle = entity.getNumeroScelle();
        this.tare = entity.getTare();
        this.poidsBrut = entity.getPoidsBrut();
        this.etatChargement = entity.getEtatChargement();
        this.tonnage = entity.getTonnage(); // ✅ Seul champ de quantité
        this.portProvenanceId = entity.getPortProvenanceId();
        this.portDestinationId = entity.getPortDestinationId();
        this.agentMaritimeId = entity.getAgentMaritimeId();
        this.createdBy = entity.getCreatedBy();
        this.updatedBy = entity.getUpdatedBy();
        this.createdAt = entity.getCreatedAt();
        this.updatedAt = entity.getUpdatedAt();
    }

    // Méthodes utilitaires
    public BigDecimal getPoidsNet() {
        if (poidsBrut != null && tare != null) {
            return poidsBrut.subtract(tare);
        }
        return null;
    }

    public String getQuodISODescription() {
        return quodISO != null ? quodISO.getDescription() : null;
    }

    public String getTypeConteneur() {
        return quodISO != null ? quodISO.getType() : null;
    }

    public String getLongueurConteneur() {
        return quodISO != null ? quodISO.getLongueur() : null;
    }

    public String getEtatChargementDescription() {
        return etatChargement != null ? etatChargement.getDescription() : null;
    }

    public boolean isValidNumeroConteneur() {
        if (numeroConteneur == null || numeroConteneur.length() != 11) {
            return false;
        }
        String lettres = numeroConteneur.substring(0, 4);
        if (!lettres.matches("[A-Z]{4}")) {
            return false;
        }
        String chiffres = numeroConteneur.substring(4);
        return chiffres.matches("\\d{7}");
    }
}