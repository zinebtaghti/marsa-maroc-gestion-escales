package com.marsamaroc.escaleservice.dto;

import com.marsamaroc.escaleservice.entity.Divers;
import com.marsamaroc.escaleservice.enums.NatureMarchandise;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
public class DiversDto {
    private Long id;
    private Long connaissementId;
    private String codeMarchandise;
    private BigDecimal poids;
    private NatureMarchandise natureMarchandise;

    // ✅ SEUL volume pour les marchandises diverses
    private BigDecimal volume;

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

    public DiversDto(Divers entity) {
        this.id = entity.getId();
        this.connaissementId = entity.getConnaissement().getId();
        this.codeMarchandise = entity.getCodeMarchandise();
        this.poids = entity.getPoids();
        this.volume = entity.getVolume(); // ✅ Seul champ de quantité
        this.natureMarchandise = entity.getNatureMarchandise();
        this.portProvenanceId = entity.getPortProvenanceId();
        this.portDestinationId = entity.getPortDestinationId();
        this.agentMaritimeId = entity.getAgentMaritimeId();
        this.createdBy = entity.getCreatedBy();
        this.updatedBy = entity.getUpdatedBy();
        this.createdAt = entity.getCreatedAt();
        this.updatedAt = entity.getUpdatedAt();
    }

    // Méthodes utilitaires
    public String getNatureMarchandiseDescription() {
        return natureMarchandise != null ? natureMarchandise.getDescription() : null;
    }

    public boolean isDangerous() {
        return NatureMarchandise.DANGEREUX.equals(natureMarchandise);
    }

    public boolean isSpecial() {
        return NatureMarchandise.SPECIAL.equals(natureMarchandise);
    }
}