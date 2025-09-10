package com.marsamaroc.terminalservice.service;

import com.marsamaroc.terminalservice.client.MarchandiseFeignClient;
import com.marsamaroc.terminalservice.dto.CargoTypeDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class MarchandiseServiceClient {

    private final MarchandiseFeignClient marchandiseFeignClient;

    /**
     * 🔥 NOUVELLE VERSION: Récupère par code String au lieu d'enum
     */
    public CargoTypeDto getCargoTypeByCode(String cargoTypeCode) {
        try {
            log.debug("Récupération du type de marchandise avec code: {}", cargoTypeCode);
            return marchandiseFeignClient.getCargoTypeByCode(cargoTypeCode);
        } catch (Exception e) {
            log.error("Erreur lors de la récupération du type de marchandise {}: {}", cargoTypeCode, e.getMessage());
            return null;
        }
    }

    /**
     * 🔥 NOUVELLE MÉTHODE: Récupère tous les types de cargo disponibles
     */
    public List<CargoTypeDto> getAllCargoTypes() {
        try {
            log.debug("Récupération de tous les types de marchandises");
            return marchandiseFeignClient.getAllCargoTypes();
        } catch (Exception e) {
            log.error("Erreur lors de la récupération des types de marchandises: {}", e.getMessage());
            return List.of(); // Retourner liste vide en cas d'erreur
        }
    }

    /**
     * 🔥 MÉTHODE UTILITAIRE: Vérifie si un type de cargo existe
     */
    public boolean cargoTypeExists(String cargoTypeCode) {
        try {
            CargoTypeDto cargoType = getCargoTypeByCode(cargoTypeCode);
            return cargoType != null;
        } catch (Exception e) {
            log.error("Erreur lors de la vérification du type de marchandise {}: {}", cargoTypeCode, e.getMessage());
            return false;
        }
    }
}