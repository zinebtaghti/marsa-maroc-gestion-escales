package com.marsamaroc.escaleservice.dto;

import com.marsamaroc.escaleservice.entity.Connaissement;
import com.marsamaroc.escaleservice.enums.TypeContenant;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
public class ConnaissementDto {
    private Long id;
    private String numeroConnaissement;
    private Long visiteMaritimeId;
    private Long navireId;
    private Long agentMaritimeId;
    private String sensTrafic;
    private Long portProvenanceId;
    private Long portDestinationId;
    private TypeContenant typeContenant;

    // ✅ Tous les champs restent pour affichage mais un seul sera rempli
    private Integer quantiteUnite; // Affiché seulement si RORO
    private BigDecimal tonnage;    // Affiché seulement si CONTENEUR
    private BigDecimal volume;     // Affiché seulement si DIVERS

    private String createdBy;
    private String updatedBy;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    // Objets enrichis
    private NavireDto navire;
    private AgentMaritimeDto agentMaritime;
    private PortDto portProvenance;
    private PortDto portDestination;
    private List<ConteneurDto> conteneurs;
    private List<RoRoDto> roRos;
    private List<DiversDto> divers;

    public ConnaissementDto(Connaissement entity) {
        this.id = entity.getId();
        this.numeroConnaissement = entity.getNumeroConnaissement();
        this.visiteMaritimeId = entity.getVisiteMaritimeId();
        this.navireId = entity.getNavireId();
        this.agentMaritimeId = entity.getAgentMaritimeId();
        this.sensTrafic = entity.getSensTrafic();
        this.portProvenanceId = entity.getPortProvenanceId();
        this.portDestinationId = entity.getPortDestinationId();
        this.typeContenant = entity.getTypeContenant();
        this.quantiteUnite = entity.getQuantiteUnite();
        this.tonnage = entity.getTonnage();
        this.volume = entity.getVolume();
        this.createdBy = entity.getCreatedBy();
        this.updatedBy = entity.getUpdatedBy();
        this.createdAt = entity.getCreatedAt();
        this.updatedAt = entity.getUpdatedAt();
    }

    // ✅ Méthodes utilitaires pour l'affichage conditionnel
    public Object getValeurSelonType() {
        return switch (typeContenant) {
            case RORO -> quantiteUnite;
            case CONTENEUR -> tonnage;
            case DIVERS -> volume;
        };
    }

    public String getLibelleValeurSelonType() {
        return switch (typeContenant) {
            case RORO -> "Nombre d'unités";
            case CONTENEUR -> "Tonnage (T)";
            case DIVERS -> "Volume (m³)";
        };
    }

    public boolean shouldDisplayQuantiteUnite() {
        return TypeContenant.RORO.equals(typeContenant);
    }

    public boolean shouldDisplayTonnage() {
        return TypeContenant.CONTENEUR.equals(typeContenant);
    }

    public boolean shouldDisplayVolume() {
        return TypeContenant.DIVERS.equals(typeContenant);
    }

    // Autres méthodes utilitaires
    public boolean isImport() {
        return "IMPORT".equalsIgnoreCase(sensTrafic);
    }

    public boolean isExport() {
        return "EXPORT".equalsIgnoreCase(sensTrafic);
    }

    public String getTypeContenantDescription() {
        return typeContenant != null ? typeContenant.getDescription() : null;
    }

    public String getPortsSummary() {
        String provenance = portProvenance != null ? portProvenance.getDesignation() : "N/A";
        String destination = portDestination != null ? portDestination.getDesignation() : "N/A";
        return String.format("%s → %s", provenance, destination);
    }

    public int getTotalConteneurs() {
        return conteneurs != null ? conteneurs.size() : 0;
    }

    public int getTotalRoRos() {
        return roRos != null ? roRos.size() : 0;
    }

    public int getTotalDivers() {
        return divers != null ? divers.size() : 0;
    }
}