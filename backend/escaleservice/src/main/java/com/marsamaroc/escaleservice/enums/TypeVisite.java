package com.marsamaroc.escaleservice.enums;

public enum TypeVisite {
    IMPORT("Import - Arrivée de marchandises"),
    EXPORT("Export - Départ de marchandises");

    private final String description;

    TypeVisite(String description) {
        this.description = description;
    }

    public String getDescription() {
        return description;
    }

    /**
     * LOGIQUE CORRIGÉE ET COHÉRENTE:
     *
     * Dans le contexte portuaire:
     * - IMPORT = Le navire ARRIVE au port de l'opérateur pour DÉCHARGER des marchandises
     * - EXPORT = Le navire ARRIVE au port de l'opérateur pour CHARGER des marchandises
     *
     * Dans les deux cas, le navire vient AU PORT DE L'OPÉRATEUR.
     *
     * RÈGLE UNIFIÉE: Le port de l'opérateur est TOUJOURS le port de déchargement
     * (car c'est là que le navire s'arrête physiquement pour l'opération).
     */
    public boolean isValidPortConfiguration(Long userPortId, Long portChargementId, Long portDechargementId) {
        // Les ports de chargement et déchargement ne peuvent pas être identiques
        // sauf cas spéciaux comme le transbordement
        if (portChargementId.equals(portDechargementId)) {
            // Autoriser le transbordement uniquement pour certains cas
            // (même port = opérations de transfert direct)
            return false; // Généralement interdit pour éviter la confusion
        }

        // RÈGLE COHÉRENTE: Le port de déchargement est TOUJOURS celui de l'opérateur
        // Car c'est là que le navire fait escale physiquement
        return userPortId.equals(portDechargementId);
    }

    /**
     * Description des contraintes cohérente avec la logique portuaire
     */
    public String getPortConstraintDescription(Long userPortId, String userPortName) {
        switch (this) {
            case IMPORT:
                return String.format(
                        "Visite d'IMPORT : Le navire arrive au port %s (ID: %d) pour DÉCHARGER des marchandises importées. " +
                                "Port de déchargement = %s (obligatoire). " +
                                "Port de chargement = port d'origine des marchandises (libre choix).",
                        userPortName, userPortId, userPortName
                );

            case EXPORT:
                return String.format(
                        "Visite d'EXPORT : Le navire arrive au port %s (ID: %d) pour CHARGER des marchandises à exporter. " +
                                "Port de déchargement = %s (obligatoire - c'est là que le navire fait escale). " +
                                "Port de chargement = port d'où viennent les marchandises (peut être le même port ou différent).",
                        userPortName, userPortId, userPortName
                );

            default:
                return "Type de visite non reconnu";
        }
    }

    /**
     * SIMPLIFIÉ: Le port de l'opérateur est toujours le port de déchargement
     * car c'est là que le navire fait physiquement escale
     */
    public boolean isUserPortTheDestination() {
        // Dans tous les cas, le navire vient au port de l'opérateur
        return true;
    }

    /**
     * Le champ qui doit contenir le port de l'opérateur
     * (toujours le port de déchargement car c'est là que le navire s'arrête)
     */
    public String getOperatorPortFieldName() {
        return "portDechargement"; // Cohérent pour tous les types
    }

    /**
     * Le champ qui peut être configuré librement
     */
    public String getFlexiblePortFieldName() {
        return "portChargement"; // Le port d'origine peut varier
    }

    /**
     * NOUVELLE MÉTHODE: Explique clairement le rôle de chaque port selon le type
     */
    public String getPortExplanation() {
        switch (this) {
            case IMPORT:
                return "Import: Marchandises chargées au 'port de chargement' (origine) " +
                        "et déchargées au 'port de déchargement' (votre port).";

            case EXPORT:
                return "Export: Marchandises préparées au 'port de chargement' (peut être votre port ou un autre) " +
                        "et navire fait escale au 'port de déchargement' (votre port) pour les embarquer vers l'étranger.";

            default:
                return "Rôles des ports non définis.";
        }
    }

    /**
     * NOUVELLE MÉTHODE: Validation avec messages d'erreur détaillés
     */
    public void validatePortConfigurationWithDetails(Long userPortId, String userPortName,
                                                     Long portChargementId, Long portDechargementId) {
        if (portChargementId == null || portDechargementId == null) {
            throw new IllegalArgumentException("Les ports de chargement et déchargement sont obligatoires");
        }

        if (portChargementId.equals(portDechargementId)) {
            throw new IllegalArgumentException(
                    "Les ports de chargement et déchargement ne peuvent pas être identiques. " +
                            "Si vous souhaitez faire du transbordement, contactez l'administrateur."
            );
        }

        if (!userPortId.equals(portDechargementId)) {
            throw new IllegalArgumentException(String.format(
                    "Le port de déchargement doit être votre port assigné: %s (ID: %d). " +
                            "Port fourni: %d. %s",
                    userPortName, userPortId, portDechargementId,
                    getPortConstraintDescription(userPortId, userPortName)
            ));
        }
    }
}