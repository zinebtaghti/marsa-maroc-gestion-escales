package com.marsamaroc.escaleservice.dto;

import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
public class DeclarationMarchandiseDto {
    // Informations de la visite maritime
    private Long visiteMaritimeId;
    private String numeroVisite;
    private NavireDto navire;
    private AgentMaritimeDto agentMaritime;
    private String sensTrafic;
    private PortDto portProvenance;
    private PortDto portDestination;

    // Connaissements groupés par type
    private List<ConnaissementDto> connaissements;
    private List<ConnaissementDto> connaissementsConteneur;
    private List<ConnaissementDto> connaissementsRoRo;
    private List<ConnaissementDto> connaissementsDivers;

    // Statistiques
    private int totalConnaissements;
    private int totalConteneurs;
    private int totalRoRos;
    private int totalDivers;

    // Méthodes utilitaires
    public boolean hasConnaissements() {
        return totalConnaissements > 0;
    }

    public boolean hasConteneurs() {
        return totalConteneurs > 0;
    }

    public boolean hasRoRos() {
        return totalRoRos > 0;
    }

    public boolean hasDivers() {
        return totalDivers > 0;
    }
}
