package com.marsamaroc.marchandiseservice.controller;

import com.marsamaroc.marchandiseservice.dto.CargoTypeDto;
import com.marsamaroc.marchandiseservice.dto.CreateCargoTypeRequest;
import com.marsamaroc.marchandiseservice.dto.UpdateCargoTypeRequest;
import com.marsamaroc.marchandiseservice.enums.CargoTypeCode;
import com.marsamaroc.marchandiseservice.service.CargoTypeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/cargo-types")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "*")
public class CargoTypeController {

    private final CargoTypeService cargoTypeService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'OPERATOR')")
    public ResponseEntity<List<CargoTypeDto>> getAllCargoTypes() {
        log.debug("GET /api/cargo-types - Récupération de tous les types de marchandises");
        List<CargoTypeDto> cargoTypes = cargoTypeService.getAllCargoTypes();
        return ResponseEntity.ok(cargoTypes);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'OPERATOR')")
    public ResponseEntity<CargoTypeDto> getCargoTypeById(@PathVariable Long id) {
        log.debug("GET /api/cargo-types/{} - Récupération du type de marchandise", id);
        CargoTypeDto cargoType = cargoTypeService.getCargoTypeById(id);
        return ResponseEntity.ok(cargoType);
    }
    @GetMapping("/stats")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'OPERATOR')")
    public ResponseEntity<Map<String, Object>> getCargoTypeStats() {
        log.debug("GET /api/cargo-types/stats - Récupération des statistiques des types de cargo");

        long total = cargoTypeService.countCargoTypes();  // Assume you add this method to CargoTypeService to count all types

        Map<String, Long> byCode = cargoTypeService.getStatsByCode();  // Assume you add this to CargoTypeService to count per code

        Map<String, Object> stats = Map.of(
                "total", total,
                "byCode", byCode,
                "timestamp", java.time.LocalDateTime.now()
        );

        return ResponseEntity.ok(stats);
    }

    // Nouvelle méthode avec String au lieu d'enum
    @GetMapping("/code/{code}")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'OPERATOR')")
    public ResponseEntity<CargoTypeDto> getCargoTypeByCode(@PathVariable String code) {
        log.debug("GET /api/cargo-types/code/{} - Récupération du type de marchandise par code", code);
        CargoTypeDto cargoType = cargoTypeService.getCargoTypeByCode(code);
        return ResponseEntity.ok(cargoType);
    }

    @PostMapping
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<CargoTypeDto> createCargoType(
            @Valid @RequestBody CreateCargoTypeRequest request,
            Authentication authentication) {
        log.debug("POST /api/cargo-types - Création d'un nouveau type de marchandise");
        String createdBy = authentication.getName();
        CargoTypeDto createdCargoType = cargoTypeService.createCargoType(request, createdBy);
        return ResponseEntity.status(HttpStatus.CREATED).body(createdCargoType);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<CargoTypeDto> updateCargoType(
            @PathVariable Long id,
            @Valid @RequestBody UpdateCargoTypeRequest request,
            Authentication authentication) {
        log.debug("PUT /api/cargo-types/{} - Mise à jour du type de marchandise", id);
        String updatedBy = authentication.getName();
        CargoTypeDto updatedCargoType = cargoTypeService.updateCargoType(id, request, updatedBy);
        return ResponseEntity.ok(updatedCargoType);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<Void> deleteCargoType(@PathVariable Long id) {
        log.debug("DELETE /api/cargo-types/{} - Suppression du type de marchandise", id);
        cargoTypeService.deleteCargoType(id);
        return ResponseEntity.noContent().build();
    }

    // Nouvelle méthode pour vérifier l'existence d'un code
    @GetMapping("/code/{code}/exists")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<Boolean> checkCodeExists(
            @PathVariable String code,
            @RequestParam(required = false) Long excludeId) {
        log.debug("GET /api/cargo-types/code/{}/exists - Vérification existence du code", code);
        boolean exists = cargoTypeService.checkCodeExists(code, excludeId);
        return ResponseEntity.ok(exists);
    }
}