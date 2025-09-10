package com.marsamaroc.terminalservice.service;

import com.marsamaroc.terminalservice.client.PortFeignClient;
import com.marsamaroc.terminalservice.dto.PortDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class PortServiceClient {

    private final PortFeignClient portFeignClient;

    public PortDto getPortById(Long portId) {
        try {
            log.debug("🔍 Tentative de récupération du port avec ID: {}", portId);
            PortDto port = portFeignClient.getPortById(portId);

            if (port != null) {
                log.info("✅ Port récupéré avec succès: ID={}, Code={}, Name={}",
                        port.getId(), port.getCode(), port.getName());
            } else {
                log.warn("⚠️ Port trouvé mais null retourné pour ID: {}", portId);
            }

            return port;

        } catch (feign.FeignException.NotFound e) {
            log.error("❌ Port avec ID {} non trouvé (404): {}", portId, e.getMessage());
            return null;
        } catch (feign.FeignException e) {
            log.error("❌ Erreur Feign lors de la récupération du port {}: Status={}, Message={}",
                    portId, e.status(), e.getMessage());
            return null;
        } catch (Exception e) {
            log.error("❌ Erreur générale lors de la récupération du port {}: {}", portId, e.getMessage(), e);
            return null;
        }
    }
}
