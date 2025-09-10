package com.marsamaroc.terminalservice.controller;

import com.marsamaroc.terminalservice.dto.CargoTypeDto;
import com.marsamaroc.terminalservice.dto.CreateTerminalRequest;
import com.marsamaroc.terminalservice.dto.TerminalDto;
import com.marsamaroc.terminalservice.dto.UpdateTerminalRequest;
import com.marsamaroc.terminalservice.dto.parc.CreateParcRequest;
import com.marsamaroc.terminalservice.dto.parc.ParcDto;
import com.marsamaroc.terminalservice.dto.quai.CreateQuaiRequest;
import com.marsamaroc.terminalservice.dto.quai.QuaiDto;
import com.marsamaroc.terminalservice.enums.CargoTypeCode;
import com.marsamaroc.terminalservice.service.ParcService;
import com.marsamaroc.terminalservice.service.QuaiService;
import com.marsamaroc.terminalservice.service.TerminalService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/terminals")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "*")
public class TerminalController {

    private final TerminalService terminalService;
    private final QuaiService quaiService;  // ← AJOUTER
    private final ParcService parcService;  // ← AJOUTER
    // 🔥 LECTURE - Accessible aux ADMINISTRATOR et OPERATOR
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'OPERATOR')")
    public ResponseEntity<List<TerminalDto>> getAllTerminals() {
        log.debug("GET /api/terminals - Récupération de tous les terminaux");
        List<TerminalDto> terminals = terminalService.getAllTerminals();
        return ResponseEntity.ok(terminals);
    }
    @GetMapping("/{terminalId}/quais")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'OPERATOR')")
    public ResponseEntity<List<QuaiDto>> getQuaisByTerminalId(@PathVariable Long terminalId) {
        log.debug("GET /api/terminals/{}/quais - Récupération des quais du terminal", terminalId);
        List<QuaiDto> quais = quaiService.getQuaisByTerminalId(terminalId);
        return ResponseEntity.ok(quais);
    }
    @GetMapping("/{terminalId}/quais/{code}")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'OPERATOR')")
    public ResponseEntity<QuaiDto> getQuaiByTerminalIdAndCode(
            @PathVariable Long terminalId,
            @PathVariable String code) {
        log.debug("GET /api/terminals/{}/quais/{} - Récupération du quai", terminalId, code);
        QuaiDto quai = quaiService.getQuaiByTerminalIdAndCode(terminalId, code);
        return ResponseEntity.ok(quai);
    }
    @PostMapping("/{terminalId}/quais")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<QuaiDto> createQuai(
            @PathVariable Long terminalId,
            @Valid @RequestBody CreateQuaiRequest request) {
        log.debug("POST /api/terminals/{}/quais - Création d'un quai dans le terminal", terminalId);
        QuaiDto createdQuai = quaiService.createQuai(terminalId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(createdQuai);
    }
    @GetMapping("/{terminalId}/quais/stats")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'OPERATOR')")
    public ResponseEntity<Map<String, Object>> getQuaisStatsByTerminal(@PathVariable Long terminalId) {
        log.debug("GET /api/terminals/{}/quais/stats - Statistiques des quais", terminalId);
        List<QuaiDto> quais = quaiService.getQuaisByTerminalId(terminalId);

        Map<String, Object> stats = Map.of(
                "terminalId", terminalId,
                "totalQuais", quais.size(),
                "totalParcs", quais.stream().mapToInt(QuaiDto::getNombreParcs).sum(),
                "timestamp", LocalDateTime.now()
        );

        return ResponseEntity.ok(stats);
    }
    @GetMapping("/{terminalId}/parcs")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'OPERATOR')")
    public ResponseEntity<List<ParcDto>> getParcsByTerminalId(@PathVariable Long terminalId) {
        log.debug("GET /api/terminals/{}/parcs - Récupération des parcs du terminal", terminalId);
        List<ParcDto> parcs = parcService.getParcsByTerminalId(terminalId);
        return ResponseEntity.ok(parcs);
    }
    @GetMapping("/{terminalId}/parcs/stats")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'OPERATOR')")
    public ResponseEntity<Map<String, Object>> getParcsStatsByTerminal(@PathVariable Long terminalId) {
        log.debug("GET /api/terminals/{}/parcs/stats - Statistiques des parcs", terminalId);
        List<ParcDto> parcs = parcService.getParcsByTerminalId(terminalId);

        Map<String, Object> stats = Map.of(
                "terminalId", terminalId,
                "totalParcs", parcs.size(),
                "timestamp", LocalDateTime.now()
        );

        return ResponseEntity.ok(stats);
    }
    @GetMapping("/{terminalId}/quais/{quaiId}/parcs")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'OPERATOR')")
    public ResponseEntity<List<ParcDto>> getParcsByQuaiId(
            @PathVariable Long terminalId,
            @PathVariable Long quaiId) {
        log.debug("GET /api/terminals/{}/quais/{}/parcs - Récupération des parcs du quai", terminalId, quaiId);
        List<ParcDto> parcs = parcService.getParcsByQuaiId(quaiId);
        return ResponseEntity.ok(parcs);
    }
    @GetMapping("/{terminalId}/quais/{quaiId}/parcs/{code}")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'OPERATOR')")
    public ResponseEntity<ParcDto> getParcByQuaiIdAndCode(
            @PathVariable Long terminalId,
            @PathVariable Long quaiId,
            @PathVariable String code) {
        log.debug("GET /api/terminals/{}/quais/{}/parcs/{} - Récupération du parc", terminalId, quaiId, code);
        ParcDto parc = parcService.getParcByQuaiIdAndCode(quaiId, code);
        return ResponseEntity.ok(parc);
    }
    @PostMapping("/{terminalId}/quais/{quaiId}/parcs")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<ParcDto> createParc(
            @PathVariable Long terminalId,
            @PathVariable Long quaiId,
            @Valid @RequestBody CreateParcRequest request) {
        log.debug("POST /api/terminals/{}/quais/{}/parcs - Création d'un parc", terminalId, quaiId);
        ParcDto createdParc = parcService.createParc(quaiId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(createdParc);
    }
    @GetMapping("/{terminalId}/hierarchy")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'OPERATOR')")
    public ResponseEntity<Map<String, Object>> getTerminalHierarchy(@PathVariable Long terminalId) {
        log.debug("GET /api/terminals/{}/hierarchy - Hiérarchie complète du terminal", terminalId);

        TerminalDto terminal = terminalService.getTerminalById(terminalId);
        List<QuaiDto> quais = quaiService.getQuaisByTerminalId(terminalId);
        List<ParcDto> parcs = parcService.getParcsByTerminalId(terminalId);

        Map<String, Object> hierarchy = Map.of(
                "terminal", terminal,
                "quais", quais,
                "parcs", parcs,
                "summary", Map.of(
                        "totalQuais", quais.size(),
                        "totalParcs", parcs.size()
                ),
                "timestamp", LocalDateTime.now()
        );

        return ResponseEntity.ok(hierarchy);
    }
    @GetMapping("/{terminalId}/structure")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'OPERATOR')")
    public ResponseEntity<Map<String, Object>> getTerminalStructure(@PathVariable Long terminalId) {
        log.debug("GET /api/terminals/{}/structure - Structure détaillée du terminal", terminalId);

        TerminalDto terminal = terminalService.getTerminalById(terminalId);
        List<QuaiDto> quais = quaiService.getQuaisByTerminalId(terminalId);

        // Organiser les parcs par quai
        Map<Long, List<ParcDto>> parcsByQuai = quais.stream()
                .collect(Collectors.toMap(
                        QuaiDto::getId,
                        quai -> parcService.getParcsByQuaiId(quai.getId())
                ));

        Map<String, Object> structure = Map.of(
                "terminal", terminal,
                "quaisWithParcs", quais.stream().map(quai -> {
                    Map<String, Object> quaiWithParcs = new HashMap<>();
                    quaiWithParcs.put("quai", quai);
                    quaiWithParcs.put("parcs", parcsByQuai.get(quai.getId()));
                    return quaiWithParcs;
                }).collect(Collectors.toList()),
                "summary", Map.of(
                        "totalQuais", quais.size(),
                        "totalParcs", parcsByQuai.values().stream().mapToInt(List::size).sum()
                ),
                "timestamp", LocalDateTime.now()
        );

        return ResponseEntity.ok(structure);
    }



    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'OPERATOR')")
    public ResponseEntity<TerminalDto> getTerminalById(@PathVariable Long id) {
        log.debug("GET /api/terminals/{} - Récupération du terminal", id);
        TerminalDto terminal = terminalService.getTerminalById(id);
        return ResponseEntity.ok(terminal);
    }

    @GetMapping("/code/{code}")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'OPERATOR')")
    public ResponseEntity<TerminalDto> getTerminalByCode(@PathVariable String code) {
        log.debug("GET /api/terminals/code/{} - Récupération du terminal par code", code);
        TerminalDto terminal = terminalService.getTerminalByCode(code);
        return ResponseEntity.ok(terminal);
    }

    @GetMapping("/port/{portId}")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'OPERATOR')")
    public ResponseEntity<List<TerminalDto>> getTerminalsByPortId(@PathVariable Long portId) {
        log.debug("GET /api/terminals/port/{} - Récupération des terminaux du port", portId);
        List<TerminalDto> terminals = terminalService.getTerminalsByPortId(portId);
        return ResponseEntity.ok(terminals);
    }

    @GetMapping("/cargo-type/{cargoType}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<TerminalDto>> getTerminalsByCargoType(@PathVariable String cargoType) {
        log.debug("GET /api/terminals/cargo-type/{} - Récupération des terminaux par type", cargoType);
        List<TerminalDto> terminals = terminalService.getTerminalsByCargoType(cargoType);
        return ResponseEntity.ok(terminals);
    }
    @GetMapping("/cargo-types")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<CargoTypeDto>> getAvailableCargoTypes() {
        log.debug("GET /api/terminals/cargo-types - Récupération des types de cargo disponibles");
        List<CargoTypeDto> cargoTypes = terminalService.getAvailableCargoTypes();
        return ResponseEntity.ok(cargoTypes);
    }

    @GetMapping("/port/{portId}/cargo-type/{cargoType}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'ADMINISTRATOR')")
    public ResponseEntity<List<TerminalDto>> getTerminalsByPortAndCargoType(
            @PathVariable Long portId,
            @PathVariable String cargoType) {
        log.debug("GET /api/terminals/port/{}/cargo-type/{} - Récupération des terminaux", portId, cargoType);
        List<TerminalDto> terminals = terminalService.getTerminalsByPortAndCargoType(portId, cargoType);
        return ResponseEntity.ok(terminals);
    }
    // 🔥 ÉCRITURE - Accessible uniquement aux ADMINISTRATOR
    @PostMapping
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<TerminalDto> createTerminal(
            @Valid @RequestBody CreateTerminalRequest request,
            Authentication authentication) {
        log.debug("POST /api/terminals - Création d'un nouveau terminal par {}", authentication.getName());
        String createdBy = authentication.getName();
        TerminalDto createdTerminal = terminalService.createTerminal(request, createdBy);
        return ResponseEntity.status(HttpStatus.CREATED).body(createdTerminal);
    }

    @GetMapping("/code/{code}/exists")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<Boolean> checkCodeExists(
            @PathVariable String code,
            @RequestParam(required = false) Long excludeId) {
        log.debug("GET /api/terminals/code/{}/exists - Vérification existence du code", code);
        boolean exists = terminalService.checkCodeExists(code, excludeId);
        return ResponseEntity.ok(exists);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<TerminalDto> updateTerminal(
            @PathVariable Long id,
            @Valid @RequestBody UpdateTerminalRequest request,
            Authentication authentication) {
        log.debug("PUT /api/terminals/{} - Mise à jour du terminal par {}", id, authentication.getName());
        String updatedBy = authentication.getName();
        TerminalDto updatedTerminal = terminalService.updateTerminal(id, request, updatedBy);
        return ResponseEntity.ok(updatedTerminal);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<Void> deleteTerminal(@PathVariable Long id, Authentication authentication) {
        log.debug("DELETE /api/terminals/{} - Suppression du terminal par {}", id, authentication.getName());
        terminalService.deleteTerminal(id);
        return ResponseEntity.noContent().build();
    }
// Ajoutez cet endpoint dans votre TerminalController existant

    /**
     * Récupérer les statistiques globales des terminaux
     */
    @GetMapping("/stats")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'OPERATOR')")
    public ResponseEntity<Map<String, Object>> getTerminalStats() {
        log.debug("GET /api/terminals/stats - Récupération des statistiques des terminaux");

        try {
            // Récupérer tous les terminaux
            List<TerminalDto> allTerminals = terminalService.getAllTerminals();

            // Calculer les statistiques par type de cargo
            Map<String, Long> terminalsByCargoType = allTerminals.stream()
                    .collect(Collectors.groupingBy(
                            TerminalDto::getCargoTypeCode,
                            Collectors.counting()
                    ));

            // Récupérer les statistiques des quais et parcs
            int totalQuais = 0;
            int totalParcs = 0;

            for (TerminalDto terminal : allTerminals) {
                List<QuaiDto> quais = quaiService.getQuaisByTerminalId(terminal.getId());
                totalQuais += quais.size();

                List<ParcDto> parcs = parcService.getParcsByTerminalId(terminal.getId());
                totalParcs += parcs.size();
            }

            // Construire la réponse avec toutes les statistiques
            Map<String, Object> stats = new HashMap<>();
            stats.put("totalTerminals", allTerminals.size());
            stats.put("activeTerminals", allTerminals.size()); // Supposons que tous sont actifs
            stats.put("totalQuais", totalQuais);
            stats.put("totalParcs", totalParcs);
            stats.put("terminalsByCargoType", terminalsByCargoType);
            stats.put("averageQuaisPerTerminal", allTerminals.isEmpty() ? 0.0 : (double) totalQuais / allTerminals.size());
            stats.put("averageParcsPerTerminal", allTerminals.isEmpty() ? 0.0 : (double) totalParcs / allTerminals.size());
            stats.put("utilizationRate", calculateUtilizationRate(allTerminals));
            stats.put("timestamp", LocalDateTime.now());

            return ResponseEntity.ok(stats);

        } catch (Exception e) {
            log.error("Erreur lors de la récupération des statistiques des terminaux", e);

            // Retourner des statistiques par défaut en cas d'erreur
            Map<String, Object> defaultStats = new HashMap<>();
            defaultStats.put("totalTerminals", 0);
            defaultStats.put("activeTerminals", 0);
            defaultStats.put("totalQuais", 0);
            defaultStats.put("totalParcs", 0);
            defaultStats.put("terminalsByCargoType", new HashMap<>());
            defaultStats.put("averageQuaisPerTerminal", 0.0);
            defaultStats.put("averageParcsPerTerminal", 0.0);
            defaultStats.put("utilizationRate", 0.0);
            defaultStats.put("timestamp", LocalDateTime.now());
            defaultStats.put("error", "Erreur lors du calcul des statistiques");

            return ResponseEntity.ok(defaultStats);
        }
    }

    /**
     * Méthode helper pour calculer le taux d'utilisation
     */
    private double calculateUtilizationRate(List<TerminalDto> terminals) {
        if (terminals.isEmpty()) {
            return 0.0;
        }

        // Calcul simple basé sur la capacité vs utilisation
        // Vous pouvez adapter cette logique selon vos besoins métier
        long totalCapacity = terminals.stream()
                .mapToLong(t -> t.getCapaciteMaximale() != null ? t.getCapaciteMaximale() : 1000)
                .sum();

        // Simulation d'une utilisation (à remplacer par vos vraies données)
        long currentUsage = (long) (totalCapacity * 0.75); // 75% d'utilisation simulée

        return totalCapacity > 0 ? (double) currentUsage / totalCapacity * 100 : 0.0;
    }
}