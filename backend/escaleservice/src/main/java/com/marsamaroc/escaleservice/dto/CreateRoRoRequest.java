package com.marsamaroc.escaleservice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class CreateRoRoRequest {
    @NotNull(message = "L'ID du connaissement est obligatoire")
    private Long connaissementId;

    @NotBlank(message = "Le numéro VNM est obligatoire")
    private String numeroVNM;

    @NotBlank(message = "La marque est obligatoire")
    private String marque;

    @NotBlank(message = "Le modèle est obligatoire")
    private String modele;

    private BigDecimal poids;

    // ✅ SEUL nombreUnite pour les RoRo
    private Integer nombreUnite;
}