package com.marsamaroc.escaleservice.entity;

import com.marsamaroc.escaleservice.enums.TypeContenant;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "connaissement")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Connaissement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "numero_connaissement", nullable = false)
    private String numeroConnaissement;

    @Column(name = "visite_maritime_id", nullable = false)
    private Long visiteMaritimeId;

    @Column(name = "navire_id", nullable = false)
    private Long navireId;

    @Column(name = "agent_maritime_id", nullable = false)
    private Long agentMaritimeId;

    @Column(name = "sens_trafic", nullable = false)
    private String sensTrafic;

    @Column(name = "port_provenance_id", nullable = false)
    private Long portProvenanceId;

    @Column(name = "port_destination_id", nullable = false)
    private Long portDestinationId;

    @Enumerated(EnumType.STRING)
    @Column(name = "type_contenant", nullable = false)
    private TypeContenant typeContenant;

    // ✅ Tous les champs restent pour le connaissement mais un seul sera rempli selon le type
    @Column(name = "quantite_unite")
    private Integer quantiteUnite; // Pour RORO

    @Column(name = "tonnage", precision = 10, scale = 2)
    private BigDecimal tonnage; // Pour CONTENEUR

    @Column(name = "volume", precision = 10, scale = 2)
    private BigDecimal volume; // Pour DIVERS

    @OneToMany(mappedBy = "connaissement", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private Set<Conteneur> conteneurs = new HashSet<>();

    @OneToMany(mappedBy = "connaissement", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private Set<RoRo> roRos = new HashSet<>();

    @OneToMany(mappedBy = "connaissement", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private Set<Divers> divers = new HashSet<>();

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

    // ✅ Méthodes utilitaires pour récupérer la valeur selon le type
    public Object getValeurSelonType() {
        return switch (typeContenant) {
            case RORO -> quantiteUnite;
            case CONTENEUR -> tonnage;
            case DIVERS -> volume;
        };
    }

    public String getLibelleValeurSelonType() {
        return switch (typeContenant) {
            case RORO -> "Nombre d'unités";
            case CONTENEUR -> "Tonnage";
            case DIVERS -> "Volume";
        };
    }

    public boolean isImport() {
        return "IMPORT".equalsIgnoreCase(sensTrafic);
    }

    public boolean isExport() {
        return "EXPORT".equalsIgnoreCase(sensTrafic);
    }

    public String getTypeContenantDescription() {
        return typeContenant != null ? typeContenant.getDescription() : null;
    }
}