package com.marsamaroc.escaleservice.service;

import com.marsamaroc.escaleservice.client.VesselFeignClient;
import com.marsamaroc.escaleservice.dto.NavireDto;
import feign.FeignException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class VesselServiceClient {

    private final VesselFeignClient vesselFeignClient;

    public NavireDto getVesselById(Long vesselId) {
        try {
            log.info("🚢 Appel vessel-service pour navire ID: {}", vesselId);

            NavireDto result = vesselFeignClient.getVesselById(vesselId);

            if (result != null) {
                log.info("✅ Navire récupéré avec succès: ID={}, Nom={}, Lloyd={}",
                        result.getId(), result.getNom(), result.getNumeroLloyd());
                return result;
            } else {
                log.warn("⚠️ Le vessel-service a retourné null pour navire ID: {}", vesselId);
                return createDefaultNavireDto(vesselId, "Service retourné null");
            }

        } catch (FeignException.NotFound e) {
            log.error("❌ Navire ID {} non trouvé (404). Vérifiez que ce navire existe dans vessel-service", vesselId);
            return createDefaultNavireDto(vesselId, "Navire non trouvé");

        } catch (FeignException.ServiceUnavailable e) {
            log.error("❌ Vessel-service indisponible (503). Vérifiez que le service est démarré");
            return createDefaultNavireDto(vesselId, "Service indisponible");

        } catch (FeignException.Unauthorized e) {
            log.error("❌ Non autorisé à accéder au vessel-service (401). Vérifiez la configuration JWT/Security");
            return createDefaultNavireDto(vesselId, "Non autorisé");

        } catch (FeignException e) {
            log.error("❌ Erreur Feign lors de la récupération du navire {}: Status={}, Message={}",
                    vesselId, e.status(), e.getMessage());
            return createDefaultNavireDto(vesselId, "Erreur Feign: " + e.status());

        } catch (Exception e) {
            log.error("❌ Erreur inattendue lors de la récupération du navire {}: {}",
                    vesselId, e.getMessage(), e);
            return createDefaultNavireDto(vesselId, "Erreur inattendue");
        }
    }

    public List<NavireDto> getAllVessels() {
        try {
            log.debug("Récupération de tous les navires");
            return vesselFeignClient.getAllVessels();
        } catch (Exception e) {
            log.error("Erreur lors de la récupération des navires: {}", e.getMessage());
            return List.of();
        }
    }

    public NavireDto getVesselByNumeroLloyd(String numeroLloyd) {
        try {
            log.debug("Récupération du navire avec numéro Lloyd: {}", numeroLloyd);
            return vesselFeignClient.getVesselByNumeroLloyd(numeroLloyd);
        } catch (Exception e) {
            log.error("Erreur lors de la récupération du navire avec numéro Lloyd {}: {}", numeroLloyd, e.getMessage());
            return null;
        }
    }

    public List<NavireDto> searchVessels(String nom) {
        try {
            log.debug("Recherche de navires avec nom: {}", nom);
            return vesselFeignClient.searchVessels(nom);
        } catch (Exception e) {
            log.error("Erreur lors de la recherche de navires: {}", e.getMessage());
            return List.of();
        }
    }

    public Boolean existsByNumeroLloyd(String numeroLloyd) {
        try {
            log.debug("Vérification existence navire avec numéro Lloyd: {}", numeroLloyd);
            return vesselFeignClient.existsByNumeroLloyd(numeroLloyd);
        } catch (Exception e) {
            log.error("Erreur lors de la vérification du navire avec numéro Lloyd {}: {}", numeroLloyd, e.getMessage());
            return false;
        }
    }

    /**
     * Crée un NavireDto par défaut avec des informations d'erreur
     */
    private NavireDto createDefaultNavireDto(Long vesselId, String errorReason) {
        NavireDto defaultDto = new NavireDto();
        defaultDto.setId(vesselId);
        defaultDto.setNom("⚠️ Erreur: " + errorReason);
        defaultDto.setNumeroLloyd("ERROR-" + vesselId);
        defaultDto.setLongueur(0.0);
        defaultDto.setLargeur(0.0);
        defaultDto.setTirantEauMaximal(0.0);

        log.warn("Création NavireDto par défaut pour ID {} avec raison: {}", vesselId, errorReason);
        return defaultDto;
    }

    /**
     * Méthode pour tester la connectivité au vessel-service
     */
    public boolean isVesselServiceAvailable() {
        try {
            vesselFeignClient.getAllVessels();
            return true;
        } catch (Exception e) {
            log.error("Vessel-service non disponible: {}", e.getMessage());
            return false;
        }
    }
}