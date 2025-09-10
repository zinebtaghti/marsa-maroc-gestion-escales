package com.marsamaroc.terminalservice.dto.quai;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

/**
 * DTO pour la mise à jour d'un quai existant
 * Note: Le code ne peut pas être modifié après création
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class UpdateQuaiRequest {

    @NotBlank(message = "La désignation du quai est obligatoire")
    @Size(min = 3, max = 100, message = "La désignation doit contenir entre 3 et 100 caractères")
    private String designation;
}