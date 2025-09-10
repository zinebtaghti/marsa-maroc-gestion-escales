package com.example.vesselservice.dto;

import jakarta.validation.constraints.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.math.BigDecimal;

/**
 * DTO pour la mise à jour d'un navire existant
 * Note: Le numéro LLOYD ne peut pas être modifié après création
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class UpdateVesselRequest {

    @NotBlank(message = "Le nom du navire est obligatoire")
    @Size(min = 2, max = 100, message = "Le nom doit contenir entre 2 et 100 caractères")
    private String name;

    @NotNull(message = "La longueur est obligatoire")
    @DecimalMin(value = "1.0", message = "La longueur doit être supérieure à 1 mètre")
    @DecimalMax(value = "500.0", message = "La longueur ne peut pas dépasser 500 mètres")
    @Digits(integer = 6, fraction = 2, message = "Format invalide pour la longueur")
    private BigDecimal length;

    @NotNull(message = "La largeur est obligatoire")
    @DecimalMin(value = "1.0", message = "La largeur doit être supérieure à 1 mètre")
    @DecimalMax(value = "100.0", message = "La largeur ne peut pas dépasser 100 mètres")
    @Digits(integer = 6, fraction = 2, message = "Format invalide pour la largeur")
    private BigDecimal width;

    @NotNull(message = "Le tirant d'eau maximal est obligatoire")
    @DecimalMin(value = "0.5", message = "Le tirant d'eau doit être supérieur à 0.5 mètre")
    @DecimalMax(value = "50.0", message = "Le tirant d'eau ne peut pas dépasser 50 mètres")
    @Digits(integer = 6, fraction = 2, message = "Format invalide pour le tirant d'eau")
    private BigDecimal maxDraft;
}