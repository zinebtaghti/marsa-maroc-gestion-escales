package com.marsamaroc.escaleservice.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * DTO Navire - Copie exacte du VesselDto du vessel-service
 * pour assurer la compatibilité parfaite
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class NavireDto {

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

    // 🔧 Méthodes utilitaires pour compatibilité avec votre code existant
    public String getNom() {
        return name;
    }

    public void setNom(String nom) {
        this.name = nom;
    }

    public String getNumeroLloyd() {
        return lloydNumber;
    }

    public void setNumeroLloyd(String numeroLloyd) {
        this.lloydNumber = numeroLloyd;
    }

    public Double getLongueur() {
        return length != null ? length.doubleValue() : null;
    }

    public void setLongueur(Double longueur) {
        this.length = longueur != null ? BigDecimal.valueOf(longueur) : null;
    }

    public Double getLargeur() {
        return width != null ? width.doubleValue() : null;
    }

    public void setLargeur(Double largeur) {
        this.width = largeur != null ? BigDecimal.valueOf(largeur) : null;
    }

    public Double getTirantEauMaximal() {
        return maxDraft != null ? maxDraft.doubleValue() : null;
    }

    public void setTirantEauMaximal(Double tirantEauMaximal) {
        this.maxDraft = tirantEauMaximal != null ? BigDecimal.valueOf(tirantEauMaximal) : null;
    }
}