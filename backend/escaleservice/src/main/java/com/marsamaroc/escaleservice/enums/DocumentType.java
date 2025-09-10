package com.marsamaroc.escaleservice.enums;

public enum DocumentType {
    AD("Avis d'Arrivée", "ad"),
    DAP("Déclaration Préalable d'Arrivée", "dap");

    private final String displayName;
    private final String folderPrefix;

    DocumentType(String displayName, String folderPrefix) {
        this.displayName = displayName;
        this.folderPrefix = folderPrefix;
    }

    public String getDisplayName() {
        return displayName;
    }

    public String getFolderPrefix() {
        return folderPrefix;
    }
}