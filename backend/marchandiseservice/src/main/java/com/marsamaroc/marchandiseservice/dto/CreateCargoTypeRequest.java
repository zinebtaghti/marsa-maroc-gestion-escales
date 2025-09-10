package com.marsamaroc.marchandiseservice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CreateCargoTypeRequest {

    @NotBlank(message = "Le code est obligatoire")
    @Size(min = 2, max = 10, message = "Le code doit contenir entre 2 et 10 caractères")
    private String code; // Changé de CargoTypeCode vers String

    @NotBlank(message = "La désignation est obligatoire")
    @Size(min = 2, max = 100, message = "La désignation doit contenir entre 2 et 100 caractères")
    private String designation;

    @Size(max = 500, message = "La description ne peut pas dépasser 500 caractères")
    private String description;
}