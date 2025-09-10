package com.marsamaroc.terminalservice.enums;

/**
 * Énumération des statuts possibles pour un terminal
 */
public enum TerminalStatus {
    /**
     * Terminal opérationnel et disponible
     */
    ACTIF("Actif", "Terminal opérationnel et disponible"),

    /**
     * Terminal temporairement non opérationnel
     */
    INACTIF("Inactif", "Terminal temporairement non opérationnel"),

    /**
     * Terminal en cours de maintenance
     */
    MAINTENANCE("En Maintenance", "Terminal en cours de maintenance"),

    /**
     * Terminal en cours de construction
     */
    CONSTRUCTION("En Construction", "Terminal en cours de construction");

    private final String displayName;
    private final String description;

    TerminalStatus(String displayName, String description) {
        this.displayName = displayName;
        this.description = description;
    }

    public String getDisplayName() {
        return displayName;
    }

    public String getDescription() {
        return description;
    }

    /**
     * Retourne le statut par défaut pour un nouveau terminal
     */
    public static TerminalStatus getDefault() {
        return ACTIF;
    }

    /**
     * Vérifie si le terminal est opérationnel
     */
    public boolean isOperational() {
        return this == ACTIF;
    }

    /**
     * Vérifie si le terminal est disponible pour les opérations
     */
    public boolean isAvailable() {
        return this == ACTIF;
    }
}