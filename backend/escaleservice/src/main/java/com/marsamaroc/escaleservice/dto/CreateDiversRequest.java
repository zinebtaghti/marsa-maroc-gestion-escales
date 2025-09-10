package com.marsamaroc.escaleservice.dto;

import com.marsamaroc.escaleservice.enums.NatureMarchandise;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class CreateDiversRequest {
    @NotNull(message = "L'ID du connaissement est obligatoire")
    private Long connaissementId;

    @NotBlank(message = "Le code marchandise est obligatoire")
    private String codeMarchandise;

    private BigDecimal poids;

    @NotNull(message = "La nature de la marchandise est obligatoire")
    private NatureMarchandise natureMarchandise;

    // ✅ SEUL volume pour les marchandises diverses
    private BigDecimal volume;
}