package com.marsamaroc.escaleservice.dto;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UpdateEscaleRequest {

    @NotNull(message = "L'ID du navire est requis")
    private Long navireId;

    @NotNull(message = "L'ID du terminal est requis")
    private Long terminalId;

    @NotNull(message = "La date d'arrivée prévue est requise")
    private LocalDateTime dateArriveePrevue;

    private LocalDateTime dateDepartPrevue;

    private LocalDateTime dateArriveeReelle;

    private LocalDateTime dateDepartReelle;

    private String documentAd;

    private String documentDap;

    private String observations;
}