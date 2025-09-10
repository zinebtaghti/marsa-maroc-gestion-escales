package com.marsamaroc.escaleservice.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class VisiteMaritimeStatisticsDto {
    private long totalVisites;
    private long visitesPrevues;
    private long visitesValidees;
    private long visitesActivees;
    private long visitesCloturees;
    private long visitesAnnulees;

    // Statistiques sur les AD/DAP
    private long totalAD;
    private long totalDAP;
    private long visitesAvecADSeulement;
    private long visitesAvecADEtDAP;
}