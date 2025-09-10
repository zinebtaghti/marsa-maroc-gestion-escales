package com.marsamaroc.escaleservice.dto;

import com.marsamaroc.escaleservice.entity.AgentMaritime;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
public class AgentMaritimeDto {
    private Long id;
    private String code;
    private String nom;
    private String telephone;
    private String email;
    private String adresse;
    private String ville;
    private String codePostal;
    private String pays;
    private Boolean actif;
    private String createdBy;
    private String updatedBy;
    private LocalDateTime createdAt;    // MODIFIÉ
    private LocalDateTime updatedAt;    // MODIFIÉ

    public AgentMaritimeDto(AgentMaritime entity) {
        this.id = entity.getId();
        this.code = entity.getCode();
        this.nom = entity.getNom();
        this.telephone = entity.getTelephone();
        this.email = entity.getEmail();
        this.adresse = entity.getAdresse();
        this.ville = entity.getVille();
        this.codePostal = entity.getCodePostal();
        this.pays = entity.getPays();
        this.actif = entity.getActif();
        this.createdBy = entity.getCreatedBy();
        this.updatedBy = entity.getUpdatedBy();
        this.createdAt = entity.getCreatedAt();        // MODIFIÉ
        this.updatedAt = entity.getUpdatedAt();        // MODIFIÉ
    }

    // Méthodes utilitaires
    public String getFullName() {
        if (code != null && nom != null) {
            return code + " - " + nom;
        } else if (nom != null) {
            return nom;
        } else if (code != null) {
            return code;
        }
        return "Agent " + id;
    }

    public String getAdresseComplete() {
        StringBuilder adresseComplete = new StringBuilder();

        if (adresse != null && !adresse.trim().isEmpty()) {
            adresseComplete.append(adresse);
        }

        if (ville != null && !ville.trim().isEmpty()) {
            if (adresseComplete.length() > 0) {
                adresseComplete.append(", ");
            }
            adresseComplete.append(ville);
        }

        if (codePostal != null && !codePostal.trim().isEmpty()) {
            if (adresseComplete.length() > 0) {
                adresseComplete.append(" ");
            }
            adresseComplete.append(codePostal);
        }

        if (pays != null && !pays.trim().isEmpty()) {
            if (adresseComplete.length() > 0) {
                adresseComplete.append(", ");
            }
            adresseComplete.append(pays);
        }

        return adresseComplete.toString();
    }

    public boolean hasContactInfo() {
        return (telephone != null && !telephone.trim().isEmpty()) ||
                (email != null && !email.trim().isEmpty());
    }

    public boolean isUsableForNewVisits() {
        return Boolean.TRUE.equals(actif) && hasContactInfo();
    }
}