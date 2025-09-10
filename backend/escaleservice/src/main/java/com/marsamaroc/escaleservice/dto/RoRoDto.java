package com.marsamaroc.escaleservice.dto;

import com.marsamaroc.escaleservice.entity.RoRo;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
public class RoRoDto {
    private Long id;
    private Long connaissementId;
    private String numeroVNM;
    private String marque;
    private String modele;
    private BigDecimal poids;

    // ✅ SEUL nombreUnite pour les RoRo
    private Integer nombreUnite;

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

    public RoRoDto(RoRo entity) {
        this.id = entity.getId();
        this.connaissementId = entity.getConnaissement().getId();
        this.numeroVNM = entity.getNumeroVNM();
        this.marque = entity.getMarque();
        this.modele = entity.getModele();
        this.poids = entity.getPoids();
        this.nombreUnite = entity.getNombreUnite(); // ✅ Seul champ de quantité
        this.portProvenanceId = entity.getPortProvenanceId();
        this.portDestinationId = entity.getPortDestinationId();
        this.agentMaritimeId = entity.getAgentMaritimeId();
        this.createdBy = entity.getCreatedBy();
        this.updatedBy = entity.getUpdatedBy();
        this.createdAt = entity.getCreatedAt();
        this.updatedAt = entity.getUpdatedAt();
    }

    // Méthodes utilitaires
    public String getVehiculeDescription() {
        return String.format("%s %s", marque, modele);
    }
}
