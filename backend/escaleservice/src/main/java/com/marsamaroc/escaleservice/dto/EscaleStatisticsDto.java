package com.marsamaroc.escaleservice.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class EscaleStatisticsDto {
    private long totalEscales;
    private long escalesPrevues;
    private long escalesValidees;
    private long escalesActives;
    private long escalesCloturees;
    private long escalesAnnulees;
}