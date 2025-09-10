package com.marsamaroc.escaleservice.dto;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreateEscaleRequest {

    @NotNull(message = "L'ID du navire est requis")
    private Long navireId;

    @NotNull(message = "L'ID du terminal est requis")
    private Long terminalId;

    @NotNull(message = "La date d'arrivée prévue est requise")
    @Future(message = "La date d'arrivée prévue doit être dans le futur")
    private LocalDateTime dateArriveePrevue;

    private LocalDateTime dateDepartPrevue;

    private String documentAd;

    private String documentDap;

    private String observations;
}