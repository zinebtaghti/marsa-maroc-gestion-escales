package com.example.vesselservice.service;

import com.example.vesselservice.dto.CreateVesselRequest;
import com.example.vesselservice.dto.VesselDto;
import com.example.vesselservice.dto.UpdateVesselRequest;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/**
 * Interface du service de gestion des navires
 *
 * Définit les opérations CRUD pour la gestion des navires
 * et les méthodes de recherche et validation
 */
public interface VesselService {

    /**
     * Récupère tous les navires avec leurs informations complètes
     * @return Liste de tous les navires triés par nom
     */
    List<VesselDto> getAllVessels();


    VesselDto getVesselById(Long id);


    VesselDto getVesselByLloydNumber(String lloydNumber);


    VesselDto createVessel(CreateVesselRequest request);


    VesselDto updateVessel(Long id, UpdateVesselRequest request);


    void deleteVessel(Long id);

    /**
     * Vérifie si un navire existe par son numéro LLOYD
     * @param lloydNumber Le numéro LLOYD à vérifier
     * @return true si le navire existe, false sinon
     */
    boolean existsByLloydNumber(String lloydNumber);

    /**
     * Recherche des navires par nom (recherche partielle)
     * @param name Le nom à rechercher
     * @return Liste des navires correspondants
     */
    List<VesselDto> searchVesselsByName(String name);

    /**
     * Compte le nombre total de navires
     * @return Le nombre de navires
     */
    long countVessels();

    /**
     * Récupère les navires par catégorie de taille
     * @param category La catégorie (SMALL, MEDIUM, LARGE, EXTRA_LARGE)
     * @return Liste des navires de la catégorie
     */
    List<VesselDto> getVesselsBySizeCategory(String category);

    /**
     * Trouve les navires qui peuvent accoster avec un tirant d'eau donné
     * @param maxDraft Tirant d'eau disponible au port
     * @return Liste des navires compatibles
     */
    List<VesselDto> getVesselsByMaxDraft(BigDecimal maxDraft);

    /**
     * Recherche avancée de navires
     * @param name Nom (optionnel)
     * @param lloydNumber Numéro LLOYD (optionnel)
     * @param minLength Longueur minimale (optionnel)
     * @param maxLength Longueur maximale (optionnel)
     * @return Liste des navires correspondants aux critères
     */
    List<VesselDto> advancedSearchVessels(String name, String lloydNumber,
                                          BigDecimal minLength, BigDecimal maxLength);

    /**
     * Récupère les statistiques des navires par catégorie
     * @return Map avec les catégories et leurs nombres
     */
    Map<String, Long> getVesselStatsByCategory();
}