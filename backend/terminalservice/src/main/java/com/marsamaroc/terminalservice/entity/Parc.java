package com.marsamaroc.terminalservice.entity;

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

/**
 * Entité Parc - Représente un parc (parquet) dans un quai
 *
 * Chaque parc appartient à un quai et constitue l'unité d'assignation
 * pour l'accostage des navires lors des escales
 * Le code du parc est unique au niveau du quai (ex: P01, P02, A01, B01)
 */
@Entity
@Table(name = "parcs", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"quai_id", "code"})
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@EntityListeners(AuditingEntityListener.class)
public class Parc {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Code unique du parc dans le quai - 3 caractères alphanumériques
     * Format: [TYPE][NUMERO] (ex: P01, P02, A01, B01, C01)
     * P = Parc général, A/B/C = Zones spécialisées
     */
    @Column(name = "code", nullable = false, length = 3)
    private String code;

    /**
     * Désignation complète du parc
     * Ex: "Parc Conteneurs A", "Zone Stockage B", "Parc Vrac Nord"
     */
    @Column(name = "designation", nullable = false, length = 100)
    private String designation;

    /**
     * Quai auquel appartient ce parc
     */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "quai_id", nullable = false)
    private Quai quai;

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
     * Obtient l'identifiant complet du parc (terminal + quai + parc)
     * @return Format: TERMINALCODE-QUAICODE-PARCCODE (ex: T001-Q01-P01)
     */
    public String getFullCode() {
        if (quai != null && quai.getTerminal() != null) {
            return quai.getTerminal().getCode() + "-" + quai.getCode() + "-" + code;
        }
        return code;
    }

    /**
     * Obtient le code du terminal parent
     */
    public String getTerminalCode() {
        return quai != null && quai.getTerminal() != null ? quai.getTerminal().getCode() : null;
    }

    /**
     * Obtient le code du quai parent
     */
    public String getQuaiCode() {
        return quai != null ? quai.getCode() : null;
    }

    /**
     * Obtient l'ID du terminal parent
     */
    public Long getTerminalId() {
        return quai != null && quai.getTerminal() != null ? quai.getTerminal().getId() : null;
    }

    @Override
    public String toString() {
        return "Parc{" +
                "id=" + id +
                ", code='" + code + '\'' +
                ", designation='" + designation + '\'' +
                ", quaiCode='" + (quai != null ? quai.getCode() : "null") + '\'' +
                ", terminalCode='" + getTerminalCode() + '\'' +
                ", createdBy='" + createdBy + '\'' +
                ", createdAt=" + createdAt +
                '}';
    }
}