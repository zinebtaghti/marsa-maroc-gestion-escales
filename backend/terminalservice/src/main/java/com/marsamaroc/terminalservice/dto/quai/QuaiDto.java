package com.marsamaroc.terminalservice.dto.quai;

import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.time.LocalDateTime;

/**
 * DTO pour représenter un quai dans les réponses API
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class QuaiDto {

    private Long id;
    private String code;
    private String designation;
    private String fullCode; // TERMINAL-QUAI (ex: T001-Q01)

    // Informations du terminal parent
    private Long terminalId;
    private String terminalCode;
    private String terminalDesignation;

    // Nombre de parcs dans ce quai
    private int nombreParcs;

    // Informations de traçabilité
    private String createdBy;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime createdAt;

    private String updatedBy;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime updatedAt;
}