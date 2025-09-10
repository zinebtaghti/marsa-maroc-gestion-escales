package com.marsamaroc.escaleservice.dto;

import com.marsamaroc.escaleservice.enums.TypeContenant;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class CreateConnaissementRequest {
    @NotNull(message = "L'ID de la visite maritime est obligatoire")
    private Long visiteMaritimeId;

    @NotBlank(message = "Le numéro de connaissement est obligatoire")
    private String numeroConnaissement;

    @NotNull(message = "Le type de contenant est obligatoire")
    private TypeContenant typeContenant;

    // ✅ Tous les champs restent disponibles, un seul sera rempli selon le type
    private Integer quantiteUnite; // Pour RORO uniquement
    private BigDecimal tonnage;    // Pour CONTENEUR uniquement
    private BigDecimal volume;     // Pour DIVERS uniquement

    // ✅ Méthode de validation personnalisée
    public boolean isValid() {
        return switch (typeContenant) {
            case RORO -> quantiteUnite != null && tonnage == null && volume == null;
            case CONTENEUR -> tonnage != null && quantiteUnite == null && volume == null;
            case DIVERS -> volume != null && quantiteUnite == null && tonnage == null;
        };
    }

    public String getValidationMessage() {
        return switch (typeContenant) {
            case RORO -> "Pour un connaissement RoRo, seul le nombre d'unités doit être renseigné";
            case CONTENEUR -> "Pour un connaissement Conteneur, seul le tonnage doit être renseigné";
            case DIVERS -> "Pour un connaissement Divers, seul le volume doit être renseigné";
        };
    }
}