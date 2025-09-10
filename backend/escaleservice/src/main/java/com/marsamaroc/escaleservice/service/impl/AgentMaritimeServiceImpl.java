package com.marsamaroc.escaleservice.service.impl;

import com.marsamaroc.escaleservice.dto.*;
import com.marsamaroc.escaleservice.entity.AgentMaritime;
import com.marsamaroc.escaleservice.exception.BusinessRuleException;
import com.marsamaroc.escaleservice.exception.ResourceNotFoundException;
import com.marsamaroc.escaleservice.repository.AgentMaritimeRepository;
import com.marsamaroc.escaleservice.service.AgentMaritimeService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AgentMaritimeServiceImpl implements AgentMaritimeService {

    private final AgentMaritimeRepository agentMaritimeRepository;

    @Override
    @Transactional(readOnly = true)
    public List<AgentMaritimeDto> getAllAgentsMaritimes() {
        log.debug("Récupération de tous les agents maritimes");
        return agentMaritimeRepository.findAll()
                .stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<AgentMaritimeDto> getAgentsMaritimesActifs() {
        log.debug("Récupération des agents maritimes actifs");
        return agentMaritimeRepository.findByActifTrue()
                .stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public AgentMaritimeDto getAgentMaritimeById(Long id) {
        log.debug("Récupération de l'agent maritime avec ID: {}", id);
        AgentMaritime agentMaritime = agentMaritimeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Agent maritime non trouvé avec ID: " + id));
        return mapToDto(agentMaritime);
    }

    @Override
    @Transactional(readOnly = true)
    public AgentMaritimeDto getAgentMaritimeByCode(String code) {
        log.debug("Récupération de l'agent maritime avec code: {}", code);
        AgentMaritime agentMaritime = agentMaritimeRepository.findByCode(code)
                .orElseThrow(() -> new ResourceNotFoundException("Agent maritime non trouvé avec code: " + code));
        return mapToDto(agentMaritime);
    }

    @Override
    @Transactional(readOnly = true)
    public List<AgentMaritimeDto> searchAgentsMaritimes(String query) {
        log.debug("Recherche d'agents maritimes avec query: {}", query);
        return agentMaritimeRepository.searchByQuery(query)
                .stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public AgentMaritimeDto createAgentMaritime(CreateAgentMaritimeRequest request, String createdBy) {
        log.debug("Création d'un agent maritime: {}", request);

        // Vérifier l'unicité du code
        if (agentMaritimeRepository.existsByCode(request.getCode())) {
            throw new BusinessRuleException("Un agent maritime avec le code " + request.getCode() + " existe déjà");
        }

        AgentMaritime agentMaritime = new AgentMaritime();
        agentMaritime.setCode(request.getCode());
        agentMaritime.setNom(request.getNom());
        agentMaritime.setTelephone(request.getTelephone());
        agentMaritime.setEmail(request.getEmail());
        agentMaritime.setAdresse(request.getAdresse());
        agentMaritime.setVille(request.getVille());
        agentMaritime.setCodePostal(request.getCodePostal());
        agentMaritime.setPays(request.getPays());
        agentMaritime.setActif(true);
        agentMaritime.setCreatedBy(createdBy);

        AgentMaritime savedAgent = agentMaritimeRepository.save(agentMaritime);
        log.info("Agent maritime créé avec succès: {} ({})", savedAgent.getId(), savedAgent.getCode());

        return mapToDto(savedAgent);
    }

    @Override
    @Transactional
    public AgentMaritimeDto updateAgentMaritime(Long id, UpdateAgentMaritimeRequest request, String updatedBy) {
        log.debug("Mise à jour de l'agent maritime avec ID: {}", id);

        AgentMaritime agentMaritime = agentMaritimeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Agent maritime non trouvé avec ID: " + id));

        // Vérifier l'unicité du code si modifié
        if (!request.getCode().equals(agentMaritime.getCode()) &&
                agentMaritimeRepository.existsByCode(request.getCode())) {
            throw new BusinessRuleException("Un agent maritime avec le code " + request.getCode() + " existe déjà");
        }

        agentMaritime.setCode(request.getCode());
        agentMaritime.setNom(request.getNom());
        agentMaritime.setTelephone(request.getTelephone());
        agentMaritime.setEmail(request.getEmail());
        agentMaritime.setAdresse(request.getAdresse());
        agentMaritime.setVille(request.getVille());
        agentMaritime.setCodePostal(request.getCodePostal());
        agentMaritime.setPays(request.getPays());

        if (request.getActif() != null) {
            agentMaritime.setActif(request.getActif());
        }

        agentMaritime.setUpdatedBy(updatedBy);

        AgentMaritime updatedAgent = agentMaritimeRepository.save(agentMaritime);
        log.info("Agent maritime mis à jour avec succès: {}", updatedAgent.getId());

        return mapToDto(updatedAgent);
    }

    @Override
    @Transactional
    public void deleteAgentMaritime(Long id) {
        log.debug("Suppression de l'agent maritime avec ID: {}", id);

        AgentMaritime agentMaritime = agentMaritimeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Agent maritime non trouvé avec ID: " + id));

        // Vérifier qu'aucune visite maritime n'utilise cet agent
        // Cette vérification sera ajoutée selon vos besoins métier

        agentMaritimeRepository.deleteById(id);
        log.info("Agent maritime supprimé avec succès: {}", id);
    }

    @Override
    @Transactional
    public AgentMaritimeDto activateAgentMaritime(Long id, String updatedBy) {
        log.debug("Activation de l'agent maritime avec ID: {}", id);

        AgentMaritime agentMaritime = agentMaritimeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Agent maritime non trouvé avec ID: " + id));

        agentMaritime.setActif(true);
        agentMaritime.setUpdatedBy(updatedBy);

        AgentMaritime updatedAgent = agentMaritimeRepository.save(agentMaritime);
        log.info("Agent maritime activé: {}", id);

        return mapToDto(updatedAgent);
    }

    @Override
    @Transactional
    public AgentMaritimeDto deactivateAgentMaritime(Long id, String updatedBy) {
        log.debug("Désactivation de l'agent maritime avec ID: {}", id);

        AgentMaritime agentMaritime = agentMaritimeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Agent maritime non trouvé avec ID: " + id));

        agentMaritime.setActif(false);
        agentMaritime.setUpdatedBy(updatedBy);

        AgentMaritime updatedAgent = agentMaritimeRepository.save(agentMaritime);
        log.info("Agent maritime désactivé: {}", id);

        return mapToDto(updatedAgent);
    }

    @Override
    @Transactional(readOnly = true)
    public AgentMaritimeStatisticsDto getStatistics() {
        log.debug("Génération des statistiques des agents maritimes");

        AgentMaritimeStatisticsDto stats = new AgentMaritimeStatisticsDto();
        stats.setTotalAgents(agentMaritimeRepository.count());
        stats.setAgentsActifs(agentMaritimeRepository.countByActif(true));
        stats.setAgentsInactifs(agentMaritimeRepository.countByActif(false));

        return stats;
    }

    private AgentMaritimeDto mapToDto(AgentMaritime agentMaritime) {
        return new AgentMaritimeDto(agentMaritime);
    }

}