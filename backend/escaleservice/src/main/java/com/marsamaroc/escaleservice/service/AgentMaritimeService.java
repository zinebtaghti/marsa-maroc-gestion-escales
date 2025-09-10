package com.marsamaroc.escaleservice.service;

import com.marsamaroc.escaleservice.dto.*;

import java.util.List;

public interface AgentMaritimeService {

    List<AgentMaritimeDto> getAllAgentsMaritimes();

    List<AgentMaritimeDto> getAgentsMaritimesActifs();

    AgentMaritimeDto getAgentMaritimeById(Long id);

    AgentMaritimeDto getAgentMaritimeByCode(String code);

    List<AgentMaritimeDto> searchAgentsMaritimes(String query);

    AgentMaritimeDto createAgentMaritime(CreateAgentMaritimeRequest request, String createdBy);

    AgentMaritimeDto updateAgentMaritime(Long id, UpdateAgentMaritimeRequest request, String updatedBy);

    void deleteAgentMaritime(Long id);

    AgentMaritimeDto activateAgentMaritime(Long id, String updatedBy);

    AgentMaritimeDto deactivateAgentMaritime(Long id, String updatedBy);

    AgentMaritimeStatisticsDto getStatistics();
}