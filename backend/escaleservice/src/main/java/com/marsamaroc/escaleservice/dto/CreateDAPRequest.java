package com.marsamaroc.escaleservice.dto;

import com.marsamaroc.escaleservice.enums.TypeVisite;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreateDAPRequest {

    @NotNull(message = "Le numéro DAP est requis")
    private String numeroDap;

    @NotNull(message = "L'ID du navire est requis")
    private Long navireId;

    @NotNull(message = "L'ID du terminal est requis")
    private Long terminalId;

    @NotNull(message = "L'ID de l'agent maritime est requis")
    private Long agentMaritimeId;

    @NotNull(message = "La date ETA est requise")
    private LocalDateTime dateEta;

    private LocalDateTime dateEtd;

    @NotNull(message = "Le type de visite est requis")
    private TypeVisite typeVisite;

    @NotNull(message = "L'ID du port de chargement est requis")
    private Long portChargementId;

    @NotNull(message = "L'ID du port de déchargement est requis")
    private Long portDechargementId;
}