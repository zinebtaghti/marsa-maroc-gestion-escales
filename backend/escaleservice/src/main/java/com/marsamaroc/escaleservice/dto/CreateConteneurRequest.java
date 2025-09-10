package com.marsamaroc.escaleservice.dto;

import com.marsamaroc.escaleservice.enums.EtatChargement;
import com.marsamaroc.escaleservice.enums.QuodISO;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class CreateConteneurRequest {
    @NotNull(message = "L'ID du connaissement est obligatoire")
    private Long connaissementId;

    @NotBlank(message = "Le numéro de conteneur est obligatoire")
    @Pattern(regexp = "[A-Z]{4}\\d{7}", message = "Le numéro de conteneur doit avoir le format: 4 lettres majuscules + 7 chiffres")
    private String numeroConteneur;

    @NotNull(message = "Le QuodISO est obligatoire")
    private QuodISO quodISO;

    private Boolean horsGabarit = false;

    private String part;

    private String numeroScelle;

    private BigDecimal tare;

    private BigDecimal poidsBrut;

    @NotNull(message = "L'état de chargement est obligatoire")
    private EtatChargement etatChargement;

    // ✅ SEUL le tonnage pour les conteneurs
    private BigDecimal tonnage;
}