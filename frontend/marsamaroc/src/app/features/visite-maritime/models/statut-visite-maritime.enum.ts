export enum StatutVisiteMaritime {
  PREVUE = 'PREVUE',
  VALIDEE = 'VALIDEE', 
  ACTIVEE = 'ACTIVEE',
  CLOTUREE = 'CLOTUREE',
  ANNULEE = 'ANNULEE'
}

export const STATUT_VISITE_LABELS: { [key in StatutVisiteMaritime]: string } = {
  [StatutVisiteMaritime.PREVUE]: 'Prévue',
  [StatutVisiteMaritime.VALIDEE]: 'Validée',
  [StatutVisiteMaritime.ACTIVEE]: 'Activée',
  [StatutVisiteMaritime.CLOTUREE]: 'Clôturée',
  [StatutVisiteMaritime.ANNULEE]: 'Annulée'
};

export const STATUT_VISITE_COLORS: { [key in StatutVisiteMaritime]: string } = {
  [StatutVisiteMaritime.PREVUE]: '#F59E0B',      // Orange
  [StatutVisiteMaritime.VALIDEE]: '#3B82F6',     // Bleu
  [StatutVisiteMaritime.ACTIVEE]: '#10B981',     // Vert
  [StatutVisiteMaritime.CLOTUREE]: '#6B7280',    // Gris
  [StatutVisiteMaritime.ANNULEE]: '#EF4444'      // Rouge
};

export const STATUT_VISITE_ICONS: { [key in StatutVisiteMaritime]: string } = {
  [StatutVisiteMaritime.PREVUE]: '📋',
  [StatutVisiteMaritime.VALIDEE]: '✅',
  [StatutVisiteMaritime.ACTIVEE]: '🚀',
  [StatutVisiteMaritime.CLOTUREE]: '🏁',
  [StatutVisiteMaritime.ANNULEE]: '❌'
};