package com.marsamaroc.escaleservice.dto;

import com.marsamaroc.escaleservice.enums.StatutVisiteMaritime;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ChangeVisiteStatusRequest {

    @NotNull(message = "Le nouveau statut est requis")
    private StatutVisiteMaritime nouveauStatut;

    private String motif;
}