package com.marsamaroc.escaleservice.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "roro")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class RoRo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "connaissement_id", nullable = false)
    private Connaissement connaissement;

    @Column(name = "numero_vnm", nullable = false)
    private String numeroVNM;

    @Column(name = "marque", nullable = false)
    private String marque;

    @Column(name = "modele", nullable = false)
    private String modele;

    @Column(name = "poids", precision = 8, scale = 2)
    private BigDecimal poids;

    // ✅ SEUL nombreUnite est conservé pour les RoRo
    @Column(name = "nombre_unite")
    private Integer nombreUnite;

    // Données dénormalisées depuis le connaissement
    @Column(name = "port_provenance_id", nullable = false)
    private Long portProvenanceId;

    @Column(name = "port_destination_id", nullable = false)
    private Long portDestinationId;

    @Column(name = "agent_maritime_id", nullable = false)
    private Long agentMaritimeId;

    // Champs de traçabilité
    @Column(name = "created_by", nullable = false)
    private String createdBy;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_by")
    private String updatedBy;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        if (createdBy == null) {
            createdBy = "SYSTEM";
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    // Méthodes utilitaires
    public String getVehiculeDescription() {
        return String.format("%s %s", marque, modele);
    }
}