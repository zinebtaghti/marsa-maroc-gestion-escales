package com.example.auth_service.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class ParcDto {
    private Long id;
    private String code;
    private String designation;
    private String description;
    private Long quaiId;
    private Double superficie;
    private Long capaciteMaximale;
    private String typeStockage;
    private String equipements;

    // Relations
    private QuaiDto quai;

    // Traçabilité
    private String createdBy;
    private LocalDateTime dateCreation;
    private String updatedBy;
    private LocalDateTime dateModification;
}