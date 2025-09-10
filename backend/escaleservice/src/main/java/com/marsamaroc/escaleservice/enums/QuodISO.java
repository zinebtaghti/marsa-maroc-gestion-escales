package com.marsamaroc.escaleservice.enums;

public enum QuodISO {
    // 20 pieds
    DRY_20_STANDARD("22G1", "20 pieds", "Standard", "Dry Van"),
    REEFER_20_STANDARD("22R1", "20 pieds", "Standard", "Reefer"),

    // 40 pieds
    DRY_40_STANDARD("45G1", "40 pieds", "Standard", "Dry Van"),
    REEFER_40_STANDARD("45R1", "40 pieds", "Standard", "Reefer"),
    DRY_40_HIGH("45H1", "40 pieds", "High Cube", "Dry Van"),

    // Open Top
    OPEN_TOP_20("22U1", "20 pieds", "Standard", "Open Top"),
    OPEN_TOP_40("45U1", "40 pieds", "Standard", "Open Top");

    private final String code;
    private final String longueur;
    private final String hauteur;
    private final String type;

    QuodISO(String code, String longueur, String hauteur, String type) {
        this.code = code;
        this.longueur = longueur;
        this.hauteur = hauteur;
        this.type = type;
    }

    public String getCode() { return code; }
    public String getLongueur() { return longueur; }
    public String getHauteur() { return hauteur; }
    public String getType() { return type; }

    public String getDescription() {
        return String.format("%s - %s %s %s", code, longueur, hauteur, type);
    }

    public static QuodISO fromCode(String code) {
        for (QuodISO quod : values()) {
            if (quod.getCode().equals(code)) {
                return quod;
            }
        }
        throw new IllegalArgumentException("Code QuodISO invalide: " + code);
    }
}