// Mise à jour de l'entité Terminal.java
package com.marsamaroc.terminalservice.entity;

import com.marsamaroc.terminalservice.enums.TerminalStatus;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "terminals")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Terminal {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false, length = 10)
    private String code;

    @Column(nullable = false, length = 100)
    private String designation;

    @Column(length = 500)
    private String description;

    @Column(name = "port_id", nullable = false)
    private Long portId;

    @Column(name = "cargo_type_code", nullable = false)
    private String cargoTypeCode;

    // === CHAMPS DIMENSIONS ===
    @Column(nullable = false)
    private Double longueur;

    @Column(nullable = false)
    private Double largeur;

    @Column(nullable = false)
    private Double profondeur;

    @Column(name = "capacite_maximale", nullable = false)
    private Long capaciteMaximale;

    @Column(length = 1000)
    private String equipements;

    // === CHAMP STATUT ===
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TerminalStatus statut = TerminalStatus.ACTIF;

    // === NOUVELLE RELATION AVEC QUAIS ===
    /**
     * Liste des quais de ce terminal
     */
    @OneToMany(mappedBy = "terminal", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Quai> quais = new ArrayList<>();

    // === CHAMPS DE TRAÇABILITÉ ===
    @Column(name = "created_by", length = 50)
    private String createdBy;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime dateCreation;

    @Column(name = "updated_by", length = 50)
    private String updatedBy;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime dateModification;

    // === MÉTHODES UTILITAIRES EXISTANTES ===

    /**
     * Calcule le volume du terminal
     */
    public Double calculateVolume() {
        if (longueur != null && largeur != null && profondeur != null) {
            return longueur * largeur * profondeur;
        }
        return 0.0;
    }

    /**
     * Vérifie si le terminal est opérationnel
     */
    public boolean isOperational() {
        return statut != null && statut.isOperational();
    }

    /**
     * Calcule l'efficacité du terminal (capacité / volume)
     */
    public Double calculateEfficiency() {
        Double volume = calculateVolume();
        if (volume > 0 && capaciteMaximale != null) {
            return capaciteMaximale / volume;
        }
        return 0.0;
    }

    // === NOUVELLES MÉTHODES POUR LA GESTION DES QUAIS ===

    /**
     * Ajoute un quai à ce terminal
     */
    public void addQuai(Quai quai) {
        quais.add(quai);
        quai.setTerminal(this);
    }

    /**
     * Supprime un quai de ce terminal
     */
    public void removeQuai(Quai quai) {
        quais.remove(quai);
        quai.setTerminal(null);
    }

    /**
     * Obtient le nombre de quais dans ce terminal
     */
    public int getNombreQuais() {
        return quais != null ? quais.size() : 0;
    }

    /**
     * Obtient le nombre total de parcs dans ce terminal
     */
    public int getNombreParcs() {
        return quais != null ?
                quais.stream().mapToInt(Quai::getNombreParcs).sum() : 0;
    }

    /**
     * Vérifie si le terminal a des quais
     */
    public boolean hasQuais() {
        return quais != null && !quais.isEmpty();
    }

    /**
     * Obtient tous les parcs du terminal (via les quais)
     */
    public List<Parc> getAllParcs() {
        if (quais == null) {
            return new ArrayList<>();
        }
        return quais.stream()
                .flatMap(quai -> quai.getParcs().stream())
                .collect(java.util.stream.Collectors.toList());
    }

    @PrePersist
    protected void onCreate() {
        if (statut == null) {
            statut = TerminalStatus.ACTIF;
        }
        if (dateCreation == null) {
            dateCreation = LocalDateTime.now();
        }
    }

    @PreUpdate
    protected void onUpdate() {
        dateModification = LocalDateTime.now();
    }

    @Override
    public String toString() {
        return "Terminal{" +
                "id=" + id +
                ", code='" + code + '\'' +
                ", designation='" + designation + '\'' +
                ", portId=" + portId +
                ", cargoTypeCode='" + cargoTypeCode + '\'' +
                ", statut=" + statut +
                ", nombreQuais=" + getNombreQuais() +
                ", nombreParcs=" + getNombreParcs() +
                '}';
    }
}