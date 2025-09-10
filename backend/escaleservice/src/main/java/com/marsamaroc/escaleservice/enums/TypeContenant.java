package com.marsamaroc.escaleservice.enums;

public enum TypeContenant {
    CONTENEUR("Conteneur"),
    RORO("RoRo"),
    DIVERS("Divers");

    private final String description;

    TypeContenant(String description) {
        this.description = description;
    }

    public String getDescription() {
        return description;
    }
}