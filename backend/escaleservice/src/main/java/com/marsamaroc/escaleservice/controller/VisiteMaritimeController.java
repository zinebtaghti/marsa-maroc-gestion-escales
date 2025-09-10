package com.marsamaroc.escaleservice.controller;

import com.marsamaroc.escaleservice.dto.*;
import com.marsamaroc.escaleservice.enums.StatutVisiteMaritime;
import com.marsamaroc.escaleservice.enums.TypeVisite;
import com.marsamaroc.escaleservice.exception.BusinessRuleException;
import com.marsamaroc.escaleservice.service.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/visite-maritime")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "*")
public class VisiteMaritimeController {

    private final VisiteMaritimeService visiteMaritimeService;
    private final VesselServiceClient vesselServiceClient;
    private final TerminalPermissionService terminalPermissionService;
    private final PortServiceClient portServiceClient;
    private final ValidationUtilService validationUtilService;
    private final UserService userService;
    private final TerminalServiceClient terminalServiceClient;

    // ===== ENDPOINTS PRINCIPAUX =====

    /**
     * Créer AD (crée automatiquement une visite maritime)
     */
    @PostMapping("/create-ad")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<VisiteMaritimeDto> createAD(
            @Valid @RequestBody CreateADRequest request,
            Authentication authentication) {
        log.debug("POST /api/visite-maritime/create-ad - Création AD avec type visite: {}", request.getTypeVisite());
        String createdBy = authentication.getName();
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.createAD(request, createdBy);
        return ResponseEntity.status(HttpStatus.CREATED).body(visiteMaritime);
    }

    /**
     * Ajouter DAP à une visite existante
     */
    @PostMapping("/{visiteId}/add-dap")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<VisiteMaritimeDto> addDAP(
            @PathVariable Long visiteId,
            @Valid @RequestBody CreateDAPRequest request,
            Authentication authentication) {
        log.debug("POST /api/visite-maritime/{}/add-dap - Ajout DAP avec type visite: {}", visiteId, request.getTypeVisite());
        String updatedBy = authentication.getName();
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.addDAP(visiteId, request, updatedBy);
        return ResponseEntity.ok(visiteMaritime);
    }

    /**
     * Consultation des visites maritimes avec filtres
     */
    @GetMapping("/search")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<VisiteMaritimeDto>> searchVisitesMaritimes(
            @RequestParam(required = false) String numeroVisite,
            @RequestParam(required = false) String numeroAd,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime etaDebut,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime etaFin,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime etdDebut,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime etdFin,
            @RequestParam(required = false) List<StatutVisiteMaritime> statuts,
            @RequestParam(required = false) TypeVisite typeVisite,  // ✅ Changé en TypeVisite (singulier)
            @RequestParam(required = false) Long agentMaritimeId,
            @RequestParam(required = false) Long navireId,
            @RequestParam(required = false) Long terminalId,
            @RequestParam(required = false) Long portId) {

        log.debug("GET /api/visite-maritime/search - Recherche avec filtres incluant type de visite: {}", typeVisite);

        VisiteMaritimeSearchCriteria criteria = VisiteMaritimeSearchCriteria.builder()
                .numeroVisite(numeroVisite)
                .numeroAd(numeroAd)
                .etaDebut(etaDebut)
                .etaFin(etaFin)
                .etdDebut(etdDebut)
                .etdFin(etdFin)
                .statuts(statuts)
                .typeVisite(typeVisite)  // ✅ Corrigé : utilise typeVisite (singulier)
                .agentMaritimeId(agentMaritimeId)
                .navireId(navireId)
                .terminalId(terminalId)
                .portId(portId)
                .build();

        List<VisiteMaritimeDto> visites = visiteMaritimeService.searchVisitesMaritimes(criteria);
        return ResponseEntity.ok(visites);
    }

    /**
     * Consulter une visite maritime par ID
     */
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<VisiteMaritimeDto> getVisiteMaritimeById(@PathVariable Long id) {
        log.debug("GET /api/visite-maritime/{} - Consultation visite maritime", id);
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.getVisiteMaritimeById(id);
        return ResponseEntity.ok(visiteMaritime);
    }

    /**
     * Changer le statut de la visite maritime
     */
    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<VisiteMaritimeDto> changeStatus(
            @PathVariable Long id,
            @Valid @RequestBody ChangeVisiteStatusRequest request,
            Authentication authentication) {
        log.debug("PATCH /api/visite-maritime/{}/status - Changement statut", id);
        String updatedBy = authentication.getName();
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.changeStatus(id, request, updatedBy);
        return ResponseEntity.ok(visiteMaritime);
    }

    /**
     * Modifier AD
     */
    @PutMapping("/{id}/ad")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<VisiteMaritimeDto> updateAD(
            @PathVariable Long id,
            @Valid @RequestBody CreateADRequest request,
            Authentication authentication) {
        log.debug("PUT /api/visite-maritime/{}/ad - Modification AD", id);
        String updatedBy = authentication.getName();
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.updateAD(id, request, updatedBy);
        return ResponseEntity.ok(visiteMaritime);
    }

    /**
     * Modifier DAP
     */
    @PutMapping("/{id}/dap")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<VisiteMaritimeDto> updateDAP(
            @PathVariable Long id,
            @Valid @RequestBody CreateDAPRequest request,
            Authentication authentication) {
        log.debug("PUT /api/visite-maritime/{}/dap - Modification DAP", id);
        String updatedBy = authentication.getName();
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.updateDAP(id, request, updatedBy);
        return ResponseEntity.ok(visiteMaritime);
    }

    /**
     * Supprimer AD
     */
    @DeleteMapping("/{id}/ad")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<VisiteMaritimeDto> deleteAD(
            @PathVariable Long id,
            Authentication authentication) {
        log.debug("DELETE /api/visite-maritime/{}/ad - Suppression AD", id);
        String updatedBy = authentication.getName();
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.deleteAD(id, updatedBy);
        return ResponseEntity.ok(visiteMaritime);
    }

    /**
     * Supprimer DAP
     */
    @DeleteMapping("/{id}/dap")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<VisiteMaritimeDto> deleteDAP(
            @PathVariable Long id,
            Authentication authentication) {
        log.debug("DELETE /api/visite-maritime/{}/dap - Suppression DAP", id);
        String updatedBy = authentication.getName();
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.deleteDAP(id, updatedBy);
        return ResponseEntity.ok(visiteMaritime);
    }

    /**
     * Annuler visite
     */
    @PatchMapping("/{id}/cancel")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<VisiteMaritimeDto> cancelVisite(
            @PathVariable Long id,
            @RequestBody(required = false) String motif,
            Authentication authentication) {
        log.debug("PATCH /api/visite-maritime/{}/cancel - Annulation visite", id);
        String updatedBy = authentication.getName();
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.cancelVisite(id, motif, updatedBy);
        return ResponseEntity.ok(visiteMaritime);
    }

    // ===== NOUVEAUX ENDPOINTS POUR PERMISSIONS ET TYPE VISITE =====

    /**
     * Récupérer les terminaux accessibles par l'utilisateur
     */
    @GetMapping("/accessible-terminals")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<Map<String, Object>> getAccessibleTerminals() {
        log.debug("GET /api/visite-maritime/accessible-terminals");

        List<TerminalDto> terminals = terminalPermissionService.getUserAccessibleTerminals();

        Map<String, Object> response = new HashMap<>();
        response.put("terminals", terminals);
        response.put("totalCount", terminals.size());
        response.put("message", terminals.isEmpty() ? "Aucun terminal accessible" : "Terminaux accessibles récupérés");

        return ResponseEntity.ok(response);
    }

    /**
     * Récupérer les ports disponibles pour création d'AD/DAP
     */
    @GetMapping("/available-ports")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<Map<String, Object>> getAvailablePorts(
            @RequestParam(required = false) TypeVisite typeVisite) {
        log.debug("GET /api/visite-maritime/available-ports - Type visite: {}", typeVisite);

        List<PortDto> allPorts = portServiceClient.getAllPorts();

        Map<String, Object> response = new HashMap<>();
        response.put("allPorts", allPorts);

        if (typeVisite != null) {
            String constraints = terminalPermissionService.getPortConstraintsDescription(typeVisite);
            response.put("constraints", constraints);
        }

        response.put("totalPorts", allPorts.size());

        return ResponseEntity.ok(response);
    }

    /**
     * Valider une configuration de ports avant création
     */
    @PostMapping("/validate-port-configuration")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<Map<String, Object>> validatePortConfiguration(
            @RequestBody Map<String, Object> request) {
        log.debug("POST /api/visite-maritime/validate-port-configuration");

        try {
            TypeVisite typeVisite = TypeVisite.valueOf((String) request.get("typeVisite"));
            Long portChargementId = Long.valueOf(request.get("portChargementId").toString());
            Long portDechargementId = Long.valueOf(request.get("portDechargementId").toString());

            terminalPermissionService.validatePortConfiguration(
                    typeVisite, portChargementId, portDechargementId, "validation"
            );

            Map<String, Object> response = new HashMap<>();
            response.put("valid", true);
            response.put("message", "Configuration des ports valide");

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            Map<String, Object> response = new HashMap<>();
            response.put("valid", false);
            response.put("message", e.getMessage());
            response.put("error", e.getClass().getSimpleName());

            return ResponseEntity.badRequest().body(response);
        }
    }

    /**
     * Récupérer les suggestions de configuration pour un type de visite
     */
    @GetMapping("/configuration-suggestions/{typeVisite}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<ValidationUtilService.ConfigurationSuggestion> getConfigurationSuggestions(
            @PathVariable String typeVisite) {
        log.debug("GET /api/visite-maritime/configuration-suggestions/{}", typeVisite);

        try {
            TypeVisite type = TypeVisite.valueOf(typeVisite.toUpperCase());
            ValidationUtilService.ConfigurationSuggestion suggestions =
                    validationUtilService.getConfigurationSuggestion(type);

            return ResponseEntity.ok(suggestions);

        } catch (IllegalArgumentException e) {
            throw new BusinessRuleException("Type de visite invalide: " + typeVisite +
                    ". Valeurs acceptées: IMPORT, EXPORT");
        }
    }

    /**
     * Récupérer les ports valides pour le chargement selon le type de visite
     */
    @GetMapping("/valid-ports/chargement/{typeVisite}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<Map<String, Object>> getValidPortsForChargement(@PathVariable String typeVisite) {
        log.debug("GET /api/visite-maritime/valid-ports/chargement/{}", typeVisite);

        try {
            TypeVisite type = TypeVisite.valueOf(typeVisite.toUpperCase());
            List<PortDto> validPorts = validationUtilService.getValidPortsForChargement(type);

            Map<String, Object> response = new HashMap<>();
            response.put("typeVisite", type);
            response.put("ports", validPorts);
            response.put("totalCount", validPorts.size());
            response.put("message", String.format("Ports valides pour chargement en %s", type.getDescription()));

            return ResponseEntity.ok(response);

        } catch (IllegalArgumentException e) {
            throw new BusinessRuleException("Type de visite invalide: " + typeVisite);
        }
    }

    /**
     * Récupérer les ports valides pour le déchargement selon le type de visite
     */
    @GetMapping("/valid-ports/dechargement/{typeVisite}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<Map<String, Object>> getValidPortsForDechargement(@PathVariable String typeVisite) {
        log.debug("GET /api/visite-maritime/valid-ports/dechargement/{}", typeVisite);

        try {
            TypeVisite type = TypeVisite.valueOf(typeVisite.toUpperCase());
            List<PortDto> validPorts = validationUtilService.getValidPortsForDechargement(type);

            Map<String, Object> response = new HashMap<>();
            response.put("typeVisite", type);
            response.put("ports", validPorts);
            response.put("totalCount", validPorts.size());
            response.put("message", String.format("Ports valides pour déchargement en %s", type.getDescription()));

            return ResponseEntity.ok(response);

        } catch (IllegalArgumentException e) {
            throw new BusinessRuleException("Type de visite invalide: " + typeVisite);
        }
    }

    /**
     * Récupérer les statistiques des visites par type
     */
    @GetMapping("/statistics/by-type")
    @PreAuthorize("hasAnyRole('ADMIN', 'ADMINISTRATOR')")
    public ResponseEntity<Map<String, Object>> getStatisticsByType() {
        log.debug("GET /api/visite-maritime/statistics/by-type");

        VisiteMaritimeStatisticsDto baseStats = visiteMaritimeService.getStatistics();

        // Ajouter les statistiques par type de visite
        Map<String, Object> response = new HashMap<>();
        response.put("globalStatistics", baseStats);
        response.put("timestamp", LocalDateTime.now());

        return ResponseEntity.ok(response);
    }

    // ===== ENDPOINTS DEBUG (conservés pour maintenance) =====

    /**
     * Test direct de récupération d'un navire
     */
    @GetMapping("/debug/test-navire/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<Map<String, Object>> testNavire(@PathVariable Long id) {
        Map<String, Object> response = new HashMap<>();

        try {
            log.info("🔧 DEBUG: Test direct de récupération navire ID: {}", id);

            NavireDto navire = vesselServiceClient.getVesselById(id);

            response.put("success", true);
            response.put("navireId", id);
            response.put("navire", navire);

            if (navire != null && navire.getNom() != null && !navire.getNom().startsWith("⚠️")) {
                response.put("message", "✅ Navire récupéré avec succès");
                response.put("status", "OK");
                log.info("✅ DEBUG: Navire récupéré - Nom: {}, Lloyd: {}", navire.getNom(), navire.getNumeroLloyd());
            } else if (navire != null && navire.getNom() != null && navire.getNom().startsWith("⚠️")) {
                response.put("message", "⚠️ Navire récupéré mais avec données d'erreur par défaut");
                response.put("status", "DEFAULT_DATA");
                log.warn("⚠️ DEBUG: Navire avec données par défaut: {}", navire.getNom());
            } else if (navire != null) {
                response.put("message", "⚠️ Navire avec des champs null");
                response.put("status", "NULL_FIELDS");
                log.warn("⚠️ DEBUG: Navire avec champs null - ID présent: {}", navire.getId());
            } else {
                response.put("message", "❌ Navire complètement null");
                response.put("status", "COMPLETELY_NULL");
                log.error("❌ DEBUG: Navire complètement null");
            }

        } catch (Exception e) {
            log.error("🔧 DEBUG: Erreur test navire: {}", e.getMessage(), e);

            response.put("success", false);
            response.put("navireId", id);
            response.put("error", e.getClass().getSimpleName() + ": " + e.getMessage());
            response.put("message", "❌ Erreur lors du test");
            response.put("status", "ERROR");
        }

        return ResponseEntity.ok(response);
    }

    /**
     * Test de disponibilité du vessel-service
     */
    @GetMapping("/debug/test-vessel-service-health")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<Map<String, Object>> testVesselServiceHealth() {
        Map<String, Object> response = new HashMap<>();

        try {
            log.info("🔧 DEBUG: Test de santé vessel-service");

            List<NavireDto> navires = vesselServiceClient.getAllVessels();

            response.put("success", true);
            response.put("vesselServiceAvailable", true);
            response.put("nombreNavires", navires.size());
            response.put("message", "✅ Vessel-service accessible et fonctionnel");

            if (!navires.isEmpty()) {
                List<NavireDto> premiers = navires.stream().limit(3).toList();
                response.put("premiers3Navires", premiers);

                log.info("✅ DEBUG: {} navires trouvés. Premier navire: {} ({})",
                        navires.size(),
                        premiers.get(0).getNom(),
                        premiers.get(0).getNumeroLloyd());
            } else {
                response.put("message", "⚠️ Vessel-service accessible mais aucun navire trouvé");
                log.warn("⚠️ DEBUG: Vessel-service accessible mais 0 navires");
            }

        } catch (Exception e) {
            log.error("🔧 DEBUG: Erreur test santé vessel-service: {}", e.getMessage(), e);

            response.put("success", false);
            response.put("vesselServiceAvailable", false);
            response.put("error", e.getClass().getSimpleName() + ": " + e.getMessage());
            response.put("message", "❌ Vessel-service inaccessible - " + e.getMessage());
            response.put("nombreNavires", 0);
        }

        return ResponseEntity.ok(response);
    }

    /**
     * Test des permissions d'accès aux terminaux
     */
    @GetMapping("/debug/test-terminal-permissions")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<Map<String, Object>> testTerminalPermissions() {
        Map<String, Object> response = new HashMap<>();

        try {
            log.info("🔧 DEBUG: Test des permissions d'accès aux terminaux");

            List<TerminalDto> accessibleTerminals = terminalPermissionService.getUserAccessibleTerminals();

            response.put("success", true);
            response.put("accessibleTerminals", accessibleTerminals);
            response.put("totalAccessible", accessibleTerminals.size());

            if (!accessibleTerminals.isEmpty()) {
                response.put("message", "✅ Terminaux accessibles récupérés");
                response.put("portIds", accessibleTerminals.stream()
                        .map(TerminalDto::getPortId)
                        .distinct()
                        .toList());
            } else {
                response.put("message", "⚠️ Aucun terminal accessible ou utilisateur administrateur");
            }

        } catch (Exception e) {
            log.error("🔧 DEBUG: Erreur test permissions: {}", e.getMessage(), e);

            response.put("success", false);
            response.put("error", e.getClass().getSimpleName() + ": " + e.getMessage());
            response.put("message", "❌ Erreur lors du test des permissions");
        }

        return ResponseEntity.ok(response);
    }

    /**
     * Test de validation des ports selon le type de visite
     */
    @GetMapping("/debug/test-port-validation/{typeVisite}/{portChargementId}/{portDechargementId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<Map<String, Object>> testPortValidation(
            @PathVariable String typeVisite,
            @PathVariable Long portChargementId,
            @PathVariable Long portDechargementId) {

        Map<String, Object> response = new HashMap<>();

        try {
            log.info("🔧 DEBUG: Test validation ports - Type: {}, Chargement: {}, Déchargement: {}",
                    typeVisite, portChargementId, portDechargementId);

            TypeVisite type = TypeVisite.valueOf(typeVisite.toUpperCase());

            terminalPermissionService.validatePortConfiguration(
                    type, portChargementId, portDechargementId, "test debug"
            );

            response.put("success", true);
            response.put("valid", true);
            response.put("typeVisite", type);
            response.put("portChargementId", portChargementId);
            response.put("portDechargementId", portDechargementId);
            response.put("message", "✅ Configuration des ports valide");
            response.put("constraints", terminalPermissionService.getPortConstraintsDescription(type));

        } catch (Exception e) {
            log.error("🔧 DEBUG: Erreur validation ports: {}", e.getMessage(), e);

            response.put("success", false);
            response.put("valid", false);
            response.put("error", e.getClass().getSimpleName() + ": " + e.getMessage());
            response.put("message", "❌ Configuration des ports invalide");
        }

        return ResponseEntity.ok(response);
    }

    /**
     * 🔧 DEBUG: Test direct du service PortServiceClient
     */
    @GetMapping("/debug/test-port-service/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<Map<String, Object>> testPortService(@PathVariable Long id) {
        Map<String, Object> response = new HashMap<>();

        try {
            log.info("🔧 DEBUG: Test direct de récupération port ID: {}", id);

            PortDto port = portServiceClient.getPortById(id);

            response.put("success", true);
            response.put("portId", id);
            response.put("port", port);

            if (port != null) {
                response.put("message", "✅ Port récupéré avec succès");
                response.put("status", "OK");
                response.put("portCode", port.getCode());
                response.put("portDesignation", port.getDesignation());
                log.info("✅ DEBUG: Port récupéré - Code: {}, Désignation: {}", port.getCode(), port.getDesignation());
            } else {
                response.put("message", "❌ Port non trouvé ou null");
                response.put("status", "NOT_FOUND");
                log.warn("❌ DEBUG: Port non trouvé avec ID: {}", id);
            }

        } catch (Exception e) {
            log.error("🔧 DEBUG: Erreur test port: {}", e.getMessage(), e);

            response.put("success", false);
            response.put("portId", id);
            response.put("error", e.getClass().getSimpleName() + ": " + e.getMessage());
            response.put("message", "❌ Erreur lors du test");
            response.put("status", "ERROR");
        }

        return ResponseEntity.ok(response);
    }

    /**
     * 🔧 DEBUG: Test de récupération de tous les ports
     */
    @GetMapping("/debug/test-all-ports")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<Map<String, Object>> testAllPorts() {
        Map<String, Object> response = new HashMap<>();

        try {
            log.info("🔧 DEBUG: Test récupération de tous les ports");

            List<PortDto> ports = portServiceClient.getAllPorts();

            response.put("success", true);
            response.put("nombrePorts", ports.size());
            response.put("message", "✅ Ports récupérés avec succès");

            if (!ports.isEmpty()) {
                // Montrer les 3 premiers ports pour debug
                List<PortDto> premiers = ports.stream().limit(3).toList();
                response.put("premiers3Ports", premiers);

                log.info("✅ DEBUG: {} ports trouvés. Premier port: {} ({})",
                        ports.size(),
                        premiers.get(0).getDesignation(),
                        premiers.get(0).getCode());
            } else {
                response.put("message", "⚠️ Port-service accessible mais aucun port trouvé");
                log.warn("⚠️ DEBUG: Port-service accessible mais 0 ports");
            }

        } catch (Exception e) {
            log.error("🔧 DEBUG: Erreur récupération ports: {}", e.getMessage(), e);

            response.put("success", false);
            response.put("error", e.getClass().getSimpleName() + ": " + e.getMessage());
            response.put("message", "❌ Erreur lors de la récupération des ports");
            response.put("nombrePorts", 0);
        }

        return ResponseEntity.ok(response);
    }
    @GetMapping("/debug/test-user-profile")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<Map<String, Object>> testUserProfile() {
        Map<String, Object> response = new HashMap<>();

        try {
            log.info("🔧 DEBUG: Test complet profil utilisateur");

            // Test de la connexion user-service

            Map<String, Object> rawResponse = userService.debugUserServiceConnection();
            response.put("userServiceResponse", rawResponse);

            // Test du mapping utilisateur
            UserProfileDto user = userService.getCurrentUserProfile();
            response.put("mappedUser", user);

            // Test des terminaux accessibles
            List<TerminalDto> accessibleTerminals = userService.getUserAccessibleTerminals();
            response.put("accessibleTerminals", accessibleTerminals);

            // Tests conditionnels d'accès
            Map<String, Object> accessTests = new HashMap<>();

            // Test d'accès au terminal 1
            accessTests.put("canAccessTerminal1", userService.canUserAccessTerminal(1L));

            // Test d'accès au terminal 2 (celui qui pose problème)
            accessTests.put("canAccessTerminal2", userService.canUserAccessTerminal(2L));

            // Test d'accès au terminal 3
            accessTests.put("canAccessTerminal3", userService.canUserAccessTerminal(3L));

            response.put("accessTests", accessTests);

            // Résumé diagnostic
            Map<String, Object> diagnostic = new HashMap<>();
            diagnostic.put("hasValidUserData", user.getUsername() != null);
            diagnostic.put("hasRole", user.getRole() != null);
            diagnostic.put("hasAssignedTerminal", user.hasAssignedTerminal());
            diagnostic.put("hasAssignedPort", user.getAssignedPortId() != null);
            diagnostic.put("hasPortName", user.getPortName() != null);
            diagnostic.put("isAdministrator", user.isAdministrator());
            diagnostic.put("isOperator", user.isOperator());
            diagnostic.put("accessibleTerminalsCount", accessibleTerminals.size());

            response.put("diagnostic", diagnostic);

            response.put("success", true);
            response.put("message", "✅ Test profil utilisateur terminé");

        } catch (Exception e) {
            log.error("🔧 DEBUG: Erreur test profil utilisateur: {}", e.getMessage(), e);

            response.put("success", false);
            response.put("error", e.getClass().getSimpleName() + ": " + e.getMessage());
            response.put("message", "❌ Erreur lors du test profil utilisateur");
        }

        return ResponseEntity.ok(response);
    }

    /**
     * 🔧 DEBUG: Test de connexion directe au user-service
     */
    @GetMapping("/debug/test-user-service-connection")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<Map<String, Object>> testUserServiceConnection() {
        Map<String, Object> response = new HashMap<>();

        try {
            log.info("🔧 DEBUG: Test connexion user-service");

            Map<String, Object> userServiceResponse = userService.debugUserServiceConnection();

            response.put("success", true);
            response.put("userServiceAvailable", true);
            response.put("responseStructure", userServiceResponse);
            response.put("message", "✅ User-service accessible");

            // Analyser la structure de la réponse
            Map<String, Object> analysis = new HashMap<>();
            analysis.put("responseKeys", userServiceResponse.keySet());

            if (userServiceResponse.containsKey("user")) {
                @SuppressWarnings("unchecked")
                Map<String, Object> userData = (Map<String, Object>) userServiceResponse.get("user");
                if (userData != null) {
                    analysis.put("userDataKeys", userData.keySet());
                    analysis.put("username", userData.get("username"));
                    analysis.put("role", userData.get("role"));
                    analysis.put("assignedPortId", userData.get("assignedPortId"));
                    analysis.put("portName", userData.get("portName"));
                }
            }

            response.put("analysis", analysis);

        } catch (Exception e) {
            log.error("🔧 DEBUG: Erreur connexion user-service: {}", e.getMessage(), e);

            response.put("success", false);
            response.put("userServiceAvailable", false);
            response.put("error", e.getClass().getSimpleName() + ": " + e.getMessage());
            response.put("message", "❌ User-service inaccessible - " + e.getMessage());
        }

        return ResponseEntity.ok(response);
    }

    /**
     * 🔧 DEBUG: Diagnostic complet d'accès terminal
     */
    @GetMapping("/debug/diagnostic-terminal-access/{terminalId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<Map<String, Object>> diagnosticTerminalAccess(@PathVariable Long terminalId) {
        Map<String, Object> response = new HashMap<>();

        try {
            log.info("🔧 DEBUG: Diagnostic accès terminal {}", terminalId);

            // Récupérer profil utilisateur
            UserProfileDto user = userService.getCurrentUserProfile();
            response.put("userProfile", user);

            // Récupérer terminaux accessibles
            List<TerminalDto> accessibleTerminals = userService.getUserAccessibleTerminals();
            response.put("accessibleTerminals", accessibleTerminals);

            // Test d'accès spécifique
            boolean canAccess = userService.canUserAccessTerminal(terminalId);
            response.put("canAccessTerminal", canAccess);

            // Récupérer infos du terminal demandé
            try {

                TerminalDto terminalInfo = terminalServiceClient.getTerminalById(terminalId);
                response.put("requestedTerminal", terminalInfo);
            } catch (Exception e) {
                response.put("requestedTerminalError", e.getMessage());
            }

            // Test de validation via TerminalPermissionService
            try {
                terminalPermissionService.validateTerminalAccess(terminalId, "diagnostic test");
                response.put("permissionValidation", "✅ Accès autorisé");
            } catch (Exception e) {
                response.put("permissionValidation", "❌ " + e.getMessage());
            }

            // Diagnostic détaillé
            Map<String, Object> diagnostic = new HashMap<>();
            diagnostic.put("userIsAdmin", user.isAdministrator());
            diagnostic.put("userIsOperator", user.isOperator());
            diagnostic.put("userHasAssignedTerminal", user.hasAssignedTerminal());
            diagnostic.put("userPortId", user.getAssignedPortId());
            diagnostic.put("accessibleTerminalsCount", accessibleTerminals.size());
            diagnostic.put("terminalInAccessibleList",
                    accessibleTerminals.stream().anyMatch(t -> t.getId().equals(terminalId)));

            response.put("diagnostic", diagnostic);
            response.put("success", true);

        } catch (Exception e) {
            log.error("🔧 DEBUG: Erreur diagnostic terminal: {}", e.getMessage(), e);
            response.put("success", false);
            response.put("error", e.getMessage());
        }

        return ResponseEntity.ok(response);
    }

}