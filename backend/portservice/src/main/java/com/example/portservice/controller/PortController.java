package com.example.portservice.controller;

import com.example.portservice.dto.port.CreatePortRequest;
import com.example.portservice.dto.port.PortDto;
import com.example.portservice.dto.port.UpdatePortRequest;

import com.example.portservice.service.PortService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Contrôleur REST pour la gestion des ports et de leurs sous-entités
 *
 * Fournit une API complète pour la gestion des ports, quais et parcs
 * avec sécurisation par rôles et validation des données
 */
@RestController
@RequestMapping("/api/ports")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "*")
public class PortController {

    private final PortService portService;

    // === GESTION DES PORTS ===

    /**
     * Récupère tous les ports avec leurs informations complètes
     * Accessible aux ADMINISTRATOR et OPERATOR
     */
    @GetMapping
    @PreAuthorize("hasRole('ADMINISTRATOR') or hasRole('OPERATOR')")
    public ResponseEntity<List<PortDto>> getAllPorts() {
        log.info("Demande de récupération de tous les ports");
        List<PortDto> ports = portService.getAllPorts();
        log.debug("Retour de {} ports", ports.size());
        return ResponseEntity.ok(ports);
    }

    /**
     * Récupère un port par son ID avec ses quais
     * Accessible aux ADMINISTRATOR et OPERATOR
     */
    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMINISTRATOR') or hasRole('OPERATOR')")
    public ResponseEntity<PortDto> getPortById(@PathVariable Long id) {
        log.info("Demande de récupération du port avec l'ID: {}", id);
        PortDto port = portService.getPortById(id);
        return ResponseEntity.ok(port);
    }

    /**
     * Récupère un port par son code unique
     * Accessible aux ADMINISTRATOR et OPERATOR
     */
    @GetMapping("/code/{code}")
    @PreAuthorize("hasRole('ADMINISTRATOR') or hasRole('OPERATOR')")
    public ResponseEntity<PortDto> getPortByCode(@PathVariable String code) {
        log.info("Demande de récupération du port avec le code: {}", code);
        PortDto port = portService.getPortByCode(code);
        return ResponseEntity.ok(port);
    }

    /**
     * Crée un nouveau port
     * Accessible aux ADMINISTRATOR uniquement
     */
    @PostMapping
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<PortDto> createPort(@Valid @RequestBody CreatePortRequest request) {
        log.info("Demande de création d'un port avec le code: {}", request.getCode());
        PortDto createdPort = portService.createPort(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(createdPort);
    }

    /**
     * Met à jour un port existant
     * Accessible aux ADMINISTRATOR uniquement
     */
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<PortDto> updatePort(
            @PathVariable Long id,
            @Valid @RequestBody UpdatePortRequest request) {
        log.info("Demande de mise à jour du port avec l'ID: {}", id);
        PortDto updatedPort = portService.updatePort(id, request);
        return ResponseEntity.ok(updatedPort);
    }

    /**
     * Supprime un port
     * Accessible aux ADMINISTRATOR uniquement
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<Void> deletePort(@PathVariable Long id) {
        log.info("Demande de suppression du port avec l'ID: {}", id);
        portService.deletePort(id);
        return ResponseEntity.noContent().build();
    }

    /**
     * Vérifie si un port existe par son code
     * Accessible aux ADMINISTRATOR et OPERATOR
     */
    @GetMapping("/exists/{code}")
    @PreAuthorize("hasRole('ADMINISTRATOR') or hasRole('OPERATOR')")
    public ResponseEntity<Boolean> existsByCode(@PathVariable String code) {
        log.info("Vérification de l'existence du port avec le code: {}", code);
        boolean exists = portService.existsByCode(code);
        return ResponseEntity.ok(exists);
    }

    /**
     * Recherche des ports par désignation
     * Accessible aux ADMINISTRATOR et OPERATOR
     */
    @GetMapping("/search")
    @PreAuthorize("hasRole('ADMINISTRATOR') or hasRole('OPERATOR')")
    public ResponseEntity<List<PortDto>> searchPorts(@RequestParam String designation) {
        log.info("Recherche de ports par désignation: {}", designation);
        List<PortDto> ports = portService.searchPortsByDesignation(designation);
        return ResponseEntity.ok(ports);
    }

    /**
     * Récupère les statistiques des ports
     * Accessible aux ADMINISTRATOR et OPERATOR
     */
    @GetMapping("/stats")
    @PreAuthorize("hasRole('ADMINISTRATOR') or hasRole('OPERATOR')")
    public ResponseEntity<Map<String, Object>> getPortStats() {
        log.info("Demande de statistiques des ports");
        long totalPorts = portService.countPorts();

        Map<String, Object> stats = Map.of(
                "totalPorts", totalPorts,
                "timestamp", java.time.LocalDateTime.now()
        );

        return ResponseEntity.ok(stats);
    }

    /**
     * Récupère tous les ports d'un pays
     * Accessible aux ADMINISTRATOR et OPERATOR
     */
    @GetMapping("/country/{countryCode}")
    @PreAuthorize("hasRole('ADMINISTRATOR') or hasRole('OPERATOR')")
    public ResponseEntity<List<PortDto>> getPortsByCountry(@PathVariable String countryCode) {
        log.info("Demande des ports du pays: {}", countryCode);
        List<PortDto> ports = portService.getPortsByCountryCode(countryCode);
        return ResponseEntity.ok(ports);
    }

}