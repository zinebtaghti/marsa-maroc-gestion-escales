package com.marsamaroc.terminalservice.dto.parc;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

/**
 * DTO pour la création d'un nouveau parc
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreateParcRequest {

    @NotBlank(message = "Le code du parc est obligatoire")
    @Size(min = 3, max = 3, message = "Le code du parc doit contenir exactement 3 caractères")
    @Pattern(regexp = "^[A-Z0-9]{3}$", message = "Le code du parc doit contenir 3 caractères alphanumériques majuscules")
    private String code;

    @NotBlank(message = "La désignation du parc est obligatoire")
    @Size(min = 3, max = 100, message = "La désignation doit contenir entre 3 et 100 caractères")
    private String designation;
}