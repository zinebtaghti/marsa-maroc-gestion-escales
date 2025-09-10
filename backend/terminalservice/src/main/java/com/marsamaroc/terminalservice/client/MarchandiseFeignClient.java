package com.marsamaroc.terminalservice.client;

import com.marsamaroc.terminalservice.config.FeignConfig;
import com.marsamaroc.terminalservice.dto.CargoTypeDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.List;

@FeignClient(name = "marchandise-service", configuration = FeignConfig.class)
public interface MarchandiseFeignClient {

    /**
     * 🔥 VERSION CORRIGÉE: String au lieu d'enum CargoTypeCode
     */
    @GetMapping("/api/cargo-types/code/{code}")
    CargoTypeDto getCargoTypeByCode(@PathVariable("code") String code);

    /**
     * 🔥 NOUVELLE MÉTHODE: Récupère tous les types de cargo
     */
    @GetMapping("/api/cargo-types")
    List<CargoTypeDto> getAllCargoTypes();
}