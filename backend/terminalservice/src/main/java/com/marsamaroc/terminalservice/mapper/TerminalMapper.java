package com.marsamaroc.terminalservice.mapper;

import com.marsamaroc.terminalservice.dto.TerminalDto;
import com.marsamaroc.terminalservice.dto.PortDto;
import com.marsamaroc.terminalservice.dto.CargoTypeDto;
import com.marsamaroc.terminalservice.entity.Terminal;
import com.marsamaroc.terminalservice.client.PortFeignClient;
import com.marsamaroc.terminalservice.client.MarchandiseFeignClient;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
@Slf4j
public class TerminalMapper {

    private final PortFeignClient portFeignClient;
    private final MarchandiseFeignClient marchandiseFeignClient;

    /**
     * 🔥 Conversion Terminal -> TerminalDto avec enrichissement
     */
    public TerminalDto toDto(Terminal terminal) {
        TerminalDto dto = TerminalDto.fromEntity(terminal);
        return enrichTerminalDto(dto);
    }

    /**
     * 🔥 Conversion List<Terminal> -> List<TerminalDto> avec enrichissement
     */
    public List<TerminalDto> toDtoList(List<Terminal> terminals) {
        return terminals.stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    /**
     * 🔥 Enrichissement d'un TerminalDto
     */
    public TerminalDto enrichTerminalDto(TerminalDto terminalDto) {
        // Enrichir avec les données du port
        enrichWithPortData(terminalDto);

        // Enrichir avec les données du type de cargo
        enrichWithCargoTypeData(terminalDto);

        return terminalDto;
    }

    /**
     * 🔥 Enrichissement avec les données du port
     */
    private void enrichWithPortData(TerminalDto terminalDto) {
        if (terminalDto.getPortId() != null) {
            try {
                PortDto port = portFeignClient.getPortById(terminalDto.getPortId());
                terminalDto.withPort(port);
                log.debug("Port enrichi pour terminal {}: {}", terminalDto.getCode(), port.getName());
            } catch (Exception e) {
                log.warn("Impossible d'enrichir le port pour le terminal {}: {}",
                        terminalDto.getCode(), e.getMessage());

                // 🔥 Fallback avec mapping par défaut
                setDefaultPortData(terminalDto);
            }
        }
    }

    /**
     * 🔥 Enrichissement avec les données du type de cargo
     */
    private void enrichWithCargoTypeData(TerminalDto terminalDto) {
        if (terminalDto.getCargoTypeCode() != null) {
            try {
                CargoTypeDto cargoType = marchandiseFeignClient.getCargoTypeByCode(terminalDto.getCargoTypeCode());
                terminalDto.withCargoType(cargoType);
                log.debug("CargoType enrichi pour terminal {}: {}", terminalDto.getCode(), cargoType.getDesignation());
            } catch (Exception e) {
                log.warn("Impossible d'enrichir le type de cargo pour le terminal {}: {}",
                        terminalDto.getCode(), e.getMessage());

                // 🔥 Fallback avec mapping par défaut
                setDefaultCargoTypeData(terminalDto);
            }
        }
    }

    /**
     * 🔥 Fallback pour les données de port
     */
    private void setDefaultPortData(TerminalDto terminalDto) {
        // Mapping par défaut des ports courants au Maroc
        String portCode = getPortCodeFromId(terminalDto.getPortId());
        String portName = getPortNameFromCode(portCode);

        terminalDto.setPortCode(portCode);
        terminalDto.setPortDesignation(portName); // 🔥 Utilise le name du port
    }

    /**
     * 🔥 Fallback pour les données de type de cargo
     */
    private void setDefaultCargoTypeData(TerminalDto terminalDto) {
        String cargoTypeDesignation = getCargoTypeDesignationFromCode(terminalDto.getCargoTypeCode());
        terminalDto.setCargoTypeDesignation(cargoTypeDesignation);
    }

    /**
     * 🔥 Mapping par défaut Port ID -> Code
     */
    private String getPortCodeFromId(Long portId) {
        // Vous pouvez remplacer ceci par une requête à votre base de données
        switch (portId.intValue()) {
            case 1: return "MACAS";
            case 2: return "MATNR";
            case 3: return "MAAGD";
            case 4: return "MAESS";
            case 5: return "MANDR";
            case 6: return "MAJRF";
            default: return "PORT" + portId;
        }
    }

    /**
     * 🔥 Mapping par défaut Code Port -> Name (selon votre PortDto)
     */
    private String getPortNameFromCode(String portCode) {
        switch (portCode) {
            case "MACAS": return "Port de Casablanca";
            case "MATNR": return "Port de Tanger Med";
            case "MAAGD": return "Port d'Agadir";
            case "MAESS": return "Port d'Essaouira";
            case "MANDR": return "Port de Nador";
            case "MAJRF": return "Port de Jorf Lasfar";
            default: return "Port " + portCode;
        }
    }

    /**
     * 🔥 Mapping par défaut Code Cargo -> Désignation
     */
    private String getCargoTypeDesignationFromCode(String cargoTypeCode) {
        if (cargoTypeCode == null) return null;

        switch (cargoTypeCode) {
            case "CONTENEUR": return "Conteneurs";
            case "VRAC_SOLIDE": return "Vrac Solide";
            case "VRAC_LIQUIDE": return "Vrac Liquide";
            case "COLIS": return "Colis";
            case "AUTOMOBILE": return "Automobile";
            case "PASSAGERS": return "Passagers";
            default: return cargoTypeCode;
        }
    }
}