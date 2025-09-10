package com.marsamaroc.escaleservice.dto;

import com.marsamaroc.escaleservice.enums.StatutVisiteMaritime;
import com.marsamaroc.escaleservice.enums.TypeVisite;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class VisiteMaritimeSearchCriteria {
    private String numeroVisite;
    private String numeroAd;
    private LocalDateTime etaDebut;
    private LocalDateTime etaFin;
    private LocalDateTime etdDebut;
    private LocalDateTime etdFin;
    private List<StatutVisiteMaritime> statuts;
    private TypeVisite typeVisite;
    private Long agentMaritimeId;
    private Long navireId;
    private Long terminalId;  // ✅ Champ ajouté
    private Long portId;      // ✅ Champ ajouté
}