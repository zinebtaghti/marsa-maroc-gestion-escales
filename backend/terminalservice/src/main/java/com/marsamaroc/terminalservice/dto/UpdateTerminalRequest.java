package com.marsamaroc.terminalservice.dto;

import com.marsamaroc.terminalservice.enums.TerminalStatus;
import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UpdateTerminalRequest {

    @Size(min = 3, max = 100, message = "La désignation doit contenir entre 3 et 100 caractères")
    private String designation;

    @Size(max = 500, message = "La description ne peut pas dépasser 500 caractères")
    private String description;

    // 🔥 CHANGEMENT: String au lieu d'enum
    private String cargoTypeCode;

    @DecimalMin(value = "1.0", message = "La longueur doit être supérieure à 1 mètre")
    @DecimalMax(value = "10000.0", message = "La longueur ne peut pas dépasser 10000 mètres")
    private Double longueur;

    @DecimalMin(value = "1.0", message = "La largeur doit être supérieure à 1 mètre")
    @DecimalMax(value = "10000.0", message = "La largeur ne peut pas dépasser 10000 mètres")
    private Double largeur;

    @DecimalMin(value = "1.0", message = "La profondeur doit être supérieure à 1 mètre")
    @DecimalMax(value = "100.0", message = "La profondeur ne peut pas dépasser 100 mètres")
    private Double profondeur;

    @Min(value = 1, message = "La capacité doit être supérieure à 1 tonne")
    @Max(value = 10000000, message = "La capacité ne peut pas dépasser 10 millions de tonnes")
    private Long capaciteMaximale;

    private String equipements;

    private TerminalStatus statut;
}
