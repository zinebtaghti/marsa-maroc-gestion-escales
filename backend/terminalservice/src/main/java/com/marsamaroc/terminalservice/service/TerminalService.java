package com.marsamaroc.terminalservice.service;

import com.marsamaroc.terminalservice.dto.CargoTypeDto;
import com.marsamaroc.terminalservice.dto.CreateTerminalRequest;
import com.marsamaroc.terminalservice.dto.TerminalDto;
import com.marsamaroc.terminalservice.dto.UpdateTerminalRequest;
import com.marsamaroc.terminalservice.enums.CargoTypeCode;
import com.marsamaroc.terminalservice.enums.TerminalStatus;

import java.util.List;
import java.util.Map;

public interface TerminalService {

    // === MÉTHODES EXISTANTES ===
    List<TerminalDto> getAllTerminals();

    TerminalDto getTerminalById(Long id);

    TerminalDto getTerminalByCode(String code);

    List<TerminalDto> getTerminalsByPortId(Long portId);

   // List<TerminalDto> getTerminalsByCargoType(CargoTypeCode cargoTypeCode);

   // List<TerminalDto> getTerminalsByPortAndCargoType(Long portId, CargoTypeCode cargoTypeCode);

    TerminalDto createTerminal(CreateTerminalRequest request, String createdBy);

    TerminalDto updateTerminal(Long id, UpdateTerminalRequest request, String updatedBy);

    void deleteTerminal(Long id);

    // === NOUVELLES MÉTHODES REQUISES PAR LE FRONTEND ===

    /**
     * Récupère les terminaux par statut
     */
    List<TerminalDto> getTerminalsByStatus(TerminalStatus status);

    /**
     * Recherche multicritères de terminaux
     */
   // List<TerminalDto> searchTerminals(Long portId, CargoTypeCode cargoType, TerminalStatus status, String designation);

    /**
     * Met à jour le statut d'un terminal
     */
    TerminalDto updateTerminalStatus(Long id, TerminalStatus status, String updatedBy);

    /**
     * Vérifie si un code terminal existe
     */
    boolean checkCodeExists(String code, Long excludeId);

    /**
     * Récupère les statistiques des terminaux
     */
    Map<String, Object> getTerminalStatistics();
    // 🔥 MÉTHODES MODIFIÉES: String au lieu d'enum
    List<TerminalDto> getTerminalsByCargoType(String cargoTypeCode);
    List<TerminalDto> getTerminalsByPortAndCargoType(Long portId, String cargoTypeCode);
    List<TerminalDto> searchTerminals(Long portId, String cargoType, TerminalStatus status, String designation);

    // 🔥 NOUVELLES MÉTHODES pour gérer les types de cargo dynamiquement
    /**
     * Récupère tous les types de cargo disponibles depuis le service marchandise
     */
    List<CargoTypeDto> getAvailableCargoTypes();

    /**
     * Vérifie si un type de cargo existe
     */
    boolean isValidCargoType(String cargoTypeCode);
}