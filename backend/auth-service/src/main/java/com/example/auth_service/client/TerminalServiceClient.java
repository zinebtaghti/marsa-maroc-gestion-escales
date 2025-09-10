package com.example.auth_service.client;

import com.example.auth_service.config.FeignConfig;
import com.example.auth_service.dto.TerminalDto;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.List;

@FeignClient(
        name = "terminal-service",
        url = "${services.terminal-service.url:http://localhost:8084}",
        configuration = FeignConfig.class
)
public interface TerminalServiceClient {

    /**
     * Récupère un terminal par son ID
     */
    @GetMapping("/api/terminals/{id}")
    TerminalDto getTerminalById(@PathVariable("id") Long id);

    /**
     * Récupère un terminal par son code
     */
    @GetMapping("/api/terminals/code/{code}")
    TerminalDto getTerminalByCode(@PathVariable("code") String code);

    /**
     * Récupère tous les terminaux d'un port
     */
    @GetMapping("/api/terminals/port/{portId}")
    List<TerminalDto> getTerminalsByPortId(@PathVariable("portId") Long portId);

    /**
     * Récupère tous les terminaux
     */
    @GetMapping("/api/terminals")
    List<TerminalDto> getAllTerminals();

    /**
     * Vérifie si un terminal existe
     */
    default boolean terminalExists(Long terminalId) {
        try {
            return getTerminalById(terminalId) != null;
        } catch (Exception e) {
            return false;
        }
    }

    /**
     * Récupère le port d'un terminal
     */
    default Long getTerminalPortId(Long terminalId) {
        try {
            TerminalDto terminal = getTerminalById(terminalId);
            return terminal != null ? terminal.getPortId() : null;
        } catch (Exception e) {
            return null;
        }
    }
}