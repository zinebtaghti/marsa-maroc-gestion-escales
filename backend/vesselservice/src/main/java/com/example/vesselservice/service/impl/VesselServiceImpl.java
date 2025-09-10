package com.example.vesselservice.service.impl;

import com.example.vesselservice.dto.CreateVesselRequest;
import com.example.vesselservice.dto.VesselDto;
import com.example.vesselservice.dto.UpdateVesselRequest;
import com.example.vesselservice.entity.Vessel;
import com.example.vesselservice.exception.VesselNotFoundException;
import com.example.vesselservice.repository.VesselRepository;
import com.example.vesselservice.service.VesselService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Implémentation du service de gestion des navires
 *
 * Cette classe contient la logique métier pour la gestion des navires,
 * incluant les opérations CRUD, la validation et la traçabilité
 */
@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class VesselServiceImpl implements VesselService {

    private final VesselRepository vesselRepository;

    @Override
    @Transactional(readOnly = true)
    public List<VesselDto> getAllVessels() {
        log.info("Récupération de tous les navires");

        List<Vessel> vessels = vesselRepository.findAllByOrderByNameAsc();
        log.debug("Nombre de navires trouvés: {}", vessels.size());

        return vessels.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public VesselDto getVesselById(Long id) {
        log.info("Récupération du navire avec l'ID: {}", id);

        if (id == null || id <= 0) {
            throw new IllegalArgumentException("L'ID du navire doit être un nombre positif");
        }

        Vessel vessel = vesselRepository.findById(id)
                .orElseThrow(() -> new VesselNotFoundException("Navire non trouvé avec l'ID: " + id));

        log.debug("Navire trouvé: {} - {}", vessel.getLloydNumber(), vessel.getName());
        return convertToDto(vessel);
    }

    @Override
    @Transactional(readOnly = true)
    public VesselDto getVesselByLloydNumber(String lloydNumber) {
        log.info("Récupération du navire avec le numéro LLOYD: {}", lloydNumber);

        if (!StringUtils.hasText(lloydNumber)) {
            throw new IllegalArgumentException("Le numéro LLOYD ne peut pas être vide");
        }

        lloydNumber = lloydNumber.toUpperCase().trim();

        String finalLloydNumber = lloydNumber;
        Vessel vessel = vesselRepository.findByLloydNumber(lloydNumber)
                .orElseThrow(() -> new VesselNotFoundException("Navire non trouvé avec le numéro LLOYD: " + finalLloydNumber));

        log.debug("Navire trouvé: {} - {}", vessel.getLloydNumber(), vessel.getName());
        return convertToDto(vessel);
    }

    @Override
    public VesselDto createVessel(CreateVesselRequest request) {
        log.info("Création d'un nouveau navire avec le numéro LLOYD: {}", request.getLloydNumber());

        // Validation des données
        validateCreateVesselRequest(request);

        String lloydNumber = request.getLloydNumber().toUpperCase().trim();

        // Vérifier si le navire existe déjà
        if (vesselRepository.existsByLloydNumber(lloydNumber)) {
            log.warn("Tentative de création d'un navire avec un numéro LLOYD existant: {}", lloydNumber);
            throw new IllegalArgumentException("Un navire avec le numéro LLOYD " + lloydNumber + " existe déjà");
        }

        // Créer l'entité
        Vessel vessel = new Vessel();
        vessel.setLloydNumber(lloydNumber);
        vessel.setName(request.getName().trim());
        vessel.setLength(request.getLength());
        vessel.setWidth(request.getWidth());
        vessel.setMaxDraft(request.getMaxDraft());
        vessel.setCreatedBy(getCurrentUsername());
        vessel.setCreatedAt(LocalDateTime.now());

        // Sauvegarder
        Vessel savedVessel = vesselRepository.save(vessel);
        log.info("Navire créé avec succès: {} - {}", savedVessel.getLloydNumber(), savedVessel.getName());

        return convertToDto(savedVessel);
    }

    @Override
    public VesselDto updateVessel(Long id, UpdateVesselRequest request) {
        log.info("Mise à jour du navire avec l'ID: {}", id);

        // Validation des données
        validateUpdateVesselRequest(id, request);

        Vessel vessel = vesselRepository.findById(id)
                .orElseThrow(() -> new VesselNotFoundException("Navire non trouvé avec l'ID: " + id));

        String oldName = vessel.getName();

        // Mettre à jour les champs
        vessel.setName(request.getName().trim());
        vessel.setLength(request.getLength());
        vessel.setWidth(request.getWidth());
        vessel.setMaxDraft(request.getMaxDraft());
        vessel.setUpdatedBy(getCurrentUsername());
        vessel.setUpdatedAt(LocalDateTime.now());

        // Sauvegarder
        Vessel updatedVessel = vesselRepository.save(vessel);
        log.info("Navire mis à jour avec succès: {} - Ancien nom: '{}' -> Nouveau: '{}'",
                updatedVessel.getLloydNumber(), oldName, updatedVessel.getName());

        return convertToDto(updatedVessel);
    }

    @Override
    public void deleteVessel(Long id) {
        log.info("Suppression du navire avec l'ID: {}", id);

        if (id == null || id <= 0) {
            throw new IllegalArgumentException("L'ID du navire doit être un nombre positif");
        }

        Vessel vessel = vesselRepository.findById(id)
                .orElseThrow(() -> new VesselNotFoundException("Navire non trouvé avec l'ID: " + id));

        vesselRepository.delete(vessel);
        log.info("Navire supprimé avec succès: {} - {}", vessel.getLloydNumber(), vessel.getName());
    }

    @Override
    @Transactional(readOnly = true)
    public boolean existsByLloydNumber(String lloydNumber) {
        log.debug("Vérification de l'existence du navire avec le numéro LLOYD: {}", lloydNumber);

        if (!StringUtils.hasText(lloydNumber)) {
            return false;
        }

        return vesselRepository.existsByLloydNumber(lloydNumber.toUpperCase().trim());
    }

    @Override
    @Transactional(readOnly = true)
    public List<VesselDto> searchVesselsByName(String name) {
        log.info("Recherche de navires par nom: {}", name);

        if (!StringUtils.hasText(name)) {
            return getAllVessels();
        }

        List<Vessel> vessels = vesselRepository.findByNameContainingIgnoreCase(name.trim());
        log.debug("Nombre de navires trouvés pour la recherche '{}': {}", name, vessels.size());

        return vessels.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public long countVessels() {
        long count = vesselRepository.count();
        log.debug("Nombre total de navires: {}", count);
        return count;
    }

    @Override
    @Transactional(readOnly = true)
    public List<VesselDto> getVesselsBySizeCategory(String category) {
        log.info("Récupération des navires de catégorie: {}", category);

        if (!isValidSizeCategory(category)) {
            throw new IllegalArgumentException("Catégorie invalide: " + category +
                    ". Catégories valides: SMALL, MEDIUM, LARGE, EXTRA_LARGE");
        }

        List<Vessel> vessels = vesselRepository.findBySizeCategory(category.toUpperCase());
        log.debug("Nombre de navires trouvés pour la catégorie {}: {}", category, vessels.size());

        return vessels.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<VesselDto> getVesselsByMaxDraft(BigDecimal maxDraft) {
        log.info("Récupération des navires avec tirant d'eau <= {}", maxDraft);

        if (maxDraft == null || maxDraft.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Le tirant d'eau doit être supérieur à 0");
        }

        List<Vessel> vessels = vesselRepository.findVesselsCanDockWith(maxDraft);
        log.debug("Nombre de navires compatibles: {}", vessels.size());

        return vessels.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<VesselDto> advancedSearchVessels(String name, String lloydNumber,
                                                 BigDecimal minLength, BigDecimal maxLength) {
        log.info("Recherche avancée - nom: {}, lloyd: {}, longueur: {} - {}",
                name, lloydNumber, minLength, maxLength);

        List<Vessel> vessels = vesselRepository.searchVessels(
                StringUtils.hasText(name) ? name.trim() : null,
                StringUtils.hasText(lloydNumber) ? lloydNumber.trim() : null,
                minLength,
                maxLength
        );

        log.debug("Nombre de navires trouvés pour la recherche avancée: {}", vessels.size());

        return vessels.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, Long> getVesselStatsByCategory() {
        log.info("Récupération des statistiques par catégorie");

        List<Object[]> results = vesselRepository.countBySizeCategory();
        Map<String, Long> stats = new HashMap<>();

        for (Object[] result : results) {
            String category = (String) result[0];
            Long count = (Long) result[1];
            stats.put(category, count);
        }

        log.debug("Statistiques par catégorie: {}", stats);
        return stats;
    }

    /**
     * Convertit une entité Vessel en DTO
     */
    private VesselDto convertToDto(Vessel vessel) {
        VesselDto dto = new VesselDto();
        dto.setId(vessel.getId());
        dto.setLloydNumber(vessel.getLloydNumber());
        dto.setName(vessel.getName());
        dto.setLength(vessel.getLength());
        dto.setWidth(vessel.getWidth());
        dto.setMaxDraft(vessel.getMaxDraft());

        // Informations calculées
        dto.setSurface(vessel.calculateSurface());
        dto.setSizeCategory(vessel.getSizeCategory());

        // Traçabilité
        dto.setCreatedBy(vessel.getCreatedBy());
        dto.setCreatedAt(vessel.getCreatedAt());
        dto.setUpdatedBy(vessel.getUpdatedBy());
        dto.setUpdatedAt(vessel.getUpdatedAt());

        return dto;
    }

    /**
     * Valide les données de création d'un navire
     */
    private void validateCreateVesselRequest(CreateVesselRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("La requête de création ne peut pas être nulle");
        }

        if (!StringUtils.hasText(request.getLloydNumber())) {
            throw new IllegalArgumentException("Le numéro LLOYD est obligatoire");
        }

        if (!StringUtils.hasText(request.getName())) {
            throw new IllegalArgumentException("Le nom du navire est obligatoire");
        }

        // Validation des dimensions
        validateDimensions(request.getLength(), request.getWidth(), request.getMaxDraft());
    }

    /**
     * Valide les données de mise à jour d'un navire
     */
    private void validateUpdateVesselRequest(Long id, UpdateVesselRequest request) {
        if (id == null || id <= 0) {
            throw new IllegalArgumentException("L'ID du navire doit être un nombre positif");
        }

        if (request == null) {
            throw new IllegalArgumentException("La requête de mise à jour ne peut pas être nulle");
        }

        if (!StringUtils.hasText(request.getName())) {
            throw new IllegalArgumentException("Le nom du navire est obligatoire");
        }

        // Validation des dimensions
        validateDimensions(request.getLength(), request.getWidth(), request.getMaxDraft());
    }

    /**
     * Valide les dimensions du navire
     */
    private void validateDimensions(BigDecimal length, BigDecimal width, BigDecimal maxDraft) {
        if (length == null || length.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("La longueur doit être supérieure à 0");
        }

        if (width == null || width.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("La largeur doit être supérieure à 0");
        }

        if (maxDraft == null || maxDraft.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Le tirant d'eau doit être supérieur à 0");
        }

        // Validation des rapports logiques
        if (length.compareTo(width) < 0) {
            log.warn("Attention: la longueur ({}) est inférieure à la largeur ({})", length, width);
        }
    }

    /**
     * Vérifie si la catégorie de taille est valide
     */
    private boolean isValidSizeCategory(String category) {
        if (!StringUtils.hasText(category)) {
            return false;
        }

        String upperCategory = category.toUpperCase();
        return "SMALL".equals(upperCategory) || "MEDIUM".equals(upperCategory) ||
                "LARGE".equals(upperCategory) || "EXTRA_LARGE".equals(upperCategory);
    }

    /**
     * Récupère le nom d'utilisateur actuel depuis le contexte de sécurité
     */
    private String getCurrentUsername() {
        try {
            String username = SecurityContextHolder.getContext().getAuthentication().getName();
            if (StringUtils.hasText(username) && !"anonymousUser".equals(username)) {
                return username;
            }
        } catch (Exception e) {
            log.warn("Impossible de récupérer le nom d'utilisateur actuel: {}", e.getMessage());
        }
        return "system";
    }
}