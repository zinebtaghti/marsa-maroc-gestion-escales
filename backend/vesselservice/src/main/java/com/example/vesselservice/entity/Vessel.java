package com.example.vesselservice.entity;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedBy;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedBy;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Entité Vessel - Représente un navire dans le système Marsa Maroc
 *
 * Chaque navire est identifié par un numéro LLOYD unique et contient
 * toutes les informations nécessaires pour les opérations portuaires
 */
@Entity
@Table(name = "vessels")
@Data
@NoArgsConstructor
@AllArgsConstructor
@EntityListeners(AuditingEntityListener.class)
public class Vessel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Numéro LLOYD - Identifiant international unique du navire
     * Format: Alphanumérique, ex: LLOYD123456789
     */
    @Column(name = "lloyd_number", nullable = false, unique = true, length = 20)
    private String lloydNumber;

    /**
     * Nom du navire
     * Ex: "MSC Splendida", "CMA CGM Marco Polo"
     */
    @Column(name = "name", nullable = false, length = 100)
    private String name;

    /**
     * Longueur du navire en mètres
     * Précision: 2 décimales
     */
    @Column(name = "length", nullable = false, precision = 8, scale = 2)
    private BigDecimal length;

    /**
     * Largeur du navire en mètres
     * Précision: 2 décimales
     */
    @Column(name = "width", nullable = false, precision = 8, scale = 2)
    private BigDecimal width;

    /**
     * Tirant d'eau maximal en mètres
     * Profondeur maximale que peut avoir le navire
     * Précision: 2 décimales
     */
    @Column(name = "max_draft", nullable = false, precision = 8, scale = 2)
    private BigDecimal maxDraft;

    // === Attributs de traçabilité ===

    /**
     * Utilisateur qui a créé le navire
     */
    @CreatedBy
    @Column(name = "created_by", nullable = false, length = 50)
    private String createdBy;

    /**
     * Date et heure de création du navire
     */
    @CreatedDate
    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    /**
     * Utilisateur qui a effectué la dernière modification
     */
    @LastModifiedBy
    @Column(name = "updated_by", length = 50)
    private String updatedBy;

    /**
     * Date et heure de la dernière modification
     */
    @LastModifiedDate
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    // === Méthodes utilitaires ===

    /**
     * Calcule la surface approximative du navire (longueur × largeur)
     * @return Surface en mètres carrés
     */
    public BigDecimal calculateSurface() {
        if (length != null && width != null) {
            return length.multiply(width);
        }
        return BigDecimal.ZERO;
    }

    /**
     * Détermine la catégorie de taille du navire
     * @return Catégorie de taille
     */
    public String getSizeCategory() {
        if (length == null) return "UNKNOWN";

        double lengthValue = length.doubleValue();
        if (lengthValue < 100) return "SMALL";
        else if (lengthValue < 200) return "MEDIUM";
        else if (lengthValue < 300) return "LARGE";
        else return "EXTRA_LARGE";
    }

    /**
     * Vérifie si le navire peut accoster dans un port avec un tirant d'eau donné
     * @param portDraft Tirant d'eau disponible au port
     * @return true si le navire peut accoster
     */
    public boolean canDockAt(BigDecimal portDraft) {
        return maxDraft != null && portDraft != null &&
                maxDraft.compareTo(portDraft) <= 0;
    }

    @Override
    public String toString() {
        return "Vessel{" +
                "id=" + id +
                ", lloydNumber='" + lloydNumber + '\'' +
                ", name='" + name + '\'' +
                ", length=" + length +
                ", width=" + width +
                ", maxDraft=" + maxDraft +
                ", createdBy='" + createdBy + '\'' +
                ", createdAt=" + createdAt +
                '}';
    }
}