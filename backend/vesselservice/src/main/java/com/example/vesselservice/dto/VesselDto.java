package com.example.vesselservice.dto;
import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * DTO pour représenter un navire dans les réponses API
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class VesselDto {

    private Long id;
    private String lloydNumber;
    private String name;
    private BigDecimal length;
    private BigDecimal width;
    private BigDecimal maxDraft;

    // Informations calculées
    private BigDecimal surface;
    private String sizeCategory;

    // Informations de traçabilité
    private String createdBy;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime createdAt;

    private String updatedBy;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime updatedAt;
}