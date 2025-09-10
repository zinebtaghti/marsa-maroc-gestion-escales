package com.marsamaroc.escaleservice.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AgentMaritimeStatisticsDto {
    private long totalAgents;
    private long agentsActifs;
    private long agentsInactifs;
}