package com.marsamaroc.escaleservice.enums;
public enum StatutEscale {
    PREVUE("Prévue"),
    VALIDEE("Validée"),
    ACTIVE("Active"),
    CLOTUREE("Clôturée"),
    ANNULEE("Annulée");

    private final String displayName;

    StatutEscale(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }

    /**
     * Vérifie si la transition vers un nouveau statut est autorisée
     */
    public boolean canTransitionTo(StatutEscale newStatus) {
        return switch (this) {
            case PREVUE -> newStatus == VALIDEE || newStatus == ANNULEE;
            case VALIDEE -> newStatus == ACTIVE || newStatus == ANNULEE;
            case ACTIVE -> newStatus == CLOTUREE;
            case CLOTUREE, ANNULEE -> false; // États finaux
        };
    }
}