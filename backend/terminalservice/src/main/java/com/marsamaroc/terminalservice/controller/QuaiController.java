package com.marsamaroc.terminalservice.controller;

import com.marsamaroc.terminalservice.dto.quai.CreateQuaiRequest;
import com.marsamaroc.terminalservice.dto.quai.QuaiDto;
import com.marsamaroc.terminalservice.dto.quai.UpdateQuaiRequest;
import com.marsamaroc.terminalservice.service.QuaiService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Contrôleur REST pour la gestion des quais
 */
@RestController
@RequestMapping("/api/quais")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "*")
public class QuaiController {

    private final QuaiService quaiService;

    /**
     * Récupère tous les quais
     */
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'OPERATOR')")
    public ResponseEntity<List<QuaiDto>> getAllQuais() {
        log.debug("GET /api/quais - Récupération de tous les quais");
        List<QuaiDto> quais = quaiService.getAllQuais();
        return ResponseEntity.ok(quais);
    }

    /**
     * Récupère un quai par son ID
     */
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'OPERATOR')")
    public ResponseEntity<QuaiDto> getQuaiById(@PathVariable Long id) {
        log.debug("GET /api/quais/{} - Récupération du quai", id);
        QuaiDto quai = quaiService.getQuaiById(id);
        return ResponseEntity.ok(quai);
    }

    /**
     * Met à jour un quai existant
     */
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<QuaiDto> updateQuai(
            @PathVariable Long id,
            @Valid @RequestBody UpdateQuaiRequest request) {
        log.debug("PUT /api/quais/{} - Mise à jour du quai", id);
        QuaiDto updatedQuai = quaiService.updateQuai(id, request);
        return ResponseEntity.ok(updatedQuai);
    }

    /**
     * Supprime un quai
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<Void> deleteQuai(@PathVariable Long id) {
        log.debug("DELETE /api/quais/{} - Suppression du quai", id);
        quaiService.deleteQuai(id);
        return ResponseEntity.noContent().build();
    }
}
