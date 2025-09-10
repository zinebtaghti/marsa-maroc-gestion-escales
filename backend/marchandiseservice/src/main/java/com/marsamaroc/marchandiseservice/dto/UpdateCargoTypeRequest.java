package com.marsamaroc.marchandiseservice.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UpdateCargoTypeRequest {

    @NotBlank(message = "La désignation est requise")
    private String designation;

    private String description;
}