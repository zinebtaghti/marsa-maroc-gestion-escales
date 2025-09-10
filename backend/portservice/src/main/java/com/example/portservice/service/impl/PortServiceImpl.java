package com.example.portservice.service.impl;

import com.example.portservice.dto.port.CreatePortRequest;
import com.example.portservice.dto.port.PortDto;
import com.example.portservice.dto.port.UpdatePortRequest;
import com.example.portservice.entity.Port;
import com.example.portservice.exception.PortNotFoundException;
import com.example.portservice.repository.PortRepository;
import com.example.portservice.service.PortService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Implémentation du service de gestion des ports
 *
 * Cette classe contient la logique métier pour la gestion des ports,
 * incluant les opérations CRUD, la validation et la traçabilité
 */
@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class PortServiceImpl implements PortService {

    private final PortRepository portRepository;

    @Override
    @Transactional(readOnly = true)
    public List<PortDto> getAllPorts() {
        log.info("Récupération de tous les ports");

        // Utiliser la méthode nettoyée
        List<Port> ports = portRepository.findAllPorts();
        log.debug("Nombre de ports trouvés: {}", ports.size());

        return ports.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public PortDto getPortById(Long id) {
        log.info("Récupération du port avec l'ID: {}", id);

        if (id == null || id <= 0) {
            throw new IllegalArgumentException("L'ID du port doit être un nombre positif");
        }

        // Utiliser la méthode standard de JpaRepository
        Port port = portRepository.findById(id)
                .orElseThrow(() -> new PortNotFoundException("Port non trouvé avec l'ID: " + id));

        log.debug("Port trouvé: {}", port.getCode());
        return convertToDto(port);
    }

    @Override
    @Transactional(readOnly = true)
    public PortDto getPortByCode(String code) {
        log.info("Récupération du port avec le code: {}", code);

        if (!StringUtils.hasText(code)) {
            throw new IllegalArgumentException("Le code du port ne peut pas être vide");
        }

        code = code.toUpperCase().trim();

        String finalCode = code;
        Port port = portRepository.findPortByCode(code)
                .orElseThrow(() -> new PortNotFoundException("Port non trouvé avec le code: " + finalCode));

        log.debug("Port trouvé: {} - {}", port.getCode(), port.getDesignation());
        return convertToDto(port);
    }

    @Override
    public PortDto createPort(CreatePortRequest request) {
        log.info("Création d'un nouveau port avec le code: {}", request.getCode());

        // Validation des données
        validateCreatePortRequest(request);

        String code = request.getCode().toUpperCase().trim();

        // Vérifier si le port existe déjà
        if (portRepository.existsByCode(code)) {
            log.warn("Tentative de création d'un port avec un code existant: {}", code);
            throw new IllegalArgumentException("Un port avec le code " + code + " existe déjà");
        }

        // Créer l'entité
        Port port = new Port();
        port.setCode(code);
        port.setDesignation(request.getDesignation().trim());
        port.setCreatedBy(getCurrentUsername());
        port.setCreatedAt(LocalDateTime.now());

        // Sauvegarder
        Port savedPort = portRepository.save(port);
        log.info("Port créé avec succès: {} - {}", savedPort.getCode(), savedPort.getDesignation());

        return convertToDto(savedPort);
    }

    @Override
    public PortDto updatePort(Long id, UpdatePortRequest request) {
        log.info("Mise à jour du port avec l'ID: {}", id);

        // Validation des données
        validateUpdatePortRequest(id, request);

        Port port = portRepository.findById(id)
                .orElseThrow(() -> new PortNotFoundException("Port non trouvé avec l'ID: " + id));

        String oldDesignation = port.getDesignation();

        // Mettre à jour les champs
        port.setDesignation(request.getDesignation().trim());
        port.setUpdatedBy(getCurrentUsername());
        port.setUpdatedAt(LocalDateTime.now());

        // Sauvegarder
        Port updatedPort = portRepository.save(port);
        log.info("Port mis à jour avec succès: {} - Ancienne désignation: '{}' -> Nouvelle: '{}'",
                updatedPort.getCode(), oldDesignation, updatedPort.getDesignation());

        return convertToDto(updatedPort);
    }

    @Override
    public void deletePort(Long id) {
        log.info("Suppression du port avec l'ID: {}", id);

        if (id == null || id <= 0) {
            throw new IllegalArgumentException("L'ID du port doit être un nombre positif");
        }

        Port port = portRepository.findById(id)
                .orElseThrow(() -> new PortNotFoundException("Port non trouvé avec l'ID: " + id));

        // ✅ SUPPRIMÉ : Plus de vérification des quais associés car ils sont maintenant dans terminal-service

        portRepository.delete(port);
        log.info("Port supprimé avec succès: {} - {}", port.getCode(), port.getDesignation());
    }

    @Override
    @Transactional(readOnly = true)
    public boolean existsByCode(String code) {
        log.debug("Vérification de l'existence du port avec le code: {}", code);

        if (!StringUtils.hasText(code)) {
            return false;
        }

        return portRepository.existsByCode(code.toUpperCase().trim());
    }

    @Override
    @Transactional(readOnly = true)
    public List<PortDto> searchPortsByDesignation(String designation) {
        log.info("Recherche de ports par désignation: {}", designation);

        if (!StringUtils.hasText(designation)) {
            return getAllPorts();
        }

        List<Port> ports = portRepository.findByDesignationContainingIgnoreCase(designation.trim());
        log.debug("Nombre de ports trouvés pour la recherche '{}': {}", designation, ports.size());

        return ports.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public long countPorts() {
        long count = portRepository.count();
        log.debug("Nombre total de ports: {}", count);
        return count;
    }

    @Override
    @Transactional(readOnly = true)
    public List<PortDto> getPortsByCountryCode(String countryCode) {
        log.info("Récupération des ports du pays: {}", countryCode);

        if (!StringUtils.hasText(countryCode)) {
            throw new IllegalArgumentException("Le code pays ne peut pas être vide");
        }

        String code = countryCode.toUpperCase().trim();
        if (code.length() != 2) {
            throw new IllegalArgumentException("Le code pays doit contenir exactement 2 caractères");
        }

        // Utiliser la méthode nettoyée
        List<Port> ports = portRepository.findAllPorts();
        List<Port> filteredPorts = ports.stream()
                .filter(port -> port.getCountryCode().equals(code))
                .collect(Collectors.toList());

        log.debug("Nombre de ports trouvés pour le pays {}: {}", code, filteredPorts.size());

        return filteredPorts.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    /**
     * Convertit une entité Port en DTO
     */
    private PortDto convertToDto(Port port) {
        PortDto dto = new PortDto();
        dto.setId(port.getId());
        dto.setCode(port.getCode());
        dto.setDesignation(port.getDesignation());

        // Informations dérivées
        dto.setCountryCode(port.getCountryCode());
        dto.setPortCode(port.getPortCode());

        // ✅ SUPPRIMÉ : Plus de calcul du nombre de quais
        // dto.setNombreQuais(port.getQuais() != null ? port.getQuais().size() : 0);

        // Traçabilité
        dto.setCreatedBy(port.getCreatedBy());
        dto.setCreatedAt(port.getCreatedAt());
        dto.setUpdatedBy(port.getUpdatedBy());
        dto.setUpdatedAt(port.getUpdatedAt());

        return dto;
    }

    /**
     * Valide les données de création d'un port
     */
    private void validateCreatePortRequest(CreatePortRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("La requête de création ne peut pas être nulle");
        }

        if (!StringUtils.hasText(request.getCode())) {
            throw new IllegalArgumentException("Le code du port est obligatoire");
        }

        if (!StringUtils.hasText(request.getDesignation())) {
            throw new IllegalArgumentException("La désignation du port est obligatoire");
        }

        String code = request.getCode().trim();
        if (code.length() != 5) {
            throw new IllegalArgumentException("Le code du port doit contenir exactement 5 caractères");
        }

        if (!code.matches("^[A-Z]{5}$")) {
            throw new IllegalArgumentException("Le code du port doit contenir uniquement des lettres majuscules");
        }
    }

    /**
     * Valide les données de mise à jour d'un port
     */
    private void validateUpdatePortRequest(Long id, UpdatePortRequest request) {
        if (id == null || id <= 0) {
            throw new IllegalArgumentException("L'ID du port doit être un nombre positif");
        }

        if (request == null) {
            throw new IllegalArgumentException("La requête de mise à jour ne peut pas être nulle");
        }

        if (!StringUtils.hasText(request.getDesignation())) {
            throw new IllegalArgumentException("La désignation du port est obligatoire");
        }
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