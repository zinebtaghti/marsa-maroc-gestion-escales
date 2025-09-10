/*package com.marsamaroc.escaleservice.controller;

import com.marsamaroc.escaleservice.dto.*;
import com.marsamaroc.escaleservice.service.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Contrôleur pour les données de référence utilisées dans les formulaires
 * Fournit des endpoints pour récupérer les listes des entités référentielles

@RestController
@RequestMapping("/api/reference-data")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "*")
public class ReferenceDataController {

    private final VesselServiceClient vesselServiceClient;
    private final TerminalServiceClient terminalServiceClient;
    private final PortServiceClient portServiceClient;
    private final AgentMaritimeService agentMaritimeService;

    // === NAVIRES ===

    @GetMapping("/navires")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<NavireDto>> getAllNavires() {
        log.debug("GET /api/reference-data/navires - Récupération de tous les navires");
        List<NavireDto> navires = vesselServiceClient.getAllVessels();
        return ResponseEntity.ok(navires);
    }

    @GetMapping("/navires/search")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<NavireDto>> searchNavires(@RequestParam String nom) {
        log.debug("GET /api/reference-data/navires/search?nom={} - Recherche de navires", nom);
        List<NavireDto> navires = vesselServiceClient.searchVessels(nom);
        return ResponseEntity.ok(navires);
    }

    // === TERMINAUX ===

    @GetMapping("/terminaux")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<TerminalDto>> getAllTerminaux() {
        log.debug("GET /api/reference-data/terminaux - Récupération de tous les terminaux");
        List<TerminalDto> terminaux = terminalServiceClient.getAllTerminals();
        return ResponseEntity.ok(terminaux);
    }

    @GetMapping("/terminaux/port/{portId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<TerminalDto>> getTerminauxByPort(@PathVariable Long portId) {
        log.debug("GET /api/reference-data/terminaux/port/{} - Récupération des terminaux du port", portId);
        List<TerminalDto> terminaux = terminalServiceClient.getTerminalsByPortId(portId);
        return ResponseEntity.ok(terminaux);
    }

    @GetMapping("/terminaux/cargo-type/{cargoType}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<TerminalDto>> getTerminauxByCargoType(@PathVariable String cargoType) {
        log.debug("GET /api/reference-data/terminaux/cargo-type/{} - Récupération des terminaux par type", cargoType);
        List<TerminalDto> terminaux = terminalServiceClient.getTerminalsByCargoType(cargoType);
        return ResponseEntity.ok(terminaux);
    }

    // === PORTS ===

    @GetMapping("/ports")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<PortDto>> getAllPorts() {
        log.debug("GET /api/reference-data/ports - Récupération de tous les ports");
        List<PortDto> ports = portServiceClient.getAllPorts();
        return ResponseEntity.ok(ports);
    }

    @GetMapping("/ports/search")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<PortDto>> searchPorts(@RequestParam String designation) {
        log.debug("GET /api/reference-data/ports/search?designation={} - Recherche de ports", designation);
        List<PortDto> ports = portServiceClient.searchPorts(designation);
        return ResponseEntity.ok(ports);
    }

    @GetMapping("/ports/country/{countryCode}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<PortDto>> getPortsByCountry(@PathVariable String countryCode) {
        log.debug("GET /api/reference-data/ports/country/{} - Récupération des ports du pays", countryCode);
        List<PortDto> ports = portServiceClient.getPortsByCountry(countryCode);
        return ResponseEntity.ok(ports);
    }

    // === AGENTS MARITIMES ===

    @GetMapping("/agents-maritimes")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<AgentMaritimeDto>> getAllAgentsMaritimes() {
        log.debug("GET /api/reference-data/agents-maritimes - Récupération de tous les agents maritimes");
        List<AgentMaritimeDto> agents = agentMaritimeService.getAgentsMaritimesActifs();
        return ResponseEntity.ok(agents);
    }

    @GetMapping("/agents-maritimes/search")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<AgentMaritimeDto>> searchAgentsMaritimes(@RequestParam String query) {
        log.debug("GET /api/reference-data/agents-maritimes/search?query={} - Recherche d'agents maritimes", query);
        List<AgentMaritimeDto> agents = agentMaritimeService.searchAgentsMaritimes(query);
        return ResponseEntity.ok(agents);
    }
}*/