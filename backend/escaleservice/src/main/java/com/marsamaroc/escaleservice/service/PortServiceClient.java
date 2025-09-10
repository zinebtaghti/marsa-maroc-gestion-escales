package com.marsamaroc.escaleservice.service;

import com.marsamaroc.escaleservice.client.PortFeignClient;
import com.marsamaroc.escaleservice.dto.PortDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class PortServiceClient {

    private final PortFeignClient portFeignClient;

    public PortDto getPortById(Long portId) {
        try {
            log.debug("Récupération du port avec ID: {}", portId);
            return portFeignClient.getPortById(portId);
        } catch (Exception e) {
            log.error("Erreur lors de la récupération du port {}: {}", portId, e.getMessage());
            return null;
        }
    }

    public List<PortDto> getAllPorts() {
        try {
            log.debug("Récupération de tous les ports");
            return portFeignClient.getAllPorts();
        } catch (Exception e) {
            log.error("Erreur lors de la récupération des ports: {}", e.getMessage());
            return List.of();
        }
    }

    /**
     * Récupère les ports actifs (pour compatibilité avec le système de validation)
     * Dans votre cas, tous les ports sont considérés comme actifs
     */
    public List<PortDto> getActivePorts() {
        return getAllPorts();
    }

    public PortDto getPortByCode(String code) {
        try {
            log.debug("Récupération du port avec code: {}", code);
            return portFeignClient.getPortByCode(code);
        } catch (Exception e) {
            log.error("Erreur lors de la récupération du port avec code {}: {}", code, e.getMessage());
            return null;
        }
    }

    public Boolean existsByCode(String code) {
        try {
            log.debug("Vérification existence du port avec code: {}", code);
            return portFeignClient.existsByCode(code);
        } catch (Exception e) {
            log.error("Erreur lors de la vérification d'existence du port avec code {}: {}", code, e.getMessage());
            return false;
        }
    }

    public List<PortDto> searchPorts(String designation) {
        try {
            log.debug("Recherche de ports avec désignation: {}", designation);
            return portFeignClient.searchPorts(designation);
        } catch (Exception e) {
            log.error("Erreur lors de la recherche de ports: {}", e.getMessage());
            return List.of();
        }
    }

    public List<PortDto> getPortsByCountry(String countryCode) {
        try {
            log.debug("Récupération des ports du pays: {}", countryCode);
            return portFeignClient.getPortsByCountry(countryCode);
        } catch (Exception e) {
            log.error("Erreur lors de la récupération des ports du pays {}: {}", countryCode, e.getMessage());
            return List.of();
        }
    }

    /**
     * Valide qu'un port existe et est accessible
     */
    public boolean validatePortExists(Long portId) {
        try {
            PortDto port = getPortById(portId);
            return port != null && port.getId() != null;
        } catch (Exception e) {
            log.error("Erreur lors de la validation du port {}: {}", portId, e.getMessage());
            return false;
        }
    }

    /**
     * Retourne des informations de debug sur un port
     */
    public String getPortDebugInfo(Long portId) {
        try {
            PortDto port = getPortById(portId);
            if (port != null) {
                return String.format("Port[ID:%d, Code:%s, Designation:%s]",
                        port.getId(), port.getCode(), port.getDesignation());
            }
            return "Port non trouvé";
        } catch (Exception e) {
            return "Erreur: " + e.getMessage();
        }
    }
}