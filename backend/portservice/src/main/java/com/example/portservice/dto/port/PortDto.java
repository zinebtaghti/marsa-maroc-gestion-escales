package com.example.portservice.dto.port;
import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;


import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PortDto {

    private Long id;
    private String code;
    private String designation;

    // Informations dérivées
    private String countryCode; // 2 premières lettres (MA)
    private String portCode;    // 3 dernières lettres (CAS)

    // Informations de traçabilité
    private String createdBy;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime createdAt;

    private String updatedBy;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime updatedAt;
}