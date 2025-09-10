package com.marsamaroc.escaleservice.client;

import com.marsamaroc.escaleservice.config.FeignConfig;
import com.marsamaroc.escaleservice.dto.UserProfileDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.List;
import java.util.Map;

@FeignClient(
        name = "auth-service",
        url = "${services.auth-service.url:http://localhost:8081}",
        configuration = FeignConfig.class
)
public interface UserServiceClient {

    /**
     * Récupère le profil utilisateur actuel
     */
    @GetMapping("/auth/profile/me")
    Map<String, Object> getCurrentProfile();

    /**
     * Récupère les terminaux accessibles par l'utilisateur connecté
     */
    @GetMapping("/auth/my-accessible-terminals")
    Map<String, Object> getMyAccessibleTerminals();

    /**
     * Valide le token et récupère les infos utilisateur
     */
    @GetMapping("/auth/validate")
    Map<String, Object> validateToken();
}