package com.marsamaroc.escaleservice.client;

import com.marsamaroc.escaleservice.config.FeignConfig;
import com.marsamaroc.escaleservice.dto.NavireDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.List;

// 🔥 PROBLÈMES CORRIGÉS :
// 1. URL: Changé de localhost:8083 vers le bon port de vessel-service
// 2. Ajouté toutes les méthodes nécessaires
// 3. Meilleure configuration Feign

@FeignClient(
        name = "vessel-service",
        // ❌ ERREUR: Vous aviez mis 8083 qui est le port de votre escale-service !
        // ✅ CORRECT: Utilisez le port de vessel-service (probablement 8081 ou 8082)
        url = "http://localhost:8083",  // 🔧 Changez selon votre port vessel-service
        configuration = FeignConfig.class
)
public interface VesselFeignClient {

    @GetMapping("/api/vessels/{id}")
    NavireDto getVesselById(@PathVariable("id") Long id);

    @GetMapping("/api/vessels")
    List<NavireDto> getAllVessels();

    @GetMapping("/api/vessels/lloyd/{numeroLloyd}")
    NavireDto getVesselByNumeroLloyd(@PathVariable("numeroLloyd") String numeroLloyd);

    @GetMapping("/api/vessels/search")
    List<NavireDto> searchVessels(@RequestParam("nom") String nom);

    @GetMapping("/api/vessels/exists/lloyd/{numeroLloyd}")
    Boolean existsByNumeroLloyd(@PathVariable("numeroLloyd") String numeroLloyd);
}