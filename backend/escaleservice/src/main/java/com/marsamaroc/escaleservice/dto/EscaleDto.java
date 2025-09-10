package com.marsamaroc.escaleservice.dto;
import com.marsamaroc.escaleservice.enums.StatutEscale;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class EscaleDto {
    private Long id;
    private String numero;
    private Long navireId;
    private NavireDto navire;
    private Long terminalId;
    private TerminalDto terminal;
    private LocalDateTime dateArriveePrevue;
    private LocalDateTime dateArriveeReelle;
    private LocalDateTime dateDepartPrevue;
    private LocalDateTime dateDepartReelle;
    private StatutEscale statut;
    private String documentAd;
    private String documentDap;
    private String observations;
    private String createdBy;
    private LocalDateTime createdAt;
    private String updatedBy;
    private LocalDateTime updatedAt;

    // Constructeur depuis entité
    public EscaleDto(com.marsamaroc.escaleservice.entity.Escale escale) {
        this.id = escale.getId();
        this.numero = escale.getNumero();
        this.navireId = escale.getNavireId();
        this.terminalId = escale.getTerminalId();
        this.dateArriveePrevue = escale.getDateArriveePrevue();
        this.dateArriveeReelle = escale.getDateArriveeReelle();
        this.dateDepartPrevue = escale.getDateDepartPrevue();
        this.dateDepartReelle = escale.getDateDepartReelle();
        this.statut = escale.getStatut();
        this.documentAd = escale.getDocumentAd();
        this.documentDap = escale.getDocumentDap();
        this.observations = escale.getObservations();
        this.createdBy = escale.getCreatedBy();
        this.createdAt = escale.getCreatedAt();
        this.updatedBy = escale.getUpdatedBy();
        this.updatedAt = escale.getUpdatedAt();
    }
}
