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
import java.util.ArrayList;
import java.util.List;

/**
 * Entité Quai - Représente un quai dans un terminal
 *
 * Chaque quai appartient à un terminal et peut contenir plusieurs parcs
 * Le code du quai est unique au niveau du terminal (ex: Q01, Q02, T01, T02)
 */
@Entity
@Table(name = "quais", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"terminal_id", "code"})
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@EntityListeners(AuditingEntityListener.class)
public class Quai {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Code unique du quai dans le terminal - 3 caractères alphanumériques
     * Format: [TYPE][NUMERO] (ex: Q01, Q02, T01, C01)
     * Q = Quai général, T = Terminal, C = Conteneurs
     */
    @Column(name = "code", nullable = false, length = 3)
    private String code;

    /**
     * Désignation complète du quai
     * Ex: "Quai Conteneurs Nord", "Terminal Passagers", "Quai Marchandises Sud"
     */
    @Column(name = "designation", nullable = false, length = 100)
    private String designation;

    /**
     * Terminal auquel appartient ce quai
     */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "terminal_id", nullable = false)
    private Terminal terminal;

    /**
     * Liste des parcs de ce quai
     */
    @OneToMany(mappedBy = "quai", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Parc> parcs = new ArrayList<>();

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
     * Ajoute un parc à ce quai
     */
    public void addParc(Parc parc) {
        parcs.add(parc);
        parc.setQuai(this);
    }

    /**
     * Supprime un parc de ce quai
     */
    public void removeParc(Parc parc) {
        parcs.remove(parc);
        parc.setQuai(null);
    }

    /**
     * Obtient l'identifiant complet du quai (terminal + quai)
     * @return Format: TERMINALCODE-QUAICODE (ex: T001-Q01)
     */
    public String getFullCode() {
        return terminal != null ? terminal.getCode() + "-" + code : code;
    }

    /**
     * Obtient le nombre de parcs dans ce quai
     */
    public int getNombreParcs() {
        return parcs != null ? parcs.size() : 0;
    }

    @Override
    public String toString() {
        return "Quai{" +
                "id=" + id +
                ", code='" + code + '\'' +
                ", designation='" + designation + '\'' +
                ", terminalCode='" + (terminal != null ? terminal.getCode() : "null") + '\'' +
                ", createdBy='" + createdBy + '\'' +
                ", createdAt=" + createdAt +
                '}';
    }
}