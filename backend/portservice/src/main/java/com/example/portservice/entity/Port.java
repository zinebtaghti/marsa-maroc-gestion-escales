package com.example.portservice.entity;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedBy;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedBy;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Entité Port - Représente un port maritime dans le système Marsa Maroc
 *
 * Chaque port est identifié par un code unique de 5 caractères :
 * - 2 premières lettres : code pays (ex: MA pour Maroc)
 * - 3 dernières lettres : code du port (ex: CAS pour Casablanca)
 *
 * Exemple : MACAS = Port de Casablanca au Maroc
 */
@Entity
@Table(name = "ports")
@Data
@NoArgsConstructor
@AllArgsConstructor
@EntityListeners(AuditingEntityListener.class)
public class Port {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Code unique du port - 5 caractères alphabétiques
     * Format: [CODE_PAYS][CODE_PORT] (ex: MACAS, MATNG, MARAB)
     */
    @Column(name = "code", nullable = false, unique = true, length = 5)
    private String code;

    /**
     * Désignation complète du port
     * Ex: "Port de Casablanca", "Port Tanger Med", "Port de Rabat"
     */
    @Column(name = "designation", nullable = false, length = 100)
    private String designation;

    /**
     * Liste des quais de ce port
     */

    // === Attributs de traçabilité ===

    @CreatedBy
    @Column(name = "created_by", nullable = false, length = 50)
    private String createdBy;

    @CreatedDate
    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @LastModifiedBy
    @Column(name = "updated_by", length = 50)
    private String updatedBy;

    @LastModifiedDate
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    // === Méthodes utilitaires ===

    /**
     * Ajoute un quai à ce port
     */


    /**
     * Supprime un quai de ce port
     */


    /**
     * Extrait le code pays du code du port
     * @return Les 2 premières lettres du code (ex: "MA" pour "MACAS")
     */
    public String getCountryCode() {
        return code != null && code.length() >= 2 ? code.substring(0, 2) : "";
    }

    /**
     * Extrait le code spécifique du port
     * @return Les 3 dernières lettres du code (ex: "CAS" pour "MACAS")
     */
    public String getPortCode() {
        return code != null && code.length() >= 5 ? code.substring(2) : "";
    }

    @Override
    public String toString() {
        return "Port{" +
                "id=" + id +
                ", code='" + code + '\'' +
                ", designation='" + designation + '\'' +
                ", createdBy='" + createdBy + '\'' +
                ", createdAt=" + createdAt +
                '}';
    }
}
