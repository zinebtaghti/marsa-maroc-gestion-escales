package com.marsamaroc.terminalservice.service.impl;

import com.marsamaroc.terminalservice.dto.*;
import com.marsamaroc.terminalservice.entity.Terminal;
import com.marsamaroc.terminalservice.enums.TerminalStatus;
import com.marsamaroc.terminalservice.exception.DuplicateResourceException;
import com.marsamaroc.terminalservice.exception.ResourceNotFoundException;
import com.marsamaroc.terminalservice.repository.TerminalRepository;
import com.marsamaroc.terminalservice.service.MarchandiseServiceClient;
import com.marsamaroc.terminalservice.service.PortServiceClient;
import com.marsamaroc.terminalservice.service.TerminalService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class TerminalServiceImpl implements TerminalService {

    private final TerminalRepository terminalRepository;
    private final PortServiceClient portServiceClient;
    private final MarchandiseServiceClient marchandiseServiceClient;

    @Override
    @Transactional(readOnly = true)
    public List<TerminalDto> getAllTerminals() {
        log.debug("Récupération de tous les terminaux");
        return terminalRepository.findAll(Sort.by(Sort.Direction.ASC, "designation"))
                .stream()
                .map(this::mapToEnrichedDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public TerminalDto getTerminalById(Long id) {
        log.debug("Récupération du terminal avec ID: {}", id);
        Terminal terminal = terminalRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Terminal non trouvé avec ID: " + id));
        return mapToEnrichedDto(terminal);
    }

    @Override
    @Transactional(readOnly = true)
    public TerminalDto getTerminalByCode(String code) {
        log.debug("Récupération du terminal avec code: {}", code);
        Terminal terminal = terminalRepository.findByCodeIgnoreCase(code)
                .orElseThrow(() -> new ResourceNotFoundException("Terminal non trouvé avec code: " + code));
        return mapToEnrichedDto(terminal);
    }

    @Override
    @Transactional(readOnly = true)
    public List<TerminalDto> getTerminalsByPortId(Long portId) {
        log.debug("Récupération des terminaux du port: {}", portId);
        return terminalRepository.findByPortIdOrderByDesignationAsc(portId)
                .stream()
                .map(this::mapToEnrichedDto)
                .collect(Collectors.toList());
    }

    // 🔥 MÉTHODE CORRIGÉE: String au lieu d'enum
    @Override
    @Transactional(readOnly = true)
    public List<TerminalDto> getTerminalsByCargoType(String cargoTypeCode) {
        log.debug("Récupération des terminaux pour le type: {}", cargoTypeCode);
        return terminalRepository.findByCargoTypeCodeOrderByDesignationAsc(cargoTypeCode)
                .stream()
                .map(this::mapToEnrichedDto)
                .collect(Collectors.toList());
    }

    // 🔥 MÉTHODE CORRIGÉE: String au lieu d'enum
    @Override
    @Transactional(readOnly = true)
    public List<TerminalDto> getTerminalsByPortAndCargoType(Long portId, String cargoTypeCode) {
        log.debug("Récupération des terminaux du port {} pour le type: {}", portId, cargoTypeCode);
        return terminalRepository.findByPortIdAndCargoTypeCodeOrderByDesignationAsc(portId, cargoTypeCode)
                .stream()
                .map(this::mapToEnrichedDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<TerminalDto> getTerminalsByStatus(TerminalStatus status) {
        log.debug("Récupération des terminaux avec le statut: {}", status);
        return terminalRepository.findByStatutOrderByDesignationAsc(status)
                .stream()
                .map(this::mapToEnrichedDto)
                .collect(Collectors.toList());
    }

    // 🔥 MÉTHODE CORRIGÉE: String au lieu d'enum
    @Override
    public List<TerminalDto> searchTerminals(Long portId, String cargoType, TerminalStatus status, String designation) {
        log.debug("Recherche de terminaux avec critères: portId={}, cargoType={}, status={}, designation={}",
                portId, cargoType, status, designation);

        List<Terminal> terminals = terminalRepository.searchTerminals(portId, cargoType, status, designation);
        return terminals.stream()
                .map(this::mapToEnrichedDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public TerminalDto createTerminal(CreateTerminalRequest request, String createdBy) {
        log.debug("Création d'un nouveau terminal: {}", request);

        // Vérifier si le code existe déjà
        if (terminalRepository.existsByCodeIgnoreCase(request.getCode())) {
            throw new DuplicateResourceException("Un terminal avec le code " + request.getCode() + " existe déjà");
        }

        // Vérifier que le port existe
        PortDto port = portServiceClient.getPortById(request.getPortId());
        if (port == null) {
            throw new ResourceNotFoundException("Port non trouvé avec ID: " + request.getPortId());
        }

        // 🔥 VÉRIFICATION CORRIGÉE: String au lieu d'enum
        if (request.getCargoTypeCode() != null && !request.getCargoTypeCode().trim().isEmpty()) {
            if (!isValidCargoType(request.getCargoTypeCode())) {
                throw new ResourceNotFoundException("Type de marchandise non trouvé: " + request.getCargoTypeCode());
            }
        }

        Terminal terminal = new Terminal();
        terminal.setCode(request.getCode());
        terminal.setDesignation(request.getDesignation());
        terminal.setDescription(request.getDescription());
        terminal.setPortId(request.getPortId());
        terminal.setCargoTypeCode(request.getCargoTypeCode());
        terminal.setLongueur(request.getLongueur());
        terminal.setLargeur(request.getLargeur());
        terminal.setProfondeur(request.getProfondeur());
        terminal.setCapaciteMaximale(request.getCapaciteMaximale());
        terminal.setEquipements(request.getEquipements());
        terminal.setStatut(request.getStatut() != null ? request.getStatut() : TerminalStatus.ACTIF);
        terminal.setCreatedBy(createdBy);
        terminal.setDateCreation(LocalDateTime.now());

        Terminal savedTerminal = terminalRepository.save(terminal);
        log.info("Terminal créé avec succès: {}", savedTerminal.getId());

        return mapToEnrichedDto(savedTerminal);
    }

    @Override
    @Transactional
    public TerminalDto updateTerminal(Long id, UpdateTerminalRequest request, String updatedBy) {
        log.debug("Mise à jour du terminal avec ID: {}", id);

        Terminal terminal = terminalRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Terminal non trouvé avec ID: " + id));

        // 🔥 VÉRIFICATION CORRIGÉE: String au lieu d'enum
        if (request.getCargoTypeCode() != null &&
                !request.getCargoTypeCode().equals(terminal.getCargoTypeCode())) {
            if (!isValidCargoType(request.getCargoTypeCode())) {
                throw new ResourceNotFoundException("Type de marchandise non trouvé: " + request.getCargoTypeCode());
            }
        }

        // Appliquer les modifications
        if (request.getDesignation() != null) {
            terminal.setDesignation(request.getDesignation());
        }
        if (request.getDescription() != null) {
            terminal.setDescription(request.getDescription());
        }
        if (request.getCargoTypeCode() != null) {
            terminal.setCargoTypeCode(request.getCargoTypeCode());
        }
        if (request.getLongueur() != null) {
            terminal.setLongueur(request.getLongueur());
        }
        if (request.getLargeur() != null) {
            terminal.setLargeur(request.getLargeur());
        }
        if (request.getProfondeur() != null) {
            terminal.setProfondeur(request.getProfondeur());
        }
        if (request.getCapaciteMaximale() != null) {
            terminal.setCapaciteMaximale(request.getCapaciteMaximale());
        }
        if (request.getEquipements() != null) {
            terminal.setEquipements(request.getEquipements());
        }
        if (request.getStatut() != null) {
            terminal.setStatut(request.getStatut());
        }

        terminal.setUpdatedBy(updatedBy);
        terminal.setDateModification(LocalDateTime.now());

        Terminal updatedTerminal = terminalRepository.save(terminal);
        log.info("Terminal mis à jour avec succès: {}", updatedTerminal.getId());

        return mapToEnrichedDto(updatedTerminal);
    }

    @Override
    @Transactional
    public TerminalDto updateTerminalStatus(Long id, TerminalStatus status, String updatedBy) {
        log.debug("Changement de statut du terminal {} vers {}", id, status);

        Terminal terminal = terminalRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Terminal non trouvé avec l'ID: " + id));

        terminal.setStatut(status);
        terminal.setUpdatedBy(updatedBy);
        terminal.setDateModification(LocalDateTime.now());

        Terminal updatedTerminal = terminalRepository.save(terminal);
        return mapToEnrichedDto(updatedTerminal);
    }

    @Override
    @Transactional
    public void deleteTerminal(Long id) {
        log.debug("Suppression du terminal avec ID: {}", id);

        if (!terminalRepository.existsById(id)) {
            throw new ResourceNotFoundException("Terminal non trouvé avec ID: " + id);
        }

        terminalRepository.deleteById(id);
        log.info("Terminal supprimé avec succès: {}", id);
    }

    @Override
    public boolean checkCodeExists(String code, Long excludeId) {
        if (excludeId != null) {
            return terminalRepository.existsByCodeIgnoreCaseAndIdNot(code, excludeId);
        }
        return terminalRepository.existsByCodeIgnoreCase(code);
    }

    // 🔥 MÉTHODE CORRIGÉE: Statistiques avec String au lieu d'enum
    @Override
    public Map<String, Object> getTerminalStatistics() {
        log.debug("Calcul des statistiques des terminaux");

        long totalTerminals = terminalRepository.count();

        Map<TerminalStatus, Long> terminalsByStatus = terminalRepository.countByStatus();
        // 🔥 CHANGEMENT: Map<String, Long> au lieu de Map<CargoTypeCode, Long>
        Map<String, Long> terminalsByCargoType = terminalRepository.countByCargoTypeString();

        Double averageCapacity = terminalRepository.calculateAverageCapacity();
        Long totalCapacity = terminalRepository.calculateTotalCapacity();

        return Map.of(
                "totalTerminals", totalTerminals,
                "terminalsByStatus", terminalsByStatus,
                "terminalsByCargoType", terminalsByCargoType,
                "averageCapacity", averageCapacity != null ? averageCapacity : 0.0,
                "totalCapacity", totalCapacity != null ? totalCapacity : 0L,
                "timestamp", LocalDateTime.now()
        );
    }

    // 🔥 NOUVELLES MÉTHODES REQUISES PAR L'INTERFACE

    @Override
    @Transactional(readOnly = true)
    public List<CargoTypeDto> getAvailableCargoTypes() {
        log.debug("Récupération de tous les types de cargo disponibles");
        return marchandiseServiceClient.getAllCargoTypes();
    }

    @Override
    public boolean isValidCargoType(String cargoTypeCode) {
        if (cargoTypeCode == null || cargoTypeCode.trim().isEmpty()) {
            return false;
        }
        return marchandiseServiceClient.cargoTypeExists(cargoTypeCode.trim());
    }

    /**
     * 🔥 MÉTHODE INCHANGÉE : Map vers DTO avec enrichissement automatique
     */
    private TerminalDto mapToEnrichedDto(Terminal terminal) {
        // Mapping de base depuis l'entité
        TerminalDto dto = new TerminalDto(terminal);

        // 🔥 ENRICHISSEMENT DU PORT
        if (terminal.getPortId() != null) {
            try {
                log.debug("🔍 Enrichissement du port ID: {}", terminal.getPortId());
                PortDto port = portServiceClient.getPortById(terminal.getPortId());

                if (port != null) {
                    dto.setPort(port);
                    dto.setPortCode(port.getCode());
                    dto.setPortDesignation(port.getName());
                    log.debug("✅ Port enrichi: {} - {}", port.getCode(), port.getName());
                } else {
                    log.warn("⚠️ Port null retourné pour l'ID: {}", terminal.getPortId());
                    dto.setPortCode("UNKNOWN");
                    dto.setPortDesignation("Port non trouvé");
                }
            } catch (Exception e) {
                log.error("❌ Erreur enrichissement port {} pour terminal {}: {}",
                        terminal.getPortId(), terminal.getId(), e.getMessage());
                dto.setPortCode("ERROR");
                dto.setPortDesignation("Erreur chargement port");
            }
        } else {
            log.warn("⚠️ Terminal {} sans portId", terminal.getId());
            dto.setPortCode("NO_PORT");
            dto.setPortDesignation("Aucun port assigné");
        }

        // 🔥 ENRICHISSEMENT DU TYPE DE CARGO (inchangé car utilise déjà String)
        if (terminal.getCargoTypeCode() != null) {
            try {
                log.debug("🔍 Enrichissement cargo type: {}", terminal.getCargoTypeCode());
                CargoTypeDto cargoType = marchandiseServiceClient.getCargoTypeByCode(terminal.getCargoTypeCode());

                if (cargoType != null) {
                    dto.setCargoType(cargoType);
                    dto.setCargoTypeDesignation(cargoType.getDesignation());
                    log.debug("✅ Cargo type enrichi: {}", cargoType.getDesignation());
                } else {
                    log.warn("⚠️ CargoType null pour: {}", terminal.getCargoTypeCode());
                    dto.setCargoTypeDesignation("Type non trouvé");
                }
            } catch (Exception e) {
                log.error("❌ Erreur enrichissement cargo {} pour terminal {}: {}",
                        terminal.getCargoTypeCode(), terminal.getId(), e.getMessage());
                dto.setCargoTypeDesignation("Erreur chargement type");
            }
        } else {
            log.warn("⚠️ Terminal {} sans cargoTypeCode", terminal.getId());
            dto.setCargoTypeDesignation("Type non défini");
        }

        return dto;
    }
}