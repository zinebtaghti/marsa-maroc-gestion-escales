package com.marsamaroc.escaleservice.enums;

public enum NatureMarchandise {
    NORMAL("Normal"),
    DANGEREUX("Dangereux"),
    SPECIAL("Spécial");

    private final String description;

    NatureMarchandise(String description) {
        this.description = description;
    }

    public String getDescription() {
        return description;
    }
}