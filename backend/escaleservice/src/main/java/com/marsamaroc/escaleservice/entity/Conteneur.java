package com.marsamaroc.escaleservice.entity;

import com.marsamaroc.escaleservice.enums.EtatChargement;
import com.marsamaroc.escaleservice.enums.QuodISO;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "conteneur")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Conteneur {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "connaissement_id", nullable = false)
    private Connaissement connaissement;

    @Column(name = "numero_conteneur", nullable = false, length = 11)
    private String numeroConteneur;

    @Enumerated(EnumType.STRING)
    @Column(name = "quod_iso", nullable = false)
    private QuodISO quodISO;

    @Column(name = "hors_gabarit", nullable = false)
    private Boolean horsGabarit = false;

    @Column(name = "part")
    private String part;

    @Column(name = "numero_scelle")
    private String numeroScelle;

    @Column(name = "tare", precision = 8, scale = 2)
    private BigDecimal tare;

    @Column(name = "poids_brut", precision = 8, scale = 2)
    private BigDecimal poidsBrut;

    @Enumerated(EnumType.STRING)
    @Column(name = "etat_chargement", nullable = false)
    private EtatChargement etatChargement;

    // ✅ SEUL le tonnage est conservé pour les conteneurs
    @Column(name = "tonnage", precision = 10, scale = 2)
    private BigDecimal tonnage;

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
    public BigDecimal getPoidsNet() {
        if (poidsBrut != null && tare != null) {
            return poidsBrut.subtract(tare);
        }
        return null;
    }

    public String getQuodISODescription() {
        return quodISO != null ? quodISO.getDescription() : null;
    }

    public String getTypeConteneur() {
        return quodISO != null ? quodISO.getType() : null;
    }

    public String getLongueurConteneur() {
        return quodISO != null ? quodISO.getLongueur() : null;
    }

    public boolean isValidNumeroConteneur() {
        if (numeroConteneur == null || numeroConteneur.length() != 11) {
            return false;
        }
        String lettres = numeroConteneur.substring(0, 4);
        if (!lettres.matches("[A-Z]{4}")) {
            return false;
        }
        String chiffres = numeroConteneur.substring(4);
        return chiffres.matches("\\d{7}");
    }
}
