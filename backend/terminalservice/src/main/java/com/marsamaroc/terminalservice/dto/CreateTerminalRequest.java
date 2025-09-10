package com.marsamaroc.terminalservice.dto;

import com.marsamaroc.terminalservice.enums.TerminalStatus;
import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreateTerminalRequest {

    @NotBlank(message = "Le code du terminal est requis")
    @Size(min = 3, max = 10, message = "Le code doit contenir entre 3 et 10 caractères")
    @Pattern(regexp = "^[A-Z0-9]+$", message = "Le code ne peut contenir que des lettres majuscules et des chiffres")
    private String code;

    @NotBlank(message = "La désignation est requise")
    @Size(min = 3, max = 100, message = "La désignation doit contenir entre 3 et 100 caractères")
    private String designation;

    @Size(max = 500, message = "La description ne peut pas dépasser 500 caractères")
    private String description;

    @NotNull(message = "L'ID du port est requis")
    private Long portId;

    // 🔥 CHANGEMENT: String au lieu d'enum
    @NotBlank(message = "Le type de marchandise est requis")
    private String cargoTypeCode;

    @NotNull(message = "La longueur est requise")
    @DecimalMin(value = "1.0", message = "La longueur doit être supérieure à 1 mètre")
    @DecimalMax(value = "10000.0", message = "La longueur ne peut pas dépasser 10000 mètres")
    private Double longueur;

    @NotNull(message = "La largeur est requise")
    @DecimalMin(value = "1.0", message = "La largeur doit être supérieure à 1 mètre")
    @DecimalMax(value = "10000.0", message = "La largeur ne peut pas dépasser 10000 mètres")
    private Double largeur;

    @NotNull(message = "La profondeur est requise")
    @DecimalMin(value = "1.0", message = "La profondeur doit être supérieure à 1 mètre")
    @DecimalMax(value = "100.0", message = "La profondeur ne peut pas dépasser 100 mètres")
    private Double profondeur;

    @NotNull(message = "La capacité maximale est requise")
    @Min(value = 1, message = "La capacité doit être supérieure à 1 tonne")
    @Max(value = 10000000, message = "La capacité ne peut pas dépasser 10 millions de tonnes")
    private Long capaciteMaximale;

    private String equipements;

    @NotNull(message = "Le statut est requis")
    private TerminalStatus statut;
}