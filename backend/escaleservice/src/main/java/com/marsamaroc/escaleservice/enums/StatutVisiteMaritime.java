package com.marsamaroc.escaleservice.enums;

public enum StatutVisiteMaritime {
    PREVUE("Prévue"),
    VALIDEE("Validée"),
    ACTIVEE("Activée"),
    CLOTUREE("Clôturée"),
    ANNULEE("Annulée");

    private final String displayName;

    StatutVisiteMaritime(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }

    public boolean canTransitionTo(StatutVisiteMaritime newStatus) {
        return switch (this) {
            case PREVUE -> newStatus == VALIDEE || newStatus == ANNULEE;
            case VALIDEE -> newStatus == ACTIVEE || newStatus == ANNULEE;
            case ACTIVEE -> newStatus == CLOTUREE;
            case CLOTUREE, ANNULEE -> false;
        };
    }
}