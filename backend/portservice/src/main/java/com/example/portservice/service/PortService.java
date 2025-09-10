package com.example.portservice.service;

import com.example.portservice.dto.port.CreatePortRequest;
import com.example.portservice.dto.port.PortDto;
import com.example.portservice.dto.port.UpdatePortRequest;

import java.util.List;

/**
 * Interface du service de gestion des ports
 *
 * Définit les opérations CRUD pour la gestion des ports
 * et les méthodes de recherche et validation
 */
public interface PortService {

    /**
     * Récupère tous les ports avec leurs informations complètes
     * @return Liste de tous les ports triés par code
     */
    List<PortDto> getAllPorts();


    PortDto getPortById(Long id);


    PortDto getPortByCode(String code);


    PortDto createPort(CreatePortRequest request);


    PortDto updatePort(Long id, UpdatePortRequest request);


    void deletePort(Long id);

    /**
     * Vérifie si un port existe par son code
     * @param code Le code du port à vérifier
     * @return true si le port existe, false sinon
     */
    boolean existsByCode(String code);

    /**
     * Recherche des ports par désignation (recherche partielle)
     * @param designation La désignation à rechercher
     * @return Liste des ports correspondants
     */
    List<PortDto> searchPortsByDesignation(String designation);

    /**
     * Compte le nombre total de ports
     * @return Le nombre de ports
     */
    long countPorts();

    /**
     * Récupère tous les ports d'un pays donné
     * @param countryCode Le code pays (ex: MA)
     * @return Liste des ports du pays
     */
    List<PortDto> getPortsByCountryCode(String countryCode);
}