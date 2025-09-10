package com.marsamaroc.escaleservice.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UpdateAgentMaritimeRequest {

    @NotBlank(message = "Le code est requis")
    @Size(max = 10, message = "Le code ne doit pas dépasser 10 caractères")
    private String code;

    @NotBlank(message = "Le nom est requis")
    @Size(max = 100, message = "Le nom ne doit pas dépasser 100 caractères")
    private String nom;

    @Size(max = 15, message = "Le téléphone ne doit pas dépasser 15 caractères")
    private String telephone;

    @Email(message = "L'email doit être valide")
    @Size(max = 100, message = "L'email ne doit pas dépasser 100 caractères")
    private String email;

    @Size(max = 255, message = "L'adresse ne doit pas dépasser 255 caractères")
    private String adresse;

    @Size(max = 50, message = "La ville ne doit pas dépasser 50 caractères")
    private String ville;

    @Size(max = 10, message = "Le code postal ne doit pas dépasser 10 caractères")
    private String codePostal;

    @Size(max = 50, message = "Le pays ne doit pas dépasser 50 caractères")
    private String pays;

    private Boolean actif;
}