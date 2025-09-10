package com.marsamaroc.escaleservice.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PortDto {

    private Long id;
    private String code;
    private String designation;

    // Informations dérivées
    private String countryCode; // 2 premières lettres (MA)
    private String portCode;    // 3 dernières lettres (CAS)

    // Informations de traçabilité
    private String createdBy;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime createdAt;

    private String updatedBy;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime updatedAt;

    // ===== MÉTHODES UTILITAIRES AJOUTÉES =====

    /**
     * Retourne le nom complet du port (code + designation)
     */
    public String getFullName() {
        if (code != null && designation != null) {
            return code + " - " + designation;
        } else if (designation != null) {
            return designation;
        } else if (code != null) {
            return code;
        }
        return "Port " + id;
    }

    /**
     * Vérifie si le port est valide (a un code et une désignation)
     */
    public boolean isValid() {
        return code != null && !code.trim().isEmpty() &&
                designation != null && !designation.trim().isEmpty();
    }

    /**
     * Retourne le code pays extrait du code port (2 premiers caractères)
     */
    public String extractCountryCode() {
        if (code != null && code.length() >= 2) {
            return code.substring(0, 2).toUpperCase();
        }
        return countryCode != null ? countryCode.toUpperCase() : null;
    }

    /**
     * Retourne le code port local (3 derniers caractères)
     */
    public String extractPortCode() {
        if (code != null && code.length() >= 3) {
            int startIndex = Math.max(0, code.length() - 3);
            return code.substring(startIndex).toUpperCase();
        }
        return portCode != null ? portCode.toUpperCase() : null;
    }

    /**
     * Vérifie si le port appartient au pays spécifié
     */
    public boolean isInCountry(String countryCode) {
        String portCountryCode = extractCountryCode();
        return portCountryCode != null && portCountryCode.equalsIgnoreCase(countryCode);
    }

    /**
     * Vérifie si c'est un port marocain
     */
    public boolean isMoroccanPort() {
        return isInCountry("MA");
    }

    /**
     * Retourne une description complète du port
     */
    public String getCompleteDescription() {
        StringBuilder desc = new StringBuilder();
        desc.append(getFullName());

        String country = extractCountryCode();
        if (country != null) {
            desc.append(" (").append(country).append(")");
        }

        return desc.toString();
    }

    /**
     * Compare deux ports par leur code
     */
    public boolean hasSameCode(PortDto otherPort) {
        if (this.code == null || otherPort == null || otherPort.getCode() == null) {
            return false;
        }
        return this.code.equalsIgnoreCase(otherPort.getCode());
    }

    /**
     * Vérifie si ce port peut être utilisé comme port de chargement pour un type de visite
     */
    public boolean canBeUsedForChargement() {
        return isValid(); // Dans votre contexte, tous les ports valides peuvent servir au chargement
    }

    /**
     * Vérifie si ce port peut être utilisé comme port de déchargement pour un type de visite
     */
    public boolean canBeUsedForDechargement() {
        return isValid(); // Dans votre contexte, tous les ports valides peuvent servir au déchargement
    }

    /**
     * Retourne une représentation textuelle courte du port
     */
    @Override
    public String toString() {
        return String.format("Port{id=%d, code='%s', designation='%s'}",
                id, code, designation);
    }

    /**
     * Génère un hash code basé sur l'ID et le code
     */
    @Override
    public int hashCode() {
        int result = id != null ? id.hashCode() : 0;
        result = 31 * result + (code != null ? code.hashCode() : 0);
        return result;
    }

    /**
     * Compare deux ports par ID et code
     */
    @Override
    public boolean equals(Object obj) {
        if (this == obj) return true;
        if (obj == null || getClass() != obj.getClass()) return false;

        PortDto portDto = (PortDto) obj;

        if (id != null && portDto.id != null) {
            return id.equals(portDto.id);
        }

        if (code != null && portDto.code != null) {
            return code.equalsIgnoreCase(portDto.code);
        }

        return false;
    }
}