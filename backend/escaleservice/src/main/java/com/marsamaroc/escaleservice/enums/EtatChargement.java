package com.marsamaroc.escaleservice.enums;

public enum EtatChargement {
    PLEIN("Plein"),
    VIDE("Vide");

    private final String description;

    EtatChargement(String description) {
        this.description = description;
    }

    public String getDescription() {
        return description;
    }
}