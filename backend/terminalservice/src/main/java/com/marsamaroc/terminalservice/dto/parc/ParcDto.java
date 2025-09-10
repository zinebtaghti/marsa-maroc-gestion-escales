package com.marsamaroc.terminalservice.dto.parc;

import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.time.LocalDateTime;

/**
 * DTO pour représenter un parc dans les réponses API
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ParcDto {

    private Long id;
    private String code;
    private String designation;
    private String fullCode; // TERMINAL-QUAI-PARC (ex: T001-Q01-P01)

    // Informations du quai parent
    private Long quaiId;
    private String quaiCode;
    private String quaiDesignation;

    // Informations du terminal grand-parent
    private Long terminalId;
    private String terminalCode;
    private String terminalDesignation;

    // Informations de traçabilité
    private String createdBy;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime createdAt;

    private String updatedBy;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime updatedAt;
}