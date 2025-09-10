package com.marsamaroc.terminalservice.service;

import com.marsamaroc.terminalservice.dto.parc.CreateParcRequest;
import com.marsamaroc.terminalservice.dto.parc.ParcDto;
import com.marsamaroc.terminalservice.dto.parc.UpdateParcRequest;

import java.util.List;

/**
 * Interface du service de gestion des parcs
 */
public interface ParcService {

    /**
     * Récupère tous les parcs
     */
    List<ParcDto> getAllParcs();

    /**
     * Récupère tous les parcs d'un quai
     */
    List<ParcDto> getParcsByQuaiId(Long quaiId);

    /**
     * Récupère tous les parcs d'un terminal
     */
    List<ParcDto> getParcsByTerminalId(Long terminalId);

    /**
     * Récupère un parc par son ID
     */
    ParcDto getParcById(Long id);

    /**
     * Récupère un parc par son code dans un quai
     */
    ParcDto getParcByQuaiIdAndCode(Long quaiId, String code);

    /**
     * Crée un nouveau parc dans un quai
     */
    ParcDto createParc(Long quaiId, CreateParcRequest request);

    /**
     * Met à jour un parc existant
     */
    ParcDto updateParc(Long id, UpdateParcRequest request);

    /**
     * Supprime un parc
     */
    void deleteParc(Long id);

    /**
     * Vérifie si un parc existe par son code dans un quai
     */
    boolean existsByQuaiIdAndCode(Long quaiId, String code);
}
