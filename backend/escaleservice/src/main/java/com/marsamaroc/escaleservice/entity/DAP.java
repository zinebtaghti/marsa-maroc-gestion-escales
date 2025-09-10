package com.marsamaroc.escaleservice.entity;

import com.marsamaroc.escaleservice.enums.TypeVisite;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "dap")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DAP {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "numero_dap", nullable = false, unique = true)
    private String numeroDap;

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

    // Changé de String vers Long pour référencer les ports
    @Column(name = "port_chargement_id", nullable = false)
    private Long portChargementId;

    @Column(name = "port_dechargement_id", nullable = false)
    private Long portDechargementId;

    // Relation avec la visite maritime
    @OneToOne(mappedBy = "dap")
    private VisiteMaritime visiteMaritime;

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

    /**
     * Calcule la durée prévue de la visite en heures
     */
    public Long getDureePreyueHeures() {
        if (dateEta != null && dateEtd != null) {
            return java.time.Duration.between(dateEta, dateEtd).toHours();
        }
        return null;
    }
}