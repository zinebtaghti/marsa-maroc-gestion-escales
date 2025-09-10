package com.marsamaroc.marchandiseservice.service;

import com.marsamaroc.marchandiseservice.dto.CargoTypeDto;
import com.marsamaroc.marchandiseservice.dto.CreateCargoTypeRequest;
import com.marsamaroc.marchandiseservice.dto.UpdateCargoTypeRequest;

import java.util.List;
import java.util.Map;

/**
 * Service pour la gestion des types de cargaison (marchandises)
 * Optimisé pour éviter les fuites de connexions
 */
public interface CargoTypeService {

    /**
     * Récupère tous les types de cargaison
     * @return Liste des types de cargaison
     */
    List<CargoTypeDto> getAllCargoTypes();


    CargoTypeDto getCargoTypeById(Long id);


    CargoTypeDto getCargoTypeByCode(String code);


    CargoTypeDto createCargoType(CreateCargoTypeRequest request, String createdBy);


    CargoTypeDto updateCargoType(Long id, UpdateCargoTypeRequest request, String updatedBy);


    void deleteCargoType(Long id);

    /**
     * Vérifie si un code existe déjà
     * @param code Le code à vérifier (sera normalisé)
     * @param excludeId ID à exclure de la vérification (pour les mises à jour)
     * @return true si le code existe, false sinon
     */
    boolean checkCodeExists(String code, Long excludeId);

    /**
     * Compte le nombre total de types de cargaison
     * @return Nombre total d'enregistrements
     */
    long countCargoTypes();

    /**
     * Récupère les statistiques groupées par code
     * @return Map contenant les codes et leur nombre d'occurrences
     */
    Map<String, Long> getStatsByCode();
}