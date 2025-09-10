export enum TypeVisite {
  IMPORT = 'IMPORT',
  EXPORT = 'EXPORT'
}

export const TYPE_VISITE_LABELS: { [key in TypeVisite]: string } = {
  [TypeVisite.IMPORT]: 'Import - Arrivée de marchandises',
  [TypeVisite.EXPORT]: 'Export - Départ de marchandises'
};

export const TYPE_VISITE_ICONS: { [key in TypeVisite]: string } = {
  [TypeVisite.IMPORT]: '📥',
  [TypeVisite.EXPORT]: '📤'
};

export const TYPE_VISITE_COLORS: { [key in TypeVisite]: string } = {
  [TypeVisite.IMPORT]: '#10B981',
  [TypeVisite.EXPORT]: '#3B82F6'
};