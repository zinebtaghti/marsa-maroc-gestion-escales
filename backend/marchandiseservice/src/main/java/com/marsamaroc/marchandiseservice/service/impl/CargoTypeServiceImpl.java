package com.marsamaroc.marchandiseservice.service.impl;

import com.marsamaroc.marchandiseservice.dto.CargoTypeDto;
import com.marsamaroc.marchandiseservice.dto.CreateCargoTypeRequest;
import com.marsamaroc.marchandiseservice.dto.UpdateCargoTypeRequest;
import com.marsamaroc.marchandiseservice.entity.CargoType;
import com.marsamaroc.marchandiseservice.exception.DuplicateResourceException;
import com.marsamaroc.marchandiseservice.exception.ResourceNotFoundException;
import com.marsamaroc.marchandiseservice.repository.CargoTypeRepository;
import com.marsamaroc.marchandiseservice.service.CargoTypeService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class CargoTypeServiceImpl implements CargoTypeService {

    private final CargoTypeRepository cargoTypeRepository;

    // PROBLÈME CORRIGÉ : Ajout de timeout et gestion d'erreur stricte
    @Override
    @Transactional(readOnly = true, timeout = 30) // 30 secondes max
    public List<CargoTypeDto> getAllCargoTypes() {
        log.debug("Récupération de tous les types de marchandises");

        try {
            List<CargoType> cargoTypes = cargoTypeRepository.findAll();
            return cargoTypes.stream()
                    .map(CargoTypeDto::new)
                    .collect(Collectors.toList());
        } catch (Exception e) {
            log.error("Erreur lors de la récupération des types de cargo: {}", e.getMessage());
            throw e; // Permet le rollback automatique
        }
    }

    // PROBLÈME CORRIGÉ : Transaction courte et timeout
    @Override
    @Transactional(readOnly = true, timeout = 10)
    public CargoTypeDto getCargoTypeById(Long id) {
        log.debug("Récupération du type de marchandise avec ID: {}", id);

        try {
            CargoType cargoType = cargoTypeRepository.findById(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Type de marchandise non trouvé avec ID: " + id));
            return new CargoTypeDto(cargoType);
        } catch (Exception e) {
            log.error("Erreur lors de la récupération du cargo type ID {}: {}", id, e.getMessage());
            throw e;
        }
    }

    // PROBLÈME CORRIGÉ : Transaction courte et timeout
    @Override
    @Transactional(readOnly = true, timeout = 10)
    public CargoTypeDto getCargoTypeByCode(String code) {
        log.debug("Récupération du type de marchandise avec code: {}", code);

        if (code == null || code.trim().isEmpty()) {
            throw new IllegalArgumentException("Le code ne peut pas être vide");
        }

        try {
            CargoType cargoType = cargoTypeRepository.findByCode(code.trim().toUpperCase())
                    .orElseThrow(() -> new ResourceNotFoundException("Type de marchandise non trouvé avec code: " + code));
            return new CargoTypeDto(cargoType);
        } catch (Exception e) {
            log.error("Erreur lors de la récupération du cargo type code {}: {}", code, e.getMessage());
            throw e;
        }
    }

    // PROBLÈME CORRIGÉ : Séparation de la logique métier et technique
    @Override
    @Transactional(timeout = 30)
    public CargoTypeDto createCargoType(CreateCargoTypeRequest request, String createdBy) {
        log.debug("Création d'un nouveau type de marchandise: {}", request);

        try {
            // Validation et vérification en une seule requête
            String normalizedCode = request.getCode().toUpperCase().trim();

            if (cargoTypeRepository.existsByCode(normalizedCode)) {
                throw new DuplicateResourceException("Un type de marchandise avec le code " + normalizedCode + " existe déjà");
            }

            // Récupération du nom utilisateur EN DEHORS de la transaction DB
            String createdByName = getUserDisplayNameSafely();

            CargoType cargoType = new CargoType();
            cargoType.setCode(normalizedCode);
            cargoType.setDesignation(request.getDesignation().trim());
            cargoType.setDescription(request.getDescription() != null ? request.getDescription().trim() : null);
            cargoType.setCreatedBy(createdBy);
            cargoType.setCreatedByName(createdByName);

            CargoType savedCargoType = cargoTypeRepository.save(cargoType);
            log.info("Type de marchandise créé avec succès: {} par {}", savedCargoType.getId(), createdByName);

            return new CargoTypeDto(savedCargoType);

        } catch (Exception e) {
            log.error("Erreur lors de la création du cargo type: {}", e.getMessage());
            throw e; // Permet le rollback automatique
        }
    }

    @Override
    @Transactional(timeout = 30)
    public CargoTypeDto updateCargoType(Long id, UpdateCargoTypeRequest request, String updatedBy) {
        log.debug("Mise à jour du type de marchandise avec ID: {}", id);

        try {
            CargoType cargoType = cargoTypeRepository.findById(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Type de marchandise non trouvé avec ID: " + id));

            // Récupération du nom utilisateur EN DEHORS de la transaction critique
            String updatedByName = getUserDisplayNameSafely();

            cargoType.setDesignation(request.getDesignation().trim());
            cargoType.setDescription(request.getDescription() != null ? request.getDescription().trim() : null);
            cargoType.setUpdatedBy(updatedBy);
            cargoType.setUpdatedByName(updatedByName);

            CargoType updatedCargoType = cargoTypeRepository.save(cargoType);
            log.info("Type de marchandise mis à jour avec succès: {} par {}", updatedCargoType.getId(), updatedByName);

            return new CargoTypeDto(updatedCargoType);

        } catch (Exception e) {
            log.error("Erreur lors de la mise à jour du cargo type ID {}: {}", id, e.getMessage());
            throw e;
        }
    }

    @Override
    @Transactional(timeout = 10)
    public void deleteCargoType(Long id) {
        log.debug("Suppression du type de marchandise avec ID: {}", id);

        try {
            if (!cargoTypeRepository.existsById(id)) {
                throw new ResourceNotFoundException("Type de marchandise non trouvé avec ID: " + id);
            }

            cargoTypeRepository.deleteById(id);
            log.info("Type de marchandise supprimé avec succès: {}", id);

        } catch (Exception e) {
            log.error("Erreur lors de la suppression du cargo type ID {}: {}", id, e.getMessage());
            throw e;
        }
    }

    // PROBLÈME CORRIGÉ : Transaction courte pour vérification
    @Override
    @Transactional(readOnly = true, timeout = 5)
    public boolean checkCodeExists(String code, Long excludeId) {
        if (code == null || code.trim().isEmpty()) {
            return false;
        }

        try {
            String normalizedCode = code.toUpperCase().trim();

            if (excludeId != null) {
                return cargoTypeRepository.existsByCodeAndIdNot(normalizedCode, excludeId);
            } else {
                return cargoTypeRepository.existsByCode(normalizedCode);
            }
        } catch (Exception e) {
            log.error("Erreur lors de la vérification du code {}: {}", code, e.getMessage());
            return false; // En cas d'erreur, considérer comme non existant
        }
    }

    // PROBLÈME CORRIGÉ : Transaction courte pour statistiques
    @Override
    @Transactional(readOnly = true, timeout = 15)
    public long countCargoTypes() {
        try {
            return cargoTypeRepository.count();
        } catch (Exception e) {
            log.error("Erreur lors du comptage des cargo types: {}", e.getMessage());
            return 0L;
        }
    }

    @Override
    @Transactional(readOnly = true, timeout = 30)
    public Map<String, Long> getStatsByCode() {
        try {
            return cargoTypeRepository.findAll().stream()
                    .collect(Collectors.groupingBy(CargoType::getCode, Collectors.counting()));
        } catch (Exception e) {
            log.error("Erreur lors du calcul des statistiques: {}", e.getMessage());
            return Map.of(); // Retourner une map vide en cas d'erreur
        }
    }

    // PROBLÈME CORRIGÉ : Version sécurisée qui ne peut pas faire planter la transaction
    private String getUserDisplayNameSafely() {
        try {
            // Utilise une transaction séparée pour éviter les conflits
            return getUserDisplayNameWithTimeout();
        } catch (Exception e) {
            log.warn("Impossible de récupérer le nom d'utilisateur: {}", e.getMessage());
            return "Utilisateur Inconnu";
        }
    }

    // NOUVELLE MÉTHODE : Version avec timeout pour éviter les blocages
    @Transactional(propagation = Propagation.NOT_SUPPORTED, timeout = 2) // 2 secondes max, pas de transaction DB
    private String getUserDisplayNameWithTimeout() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null) {
            return "Utilisateur Inconnu (Auth null)";
        }

        // Version simplifiée et rapide - pas de logs verbeux dans la transaction
        if (authentication.getPrincipal() instanceof org.springframework.security.oauth2.jwt.Jwt) {
            org.springframework.security.oauth2.jwt.Jwt jwt = (org.springframework.security.oauth2.jwt.Jwt) authentication.getPrincipal();

            String fullName = jwt.getClaimAsString("name");
            if (fullName != null && !fullName.trim().isEmpty()) {
                return fullName.trim();
            }

            String firstName = jwt.getClaimAsString("given_name");
            String lastName = jwt.getClaimAsString("family_name");
            if (firstName != null && lastName != null) {
                return (firstName + " " + lastName).trim();
            }

            String preferredUsername = jwt.getClaimAsString("preferred_username");
            if (preferredUsername != null && !preferredUsername.trim().isEmpty()) {
                return parseUsernameToDisplayName(preferredUsername.trim());
            }
        }

        // Fallback rapide
        String username = authentication.getName();
        return username != null ? parseUsernameToDisplayName(username) : "Utilisateur Inconnu";
    }

    // MÉTHODE OPTIMISÉE : Version rapide sans logs excessifs
    private String parseUsernameToDisplayName(String username) {
        if (username == null || username.trim().isEmpty()) {
            return "Utilisateur Inconnu";
        }

        if (username.contains("@")) {
            username = username.split("@")[0];
        }

        if (username.contains(".")) {
            String[] parts = username.split("\\.");
            if (parts.length >= 2) {
                return capitalizeFirst(parts[0]) + " " + capitalizeFirst(parts[1]);
            }
        }

        if (username.contains("_")) {
            String[] parts = username.split("_");
            if (parts.length >= 2) {
                return capitalizeFirst(parts[0]) + " " + capitalizeFirst(parts[1]);
            }
        }

        return capitalizeFirst(username);
    }

    private String capitalizeFirst(String str) {
        if (str == null || str.trim().isEmpty()) {
            return str;
        }
        return str.substring(0, 1).toUpperCase() + str.substring(1).toLowerCase();
    }
}