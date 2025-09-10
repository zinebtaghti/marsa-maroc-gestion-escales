package com.marsamaroc.escaleservice.entity;
import com.marsamaroc.escaleservice.enums.StatutEscale;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "escale")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Escale {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String numero;

    @Column(name = "navire_id", nullable = false)
    private Long navireId;

    @Column(name = "terminal_id", nullable = false)
    private Long terminalId;

    @Column(name = "date_arrivee_prevue", nullable = false)
    private LocalDateTime dateArriveePrevue;

    @Column(name = "date_arrivee_reelle")
    private LocalDateTime dateArriveeReelle;

    @Column(name = "date_depart_prevue")
    private LocalDateTime dateDepartPrevue;

    @Column(name = "date_depart_reelle")
    private LocalDateTime dateDepartReelle;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatutEscale statut = StatutEscale.PREVUE;

    @Column(name = "document_ad")
    private String documentAd;

    @Column(name = "document_dap")
    private String documentDap;

    @Column(length = 1000)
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
}
