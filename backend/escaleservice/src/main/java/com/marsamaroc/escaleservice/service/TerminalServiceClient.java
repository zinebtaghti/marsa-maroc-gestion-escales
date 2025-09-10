package com.marsamaroc.escaleservice.service;

import com.marsamaroc.escaleservice.client.TerminalFeignClient;
import com.marsamaroc.escaleservice.dto.TerminalDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class TerminalServiceClient {

    private final TerminalFeignClient terminalFeignClient;

    public TerminalDto getTerminalById(Long terminalId) {
        try {
            log.debug("Récupération du terminal avec ID: {}", terminalId);
            return terminalFeignClient.getTerminalById(terminalId);
        } catch (Exception e) {
            log.error("Erreur lors de la récupération du terminal {}: {}", terminalId, e.getMessage());
            return null;
        }
    }

    public List<TerminalDto> getAllTerminals() {
        try {
            log.debug("Récupération de tous les terminaux");
            return terminalFeignClient.getAllTerminals();
        } catch (Exception e) {
            log.error("Erreur lors de la récupération de tous les terminaux: {}", e.getMessage());
            return List.of();
        }
    }

    public List<TerminalDto> getTerminalsByPortId(Long portId) {
        try {
            log.debug("Récupération des terminaux pour le port ID: {}", portId);
            return terminalFeignClient.getTerminalsByPortId(portId);
        } catch (Exception e) {
            log.error("Erreur lors de la récupération des terminaux du port {}: {}", portId, e.getMessage());
            return List.of();
        }
    }
}