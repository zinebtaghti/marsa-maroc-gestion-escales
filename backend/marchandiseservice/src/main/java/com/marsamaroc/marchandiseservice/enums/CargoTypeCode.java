package com.marsamaroc.marchandiseservice.enums;

public enum CargoTypeCode {
    CNT("Conteneurs"),
    ROR("RoRo"),
    DIV("Divers");

    private final String displayName;

    CargoTypeCode(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }
}