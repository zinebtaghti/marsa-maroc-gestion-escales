package com.marsamaroc.escaleservice.entity;

import com.marsamaroc.escaleservice.enums.StatutVisiteMaritime;
import com.marsamaroc.escaleservice.enums.TypeVisite;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "visite_maritime")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class VisiteMaritime {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "numero_visite", unique = true, nullable = false, length = 12)
    private String numeroVisite;

    @Column(name = "navire_id", nullable = false)
    private Long navireId;

    @Column(name = "terminal_id", nullable = false)
    private Long terminalId;

    @Column(name = "agent_maritime_id", nullable = false)
    private Long agentMaritimeId;

    @Column(name = "date_eta", nullable = false)
    private LocalDateTime dateEta;

    @Column(name = "date_etd")
    private LocalDateTime dateEtd;

    // AJOUTÉ: Champ type de visite
    @Enumerated(EnumType.STRING)
    @Column(name = "type_visite", nullable = false)
    private TypeVisite typeVisite;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatutVisiteMaritime statut = StatutVisiteMaritime.PREVUE;

    // Relations avec AD et DAP
    @OneToOne(cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    @JoinColumn(name = "ad_id")
    private AD ad;

    @OneToOne(cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    @JoinColumn(name = "dap_id")
    private DAP dap;

    @Column(name = "observations", columnDefinition = "TEXT")
    private String observations;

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
    public boolean isImport() {
        return TypeVisite.IMPORT.equals(typeVisite);
    }

    public boolean isExport() {
        return TypeVisite.EXPORT.equals(typeVisite);
    }

    public String getTypeVisiteDescription() {
        return typeVisite != null ? typeVisite.getDescription() : null;
    }

    public boolean hasAD() {
        return ad != null;
    }

    public boolean hasDAP() {
        return dap != null;
    }

    public boolean isComplete() {
        return hasAD() && hasDAP();
    }

    /**
     * Vérifie si la visite peut être modifiée
     */
    public boolean canBeModified() {
        return statut != StatutVisiteMaritime.CLOTUREE &&
                statut != StatutVisiteMaritime.ANNULEE;
    }

    /**
     * Vérifie si la visite peut être activée
     */
    public boolean canBeActivated() {
        return statut == StatutVisiteMaritime.VALIDEE && hasDAP();
    }

    /**
     * Vérifie si la visite peut être clôturée
     */
    public boolean canBeClosed() {
        return statut == StatutVisiteMaritime.ACTIVEE;
    }

    /**
     * Récupère les données de dates depuis l'AD ou le DAP selon disponibilité
     */
    public LocalDateTime getEffectiveDateEta() {
        if (dap != null && dap.getDateEta() != null) {
            return dap.getDateEta();
        } else if (ad != null && ad.getDateEta() != null) {
            return ad.getDateEta();
        }
        return dateEta;
    }

    /**
     * Récupère la date ETD depuis le DAP si disponible
     */
    public LocalDateTime getEffectiveDateEtd() {
        if (dap != null && dap.getDateEtd() != null) {
            return dap.getDateEtd();
        }
        return dateEtd;
    }

    /**
     * Retourne le type de visite effectif (du DAP si disponible, sinon de l'AD)
     */
    public TypeVisite getEffectiveTypeVisite() {
        if (dap != null && dap.getTypeVisite() != null) {
            return dap.getTypeVisite();
        } else if (ad != null && ad.getTypeVisite() != null) {
            return ad.getTypeVisite();
        }
        return typeVisite;
    }

    /**
     * Calcule la durée prévue de la visite en heures
     */
    public Long getDureePreyueHeures() {
        LocalDateTime eta = getEffectiveDateEta();
        LocalDateTime etd = getEffectiveDateEtd();

        if (eta != null && etd != null) {
            return java.time.Duration.between(eta, etd).toHours();
        }
        return null;
    }
}
