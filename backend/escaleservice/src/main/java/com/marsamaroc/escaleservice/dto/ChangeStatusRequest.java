package com.marsamaroc.escaleservice.dto;

import com.marsamaroc.escaleservice.enums.StatutEscale;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ChangeStatusRequest {

    @NotNull(message = "Le nouveau statut est requis")
    private StatutEscale nouveauStatut;

    private String motif;
}