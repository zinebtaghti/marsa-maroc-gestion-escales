package com.example.portservice.dto.port;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

/**
 * DTO pour la mise à jour d'un port existant
 * Note: Le code ne peut pas être modifié après création
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class UpdatePortRequest {

    @NotBlank(message = "La désignation du port est obligatoire")
    @Size(min = 3, max = 100, message = "La désignation doit contenir entre 3 et 100 caractères")
    private String designation;
}