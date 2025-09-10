package com.marsamaroc.escaleservice.entity;

import com.marsamaroc.escaleservice.enums.NatureMarchandise;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "divers")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Divers {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "connaissement_id", nullable = false)
    private Connaissement connaissement;

    @Column(name = "code_marchandise", nullable = false)
    private String codeMarchandise;

    @Column(name = "poids", precision = 10, scale = 2)
    private BigDecimal poids;

    @Enumerated(EnumType.STRING)
    @Column(name = "nature_marchandise", nullable = false)
    private NatureMarchandise natureMarchandise;

    // ✅ SEUL volume est conservé pour les marchandises diverses
    @Column(name = "volume", precision = 10, scale = 2)
    private BigDecimal volume;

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
    public String getNatureMarchandiseDescription() {
        return natureMarchandise != null ? natureMarchandise.getDescription() : null;
    }

    public boolean isDangerous() {
        return NatureMarchandise.DANGEREUX.equals(natureMarchandise);
    }

    public boolean isSpecial() {
        return NatureMarchandise.SPECIAL.equals(natureMarchandise);
    }
}