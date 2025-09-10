package com.marsamaroc.escaleservice.controller;

import com.marsamaroc.escaleservice.dto.*;
import com.marsamaroc.escaleservice.service.AgentMaritimeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/agents-maritimes")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "*")
public class AgentMaritimeController {

    private final AgentMaritimeService agentMaritimeService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<AgentMaritimeDto>> getAllAgentsMaritimes() {
        log.debug("GET /api/agents-maritimes - Récupération de tous les agents maritimes");
        List<AgentMaritimeDto> agents = agentMaritimeService.getAllAgentsMaritimes();
        return ResponseEntity.ok(agents);
    }

    @GetMapping("/actifs")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<AgentMaritimeDto>> getAgentsMaritimesActifs() {
        log.debug("GET /api/agents-maritimes/actifs - Récupération des agents maritimes actifs");
        List<AgentMaritimeDto> agents = agentMaritimeService.getAgentsMaritimesActifs();
        return ResponseEntity.ok(agents);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<AgentMaritimeDto> getAgentMaritimeById(@PathVariable Long id) {
        log.debug("GET /api/agents-maritimes/{} - Récupération de l'agent maritime", id);
        AgentMaritimeDto agent = agentMaritimeService.getAgentMaritimeById(id);
        return ResponseEntity.ok(agent);
    }

    @GetMapping("/code/{code}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<AgentMaritimeDto> getAgentMaritimeByCode(@PathVariable String code) {
        log.debug("GET /api/agents-maritimes/code/{} - Récupération de l'agent maritime par code", code);
        AgentMaritimeDto agent = agentMaritimeService.getAgentMaritimeByCode(code);
        return ResponseEntity.ok(agent);
    }

    @GetMapping("/search")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<AgentMaritimeDto>> searchAgentsMaritimes(@RequestParam String query) {
        log.debug("GET /api/agents-maritimes/search?query={} - Recherche d'agents maritimes", query);
        List<AgentMaritimeDto> agents = agentMaritimeService.searchAgentsMaritimes(query);
        return ResponseEntity.ok(agents);
    }

    @PostMapping
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<AgentMaritimeDto> createAgentMaritime(
            @Valid @RequestBody CreateAgentMaritimeRequest request,
            Authentication authentication) {
        log.debug("POST /api/agents-maritimes - Création d'un agent maritime");
        String createdBy = authentication.getName();
        AgentMaritimeDto createdAgent = agentMaritimeService.createAgentMaritime(request, createdBy);
        return ResponseEntity.status(HttpStatus.CREATED).body(createdAgent);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<AgentMaritimeDto> updateAgentMaritime(
            @PathVariable Long id,
            @Valid @RequestBody UpdateAgentMaritimeRequest request,
            Authentication authentication) {
        log.debug("PUT /api/agents-maritimes/{} - Mise à jour de l'agent maritime", id);
        String updatedBy = authentication.getName();
        AgentMaritimeDto updatedAgent = agentMaritimeService.updateAgentMaritime(id, request, updatedBy);
        return ResponseEntity.ok(updatedAgent);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<Void> deleteAgentMaritime(@PathVariable Long id) {
        log.debug("DELETE /api/agents-maritimes/{} - Suppression de l'agent maritime", id);
        agentMaritimeService.deleteAgentMaritime(id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/activate")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<AgentMaritimeDto> activateAgentMaritime(
            @PathVariable Long id,
            Authentication authentication) {
        log.debug("PATCH /api/agents-maritimes/{}/activate - Activation de l'agent maritime", id);
        String updatedBy = authentication.getName();
        AgentMaritimeDto activatedAgent = agentMaritimeService.activateAgentMaritime(id, updatedBy);
        return ResponseEntity.ok(activatedAgent);
    }

    @PatchMapping("/{id}/deactivate")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<AgentMaritimeDto> deactivateAgentMaritime(
            @PathVariable Long id,
            Authentication authentication) {
        log.debug("PATCH /api/agents-maritimes/{}/deactivate - Désactivation de l'agent maritime", id);
        String updatedBy = authentication.getName();
        AgentMaritimeDto deactivatedAgent = agentMaritimeService.deactivateAgentMaritime(id, updatedBy);
        return ResponseEntity.ok(deactivatedAgent);
    }

    @GetMapping("/statistics")
    @PreAuthorize("hasAnyRole('ADMIN', 'ADMINISTRATOR','OPERATOR')")
    public ResponseEntity<AgentMaritimeStatisticsDto> getStatistics() {
        log.debug("GET /api/agents-maritimes/statistics - Récupération des statistiques");
        AgentMaritimeStatisticsDto statistics = agentMaritimeService.getStatistics();
        return ResponseEntity.ok(statistics);
    }
}