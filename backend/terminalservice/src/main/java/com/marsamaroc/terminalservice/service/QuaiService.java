package com.marsamaroc.terminalservice.service;

import com.marsamaroc.terminalservice.dto.quai.CreateQuaiRequest;
import com.marsamaroc.terminalservice.dto.quai.QuaiDto;
import com.marsamaroc.terminalservice.dto.quai.UpdateQuaiRequest;

import java.util.List;

/**
 * Interface du service de gestion des quais
 */
public interface QuaiService {

    /**
     * Récupère tous les quais
     */
    List<QuaiDto> getAllQuais();

    /**
     * Récupère tous les quais d'un terminal
     */
    List<QuaiDto> getQuaisByTerminalId(Long terminalId);

    /**
     * Récupère un quai par son ID
     */
    QuaiDto getQuaiById(Long id);

    /**
     * Récupère un quai par son code dans un terminal
     */
    QuaiDto getQuaiByTerminalIdAndCode(Long terminalId, String code);

    /**
     * Crée un nouveau quai dans un terminal
     */
    QuaiDto createQuai(Long terminalId, CreateQuaiRequest request);

    /**
     * Met à jour un quai existant
     */
    QuaiDto updateQuai(Long id, UpdateQuaiRequest request);

    /**
     * Supprime un quai
     */
    void deleteQuai(Long id);

    /**
     * Vérifie si un quai existe par son code dans un terminal
     */
    boolean existsByTerminalIdAndCode(Long terminalId, String code);
}
