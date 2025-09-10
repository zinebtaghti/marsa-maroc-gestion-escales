package com.marsamaroc.escaleservice.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "agent_maritime")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class AgentMaritime {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false, length = 10)
    private String code;

    @Column(nullable = false, length = 100)
    private String nom;

    @Column(length = 15)
    private String telephone;

    @Column(length = 100)
    private String email;

    @Column(length = 255)
    private String adresse;

    @Column(length = 50)
    private String ville;

    @Column(length = 10)
    private String codePostal;

    @Column(length = 50)
    private String pays;

    @Column(nullable = false)
    private Boolean actif = true;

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

    // Méthodes utilitaires ajoutées

    /**
     * Retourne le nom complet de l'agent (code + nom)
     */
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

    /**
     * Retourne l'adresse complète formatée
     */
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

    /**
     * Vérifie si l'agent a des coordonnées de contact
     */
    public boolean hasContactInfo() {
        return (telephone != null && !telephone.trim().isEmpty()) ||
                (email != null && !email.trim().isEmpty());
    }

    /**
     * Vérifie si l'agent peut être utilisé pour de nouvelles visites
     */
    public boolean isUsableForNewVisits() {
        return Boolean.TRUE.equals(actif) && hasContactInfo();
    }
}