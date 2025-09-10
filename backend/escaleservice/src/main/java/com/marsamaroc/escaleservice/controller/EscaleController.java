package com.marsamaroc.escaleservice.controller;

import com.marsamaroc.escaleservice.dto.*;
import com.marsamaroc.escaleservice.enums.StatutEscale;
import com.marsamaroc.escaleservice.service.EscaleService;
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
import java.util.List;

@RestController
@RequestMapping("/api/escales")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "*")
public class EscaleController {

    private final EscaleService escaleService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<EscaleDto>> getAllEscales() {
        log.debug("GET /api/escales - Récupération de toutes les escales");
        List<EscaleDto> escales = escaleService.getAllEscales();
        return ResponseEntity.ok(escales);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<EscaleDto> getEscaleById(@PathVariable Long id) {
        log.debug("GET /api/escales/{} - Récupération de l'escale", id);
        EscaleDto escale = escaleService.getEscaleById(id);
        return ResponseEntity.ok(escale);
    }

    @GetMapping("/numero/{numero}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<EscaleDto> getEscaleByNumero(@PathVariable String numero) {
        log.debug("GET /api/escales/numero/{} - Récupération de l'escale par numéro", numero);
        EscaleDto escale = escaleService.getEscaleByNumero(numero);
        return ResponseEntity.ok(escale);
    }

    @GetMapping("/statut/{statut}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<EscaleDto>> getEscalesByStatut(@PathVariable StatutEscale statut) {
        log.debug("GET /api/escales/statut/{} - Récupération des escales par statut", statut);
        List<EscaleDto> escales = escaleService.getEscalesByStatut(statut);
        return ResponseEntity.ok(escales);
    }

    @GetMapping("/navire/{navireId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<EscaleDto>> getEscalesByNavire(@PathVariable Long navireId) {
        log.debug("GET /api/escales/navire/{} - Récupération des escales du navire", navireId);
        List<EscaleDto> escales = escaleService.getEscalesByNavire(navireId);
        return ResponseEntity.ok(escales);
    }

    @GetMapping("/terminal/{terminalId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<EscaleDto>> getEscalesByTerminal(@PathVariable Long terminalId) {
        log.debug("GET /api/escales/terminal/{} - Récupération des escales du terminal", terminalId);
        List<EscaleDto> escales = escaleService.getEscalesByTerminal(terminalId);
        return ResponseEntity.ok(escales);
    }

    @GetMapping("/date-range")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<EscaleDto>> getEscalesByDateRange(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime debut,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime fin) {
        log.debug("GET /api/escales/date-range - Récupération des escales entre {} et {}", debut, fin);
        List<EscaleDto> escales = escaleService.getEscalesByDateRange(debut, fin);
        return ResponseEntity.ok(escales);
    }

    @GetMapping("/statistics")
    @PreAuthorize("hasAnyRole('ADMIN', 'ADMINISTRATOR')")
    public ResponseEntity<EscaleStatisticsDto> getStatistics() {
        log.debug("GET /api/escales/statistics - Récupération des statistiques");
        EscaleStatisticsDto statistics = escaleService.getStatistics();
        return ResponseEntity.ok(statistics);
    }

    @PostMapping
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<EscaleDto> createEscale(
            @Valid @RequestBody CreateEscaleRequest request,
            Authentication authentication) {
        log.debug("POST /api/escales - Création d'une nouvelle escale");
        String createdBy = authentication.getName();
        EscaleDto createdEscale = escaleService.createEscale(request, createdBy);
        return ResponseEntity.status(HttpStatus.CREATED).body(createdEscale);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<EscaleDto> updateEscale(
            @PathVariable Long id,
            @Valid @RequestBody UpdateEscaleRequest request,
            Authentication authentication) {
        log.debug("PUT /api/escales/{} - Mise à jour de l'escale", id);
        String updatedBy = authentication.getName();
        EscaleDto updatedEscale = escaleService.updateEscale(id, request, updatedBy);
        return ResponseEntity.ok(updatedEscale);
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<EscaleDto> changeStatus(
            @PathVariable Long id,
            @Valid @RequestBody ChangeStatusRequest request,
            Authentication authentication) {
        log.debug("PATCH /api/escales/{}/status - Changement de statut", id);
        String updatedBy = authentication.getName();
        EscaleDto updatedEscale = escaleService.changeStatus(id, request, updatedBy);
        return ResponseEntity.ok(updatedEscale);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<Void> deleteEscale(@PathVariable Long id) {
        log.debug("DELETE /api/escales/{} - Suppression de l'escale", id);
        escaleService.deleteEscale(id);
        return ResponseEntity.noContent().build();
    }
}