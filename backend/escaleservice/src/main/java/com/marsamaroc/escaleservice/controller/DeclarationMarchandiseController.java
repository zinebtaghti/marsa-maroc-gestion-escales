// ===== CONTRÔLEUR PRINCIPAL =====

package com.marsamaroc.escaleservice.controller;

import com.marsamaroc.escaleservice.dto.*;
import com.marsamaroc.escaleservice.enums.QuodISO;
import com.marsamaroc.escaleservice.enums.TypeContenant;
import com.marsamaroc.escaleservice.service.DeclarationMarchandiseService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/declaration-marchandise")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "*")
public class DeclarationMarchandiseController {

    private final DeclarationMarchandiseService declarationMarchandiseService;

    // ===== ENDPOINTS PRINCIPAUX =====

    /**
     * Récupérer la déclaration complète d'une visite maritime
     */
    @GetMapping("/visite/{visiteMaritimeId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<DeclarationMarchandiseDto> getDeclarationCompleteByVisiteMaritimeId(
            @PathVariable Long visiteMaritimeId) {
        log.debug("GET /api/declaration-marchandise/visite/{} - Récupération déclaration complète", visiteMaritimeId);

        DeclarationMarchandiseDto declaration = declarationMarchandiseService
                .getDeclarationCompleteByVisiteMaritimeId(visiteMaritimeId);

        return ResponseEntity.ok(declaration);
    }

    // ===== GESTION DES CONNAISSEMENTS =====

    /**
     * Créer un nouveau connaissement
     */
    @PostMapping("/connaissements")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<ConnaissementDto> createConnaissement(
            @Valid @RequestBody CreateConnaissementRequest request,
            Authentication authentication) {
        log.debug("POST /api/declaration-marchandise/connaissements - Création connaissement");

        String createdBy = authentication.getName();
        ConnaissementDto connaissement = declarationMarchandiseService.createConnaissement(request, createdBy);

        return ResponseEntity.status(HttpStatus.CREATED).body(connaissement);
    }

    /**
     * Modifier un connaissement
     */
    @PutMapping("/connaissements/{id}")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<ConnaissementDto> updateConnaissement(
            @PathVariable Long id,
            @Valid @RequestBody CreateConnaissementRequest request,
            Authentication authentication) {
        log.debug("PUT /api/declaration-marchandise/connaissements/{} - Modification connaissement", id);

        String updatedBy = authentication.getName();
        ConnaissementDto connaissement = declarationMarchandiseService.updateConnaissement(id, request, updatedBy);

        return ResponseEntity.ok(connaissement);
    }

    /**
     * Supprimer un connaissement
     */
    @DeleteMapping("/connaissements/{id}")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<Void> deleteConnaissement(@PathVariable Long id) {
        log.debug("DELETE /api/declaration-marchandise/connaissements/{} - Suppression connaissement", id);

        declarationMarchandiseService.deleteConnaissement(id);

        return ResponseEntity.noContent().build();
    }

    /**
     * Récupérer un connaissement par ID
     */
    @GetMapping("/connaissements/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<ConnaissementDto> getConnaissementById(@PathVariable Long id) {
        log.debug("GET /api/declaration-marchandise/connaissements/{} - Consultation connaissement", id);

        ConnaissementDto connaissement = declarationMarchandiseService.getConnaissementById(id);

        return ResponseEntity.ok(connaissement);
    }

    /**
     * Récupérer les connaissements d'une visite maritime
     */
    @GetMapping("/connaissements/visite/{visiteMaritimeId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<ConnaissementDto>> getConnaissementsByVisiteMaritimeId(
            @PathVariable Long visiteMaritimeId) {
        log.debug("GET /api/declaration-marchandise/connaissements/visite/{} - Récupération connaissements", visiteMaritimeId);

        List<ConnaissementDto> connaissements = declarationMarchandiseService
                .getConnaissementsByVisiteMaritimeId(visiteMaritimeId);

        return ResponseEntity.ok(connaissements);
    }

    /**
     * Récupérer les connaissements par type pour une visite maritime
     */
    @GetMapping("/connaissements/visite/{visiteMaritimeId}/type/{typeContenant}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<ConnaissementDto>> getConnaissementsByTypeContenant(
            @PathVariable Long visiteMaritimeId,
            @PathVariable TypeContenant typeContenant) {
        log.debug("GET /api/declaration-marchandise/connaissements/visite/{}/type/{} - Récupération par type",
                visiteMaritimeId, typeContenant);

        List<ConnaissementDto> connaissements = declarationMarchandiseService
                .getConnaissementsByTypeContenant(visiteMaritimeId, typeContenant);

        return ResponseEntity.ok(connaissements);
    }

    // ===== GESTION DES CONTENEURS =====

    /**
     * Créer un nouveau conteneur
     */
    @PostMapping("/conteneurs")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<ConteneurDto> createConteneur(
            @Valid @RequestBody CreateConteneurRequest request,
            Authentication authentication) {
        log.debug("POST /api/declaration-marchandise/conteneurs - Création conteneur");

        String createdBy = authentication.getName();
        ConteneurDto conteneur = declarationMarchandiseService.createConteneur(request, createdBy);

        return ResponseEntity.status(HttpStatus.CREATED).body(conteneur);
    }

    /**
     * Modifier un conteneur
     */
    @PutMapping("/conteneurs/{id}")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<ConteneurDto> updateConteneur(
            @PathVariable Long id,
            @Valid @RequestBody CreateConteneurRequest request,
            Authentication authentication) {
        log.debug("PUT /api/declaration-marchandise/conteneurs/{} - Modification conteneur", id);

        String updatedBy = authentication.getName();
        ConteneurDto conteneur = declarationMarchandiseService.updateConteneur(id, request, updatedBy);

        return ResponseEntity.ok(conteneur);
    }

    /**
     * Supprimer un conteneur
     */
    @DeleteMapping("/conteneurs/{id}")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<Void> deleteConteneur(@PathVariable Long id) {
        log.debug("DELETE /api/declaration-marchandise/conteneurs/{} - Suppression conteneur", id);

        declarationMarchandiseService.deleteConteneur(id);

        return ResponseEntity.noContent().build();
    }

    /**
     * Récupérer un conteneur par ID
     */
    @GetMapping("/conteneurs/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<ConteneurDto> getConteneurById(@PathVariable Long id) {
        log.debug("GET /api/declaration-marchandise/conteneurs/{} - Consultation conteneur", id);

        ConteneurDto conteneur = declarationMarchandiseService.getConteneurById(id);

        return ResponseEntity.ok(conteneur);
    }

    /**
     * Récupérer les conteneurs d'un connaissement
     */
    @GetMapping("/conteneurs/connaissement/{connaissementId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<ConteneurDto>> getConteneursByConnaissementId(
            @PathVariable Long connaissementId) {
        log.debug("GET /api/declaration-marchandise/conteneurs/connaissement/{} - Récupération conteneurs", connaissementId);

        List<ConteneurDto> conteneurs = declarationMarchandiseService
                .getConteneursByConnaissementId(connaissementId);

        return ResponseEntity.ok(conteneurs);
    }

    /**
     * Récupérer les conteneurs d'une visite maritime
     */
    @GetMapping("/conteneurs/visite/{visiteMaritimeId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<ConteneurDto>> getConteneursByVisiteMaritimeId(
            @PathVariable Long visiteMaritimeId) {
        log.debug("GET /api/declaration-marchandise/conteneurs/visite/{} - Récupération conteneurs par visite", visiteMaritimeId);

        List<ConteneurDto> conteneurs = declarationMarchandiseService
                .getConteneursByVisiteMaritimeId(visiteMaritimeId);

        return ResponseEntity.ok(conteneurs);
    }

    // ===== GESTION DES RORO =====

    /**
     * Créer un nouveau RoRo
     */
    @PostMapping("/roros")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<RoRoDto> createRoRo(
            @Valid @RequestBody CreateRoRoRequest request,
            Authentication authentication) {
        log.debug("POST /api/declaration-marchandise/roros - Création RoRo");

        String createdBy = authentication.getName();
        RoRoDto roRo = declarationMarchandiseService.createRoRo(request, createdBy);

        return ResponseEntity.status(HttpStatus.CREATED).body(roRo);
    }

    /**
     * Modifier un RoRo
     */
    @PutMapping("/roros/{id}")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<RoRoDto> updateRoRo(
            @PathVariable Long id,
            @Valid @RequestBody CreateRoRoRequest request,
            Authentication authentication) {
        log.debug("PUT /api/declaration-marchandise/roros/{} - Modification RoRo", id);

        String updatedBy = authentication.getName();
        RoRoDto roRo = declarationMarchandiseService.updateRoRo(id, request, updatedBy);

        return ResponseEntity.ok(roRo);
    }

    /**
     * Supprimer un RoRo
     */
    @DeleteMapping("/roros/{id}")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<Void> deleteRoRo(@PathVariable Long id) {
        log.debug("DELETE /api/declaration-marchandise/roros/{} - Suppression RoRo", id);

        declarationMarchandiseService.deleteRoRo(id);

        return ResponseEntity.noContent().build();
    }

    /**
     * Récupérer un RoRo par ID
     */
    @GetMapping("/roros/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<RoRoDto> getRoRoById(@PathVariable Long id) {
        log.debug("GET /api/declaration-marchandise/roros/{} - Consultation RoRo", id);

        RoRoDto roRo = declarationMarchandiseService.getRoRoById(id);

        return ResponseEntity.ok(roRo);
    }

    /**
     * Récupérer les RoRos d'un connaissement
     */
    @GetMapping("/roros/connaissement/{connaissementId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<RoRoDto>> getRoRosByConnaissementId(
            @PathVariable Long connaissementId) {
        log.debug("GET /api/declaration-marchandise/roros/connaissement/{} - Récupération RoRos", connaissementId);

        List<RoRoDto> roRos = declarationMarchandiseService
                .getRoRosByConnaissementId(connaissementId);

        return ResponseEntity.ok(roRos);
    }

    /**
     * Récupérer les RoRos d'une visite maritime
     */
    @GetMapping("/roros/visite/{visiteMaritimeId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<RoRoDto>> getRoRosByVisiteMaritimeId(
            @PathVariable Long visiteMaritimeId) {
        log.debug("GET /api/declaration-marchandise/roros/visite/{} - Récupération RoRos par visite", visiteMaritimeId);

        List<RoRoDto> roRos = declarationMarchandiseService
                .getRoRosByVisiteMaritimeId(visiteMaritimeId);

        return ResponseEntity.ok(roRos);
    }

    // ===== GESTION DES MARCHANDISES DIVERSES =====

    /**
     * Créer une nouvelle marchandise diverse
     */
    @PostMapping("/marchandises-diverses")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<DiversDto> createDivers(
            @Valid @RequestBody CreateDiversRequest request,
            Authentication authentication) {
        log.debug("POST /api/declaration-marchandise/marchandises-diverses - Création marchandise diverse");

        String createdBy = authentication.getName();
        DiversDto divers = declarationMarchandiseService.createDivers(request, createdBy);

        return ResponseEntity.status(HttpStatus.CREATED).body(divers);
    }

    /**
     * Modifier une marchandise diverse
     */
    @PutMapping("/marchandises-diverses/{id}")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<DiversDto> updateDivers(
            @PathVariable Long id,
            @Valid @RequestBody CreateDiversRequest request,
            Authentication authentication) {
        log.debug("PUT /api/declaration-marchandise/marchandises-diverses/{} - Modification marchandise diverse", id);

        String updatedBy = authentication.getName();
        DiversDto divers = declarationMarchandiseService.updateDivers(id, request, updatedBy);

        return ResponseEntity.ok(divers);
    }

    /**
     * Supprimer une marchandise diverse
     */
    @DeleteMapping("/marchandises-diverses/{id}")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<Void> deleteDivers(@PathVariable Long id) {
        log.debug("DELETE /api/declaration-marchandise/marchandises-diverses/{} - Suppression marchandise diverse", id);

        declarationMarchandiseService.deleteDivers(id);

        return ResponseEntity.noContent().build();
    }

    /**
     * Récupérer une marchandise diverse par ID
     */
    @GetMapping("/marchandises-diverses/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<DiversDto> getDiversById(@PathVariable Long id) {
        log.debug("GET /api/declaration-marchandise/marchandises-diverses/{} - Consultation marchandise diverse", id);

        DiversDto divers = declarationMarchandiseService.getDiversById(id);

        return ResponseEntity.ok(divers);
    }

    /**
     * Récupérer les marchandises diverses d'un connaissement
     */
    @GetMapping("/marchandises-diverses/connaissement/{connaissementId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<DiversDto>> getDiversByConnaissementId(
            @PathVariable Long connaissementId) {
        log.debug("GET /api/declaration-marchandise/marchandises-diverses/connaissement/{} - Récupération marchandises diverses", connaissementId);

        List<DiversDto> diversList = declarationMarchandiseService
                .getDiversByConnaissementId(connaissementId);

        return ResponseEntity.ok(diversList);
    }

    /**
     * Récupérer les marchandises diverses d'une visite maritime
     */
    @GetMapping("/marchandises-diverses/visite/{visiteMaritimeId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<DiversDto>> getDiversByVisiteMaritimeId(
            @PathVariable Long visiteMaritimeId) {
        log.debug("GET /api/declaration-marchandise/marchandises-diverses/visite/{} - Récupération marchandises diverses par visite", visiteMaritimeId);

        List<DiversDto> diversList = declarationMarchandiseService
                .getDiversByVisiteMaritimeId(visiteMaritimeId);

        return ResponseEntity.ok(diversList);
    }

    // ===== ENDPOINTS UTILITAIRES =====

    /**
     * Récupérer les types de contenants disponibles
     */
    @GetMapping("/reference/types-contenant")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<Map<String, Object>> getTypesContenant() {
        log.debug("GET /api/declaration-marchandise/reference/types-contenant");

        Map<String, Object> response = new HashMap<>();
        response.put("typesContenant", Arrays.asList(TypeContenant.values()));
        response.put("descriptions", Map.of(
                "CONTENEUR", TypeContenant.CONTENEUR.getDescription(),
                "RORO", TypeContenant.RORO.getDescription(),
                "DIVERS", TypeContenant.DIVERS.getDescription()
        ));

        return ResponseEntity.ok(response);
    }

    /**
     * Récupérer les codes QuodISO disponibles
     */
    @GetMapping("/reference/quod-iso")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<Map<String, Object>> getQuodISO() {
        log.debug("GET /api/declaration-marchandise/reference/quod-iso");

        Map<String, Object> response = new HashMap<>();
        response.put("quodISOs", Arrays.asList(QuodISO.values()));
        response.put("descriptions", Map.of(
                "DRY_20_STANDARD", QuodISO.DRY_20_STANDARD.getDescription(),
                "REEFER_20_STANDARD", QuodISO.REEFER_20_STANDARD.getDescription(),
                "DRY_40_STANDARD", QuodISO.DRY_40_STANDARD.getDescription(),
                "REEFER_40_STANDARD", QuodISO.REEFER_40_STANDARD.getDescription(),
                "DRY_40_HIGH", QuodISO.DRY_40_HIGH.getDescription(),
                "OPEN_TOP_20", QuodISO.OPEN_TOP_20.getDescription(),
                "OPEN_TOP_40", QuodISO.OPEN_TOP_40.getDescription()
        ));

        return ResponseEntity.ok(response);
    }

    /**
     * Récupérer les marques distinctes de véhicules RoRo
     */
    @GetMapping("/reference/marques")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<String>> getDistinctMarques() {
        log.debug("GET /api/declaration-marchandise/reference/marques");

        List<String> marques = declarationMarchandiseService.getDistinctMarques();

        return ResponseEntity.ok(marques);
    }

    /**
     * Récupérer les modèles pour une marque donnée
     */
    @GetMapping("/reference/marques/{marque}/modeles")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<String>> getDistinctModelesByMarque(@PathVariable String marque) {
        log.debug("GET /api/declaration-marchandise/reference/marques/{}/modeles", marque);

        List<String> modeles = declarationMarchandiseService.getDistinctModelesByMarque(marque);

        return ResponseEntity.ok(modeles);
    }

    /**
     * Récupérer les codes marchandise distincts
     */
    @GetMapping("/reference/codes-marchandise")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<String>> getDistinctCodesMarchandise() {
        log.debug("GET /api/declaration-marchandise/reference/codes-marchandise");

        List<String> codes = declarationMarchandiseService.getDistinctCodesMarchandise();

        return ResponseEntity.ok(codes);
    }
}