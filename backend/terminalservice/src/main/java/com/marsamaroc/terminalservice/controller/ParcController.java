package com.marsamaroc.terminalservice.controller;

import com.marsamaroc.terminalservice.dto.parc.CreateParcRequest;
import com.marsamaroc.terminalservice.dto.parc.ParcDto;
import com.marsamaroc.terminalservice.dto.parc.UpdateParcRequest;
import com.marsamaroc.terminalservice.service.ParcService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Contrôleur REST pour la gestion des parcs
 */
@RestController
@RequestMapping("/api/parcs")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "*")
public class ParcController {

    private final ParcService parcService;

    /**
     * Récupère tous les parcs
     */
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'OPERATOR')")
    public ResponseEntity<List<ParcDto>> getAllParcs() {
        log.debug("GET /api/parcs - Récupération de tous les parcs");
        List<ParcDto> parcs = parcService.getAllParcs();
        return ResponseEntity.ok(parcs);
    }

    /**
     * Récupère tous les parcs d'un quai
     */
    @GetMapping("/quai/{quaiId}")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'OPERATOR')")
    public ResponseEntity<List<ParcDto>> getParcsByQuaiId(@PathVariable Long quaiId) {
        log.debug("GET /api/parcs/quai/{} - Récupération des parcs du quai", quaiId);
        List<ParcDto> parcs = parcService.getParcsByQuaiId(quaiId);
        return ResponseEntity.ok(parcs);
    }

    /**
     * Récupère tous les parcs d'un terminal
     */
    @GetMapping("/terminal/{terminalId}")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'OPERATOR')")
    public ResponseEntity<List<ParcDto>> getParcsByTerminalId(@PathVariable Long terminalId) {
        log.debug("GET /api/parcs/terminal/{} - Récupération des parcs du terminal", terminalId);
        List<ParcDto> parcs = parcService.getParcsByTerminalId(terminalId);
        return ResponseEntity.ok(parcs);
    }

    /**
     * Récupère un parc par son ID
     */
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'OPERATOR')")
    public ResponseEntity<ParcDto> getParcById(@PathVariable Long id) {
        log.debug("GET /api/parcs/{} - Récupération du parc", id);
        ParcDto parc = parcService.getParcById(id);
        return ResponseEntity.ok(parc);
    }

    /**
     * Crée un nouveau parc dans un quai
     * ✅ UNE SEULE MÉTHODE POST
     */
    @PostMapping("/quai/{quaiId}")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<ParcDto> createParc(
            @PathVariable Long quaiId,
            @Valid @RequestBody CreateParcRequest request) {
        log.debug("POST /api/parcs/quai/{} - Création d'un nouveau parc", quaiId);
        ParcDto createdParc = parcService.createParc(quaiId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(createdParc);
    }

    /**
     * Met à jour un parc existant
     */
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<ParcDto> updateParc(
            @PathVariable Long id,
            @Valid @RequestBody UpdateParcRequest request) {
        log.debug("PUT /api/parcs/{} - Mise à jour du parc", id);
        ParcDto updatedParc = parcService.updateParc(id, request);
        return ResponseEntity.ok(updatedParc);
    }

    /**
     * Supprime un parc
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<Void> deleteParc(@PathVariable Long id) {
        log.debug("DELETE /api/parcs/{} - Suppression du parc", id);
        parcService.deleteParc(id);
        return ResponseEntity.noContent().build();
    }
}