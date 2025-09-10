package com.example.portservice.dto.port;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

/**
 * DTO pour la création d'un nouveau port
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreatePortRequest {

    @NotBlank(message = "Le code du port est obligatoire")
    @Size(min = 5, max = 5, message = "Le code du port doit contenir exactement 5 caractères")
    @Pattern(regexp = "^[A-Z]{5}$", message = "Le code du port doit contenir 5 lettres majuscules")
    private String code;

    @NotBlank(message = "La désignation du port est obligatoire")
    @Size(min = 3, max = 100, message = "La désignation doit contenir entre 3 et 100 caractères")
    private String designation;
}