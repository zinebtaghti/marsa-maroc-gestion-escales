package com.example.vesselservice.controller;


import com.example.vesselservice.dto.CreateVesselRequest;
import com.example.vesselservice.dto.VesselDto;
import com.example.vesselservice.dto.UpdateVesselRequest;
import com.example.vesselservice.service.VesselService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/**
 * Contrôleur REST pour la gestion des navires
 *
 * Fournit une API complète pour la gestion des navires
 * avec sécurisation par rôles et validation des données
 */
@RestController
@RequestMapping("/api/vessels")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "*")
public class VesselController {

    private final VesselService vesselService;

    /**
     * Récupère tous les navires
     * Accessible aux ADMINISTRATOR et OPERATOR
     */
    @GetMapping
    @PreAuthorize("hasRole('ADMINISTRATOR') or hasRole('OPERATOR')")
    public ResponseEntity<List<VesselDto>> getAllVessels() {
        log.info("Demande de récupération de tous les navires");
        List<VesselDto> vessels = vesselService.getAllVessels();
        log.debug("Retour de {} navires", vessels.size());
        return ResponseEntity.ok(vessels);
    }

    /**
     * Récupère un navire par son ID
     * Accessible aux ADMINISTRATOR et OPERATOR
     */
    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMINISTRATOR') or hasRole('OPERATOR')")
    public ResponseEntity<VesselDto> getVesselById(@PathVariable Long id) {
        log.info("Demande de récupération du navire avec l'ID: {}", id);
        VesselDto vessel = vesselService.getVesselById(id);
        return ResponseEntity.ok(vessel);
    }

    /**
     * Récupère un navire par son numéro LLOYD
     * Accessible aux ADMINISTRATOR et OPERATOR
     */
    @GetMapping("/lloyd/{lloydNumber}")
    @PreAuthorize("hasRole('ADMINISTRATOR') or hasRole('OPERATOR')")
    public ResponseEntity<VesselDto> getVesselByLloydNumber(@PathVariable String lloydNumber) {
        log.info("Demande de récupération du navire avec le numéro LLOYD: {}", lloydNumber);
        VesselDto vessel = vesselService.getVesselByLloydNumber(lloydNumber);
        return ResponseEntity.ok(vessel);
    }

    /**
     * Crée un nouveau navire
     * Accessible aux OPERATOR uniquement
     */
    @PostMapping
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<VesselDto> createVessel(@Valid @RequestBody CreateVesselRequest request) {
        log.info("Demande de création d'un navire avec le numéro LLOYD: {}", request.getLloydNumber());
        VesselDto createdVessel = vesselService.createVessel(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(createdVessel);
    }

    /**
     * Met à jour un navire existant
     * Accessible aux OPERATOR uniquement
     */
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<VesselDto> updateVessel(
            @PathVariable Long id,
            @Valid @RequestBody UpdateVesselRequest request) {
        log.info("Demande de mise à jour du navire avec l'ID: {}", id);
        VesselDto updatedVessel = vesselService.updateVessel(id, request);
        return ResponseEntity.ok(updatedVessel);
    }

    /**
     * Supprime un navire
     * Accessible aux OPERATOR uniquement
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<Void> deleteVessel(@PathVariable Long id) {
        log.info("Demande de suppression du navire avec l'ID: {}", id);
        vesselService.deleteVessel(id);
        return ResponseEntity.noContent().build();
    }

    /**
     * Vérifie si un navire existe par son numéro LLOYD
     * Accessible aux ADMINISTRATOR et OPERATOR
     */
    @GetMapping("/exists/{lloydNumber}")
    @PreAuthorize("hasRole('ADMINISTRATOR') or hasRole('OPERATOR')")
    public ResponseEntity<Boolean> existsByLloydNumber(@PathVariable String lloydNumber) {
        log.info("Vérification de l'existence du navire avec le numéro LLOYD: {}", lloydNumber);
        boolean exists = vesselService.existsByLloydNumber(lloydNumber);
        return ResponseEntity.ok(exists);
    }

    /**
     * Recherche des navires par nom
     * Accessible aux ADMINISTRATOR et OPERATOR
     */
    @GetMapping("/search")
    @PreAuthorize("hasRole('ADMINISTRATOR') or hasRole('OPERATOR')")
    public ResponseEntity<List<VesselDto>> searchVesselsByName(@RequestParam String name) {
        log.info("Recherche de navires par nom: {}", name);
        List<VesselDto> vessels = vesselService.searchVesselsByName(name);
        return ResponseEntity.ok(vessels);
    }

    /**
     * Récupère les statistiques des navires
     * Accessible aux ADMINISTRATOR et OPERATOR
     */
    @GetMapping("/stats")
    @PreAuthorize("hasRole('ADMINISTRATOR') or hasRole('OPERATOR')")
    public ResponseEntity<Map<String, Object>> getVesselStats() {
        log.info("Demande de statistiques des navires");
        long totalVessels = vesselService.countVessels();
        Map<String, Long> statsByCategory = vesselService.getVesselStatsByCategory();

        Map<String, Object> stats = Map.of(
                "totalVessels", totalVessels,
                "vesselsByCategory", statsByCategory,
                "timestamp", java.time.LocalDateTime.now()
        );

        return ResponseEntity.ok(stats);
    }

    /**
     * Récupère les navires par catégorie de taille
     * Accessible aux ADMINISTRATOR et OPERATOR
     */
    @GetMapping("/category/{category}")
    @PreAuthorize("hasRole('ADMINISTRATOR') or hasRole('OPERATOR')")
    public ResponseEntity<List<VesselDto>> getVesselsByCategory(@PathVariable String category) {
        log.info("Demande des navires de catégorie: {}", category);
        List<VesselDto> vessels = vesselService.getVesselsBySizeCategory(category);
        return ResponseEntity.ok(vessels);
    }

    /**
     * Récupère les navires compatibles avec un tirant d'eau donné
     * Accessible aux ADMINISTRATOR et OPERATOR
     */
    @GetMapping("/compatible")
    @PreAuthorize("hasRole('ADMINISTRATOR') or hasRole('OPERATOR')")
    public ResponseEntity<List<VesselDto>> getVesselsByMaxDraft(@RequestParam BigDecimal maxDraft) {
        log.info("Demande des navires compatibles avec tirant d'eau: {}", maxDraft);
        List<VesselDto> vessels = vesselService.getVesselsByMaxDraft(maxDraft);
        return ResponseEntity.ok(vessels);
    }

    /**
     * Recherche avancée de navires
     * Accessible aux ADMINISTRATOR et OPERATOR
     */
    @GetMapping("/advanced-search")
    @PreAuthorize("hasRole('ADMINISTRATOR') or hasRole('OPERATOR')")
    public ResponseEntity<List<VesselDto>> advancedSearchVessels(
            @RequestParam(required = false) String name,
            @RequestParam(required = false) String lloydNumber,
            @RequestParam(required = false) BigDecimal minLength,
            @RequestParam(required = false) BigDecimal maxLength) {
        log.info("Recherche avancée - nom: {}, lloyd: {}, longueur: {} - {}",
                name, lloydNumber, minLength, maxLength);
        List<VesselDto> vessels = vesselService.advancedSearchVessels(name, lloydNumber, minLength, maxLength);
        return ResponseEntity.ok(vessels);
    }

    /**
     * Récupère les statistiques détaillées par catégorie
     * Accessible aux ADMINISTRATOR et OPERATOR
     */
    @GetMapping("/stats/categories")
    @PreAuthorize("hasRole('ADMINISTRATOR') or hasRole('OPERATOR')")
    public ResponseEntity<Map<String, Long>> getVesselStatsByCategory() {
        log.info("Demande de statistiques détaillées par catégorie");
        Map<String, Long> stats = vesselService.getVesselStatsByCategory();
        return ResponseEntity.ok(stats);
    }
}