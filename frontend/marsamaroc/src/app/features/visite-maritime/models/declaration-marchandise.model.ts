// src/app/features/visite-maritime/models/declaration-marchandise.model.ts
import { NavireDto, AgentMaritimeDto, PortDto } from './visite-maritime.model';

// ===== ENUMS =====
export enum TypeContenant {
  CONTENEUR = 'CONTENEUR',
  RORO = 'RORO',
  DIVERS = 'DIVERS'
}

export enum QuodISO {
  DRY_20_STANDARD = 'DRY_20_STANDARD',
  REEFER_20_STANDARD = 'REEFER_20_STANDARD',
  DRY_40_STANDARD = 'DRY_40_STANDARD',
  REEFER_40_STANDARD = 'REEFER_40_STANDARD',
  DRY_40_HIGH = 'DRY_40_HIGH',
  OPEN_TOP_20 = 'OPEN_TOP_20',
  OPEN_TOP_40 = 'OPEN_TOP_40'
}

export enum EtatChargement {
  PLEIN = 'PLEIN',
  VIDE = 'VIDE'
}

export enum NatureMarchandise {
  NORMAL = 'NORMAL',
  DANGEREUX = 'DANGEREUX',
  SPECIAL = 'SPECIAL'
}

// ===== LABELS ET CONSTANTES =====
export const TYPE_CONTENANT_LABELS: { [key in TypeContenant]: string } = {
  [TypeContenant.CONTENEUR]: 'Conteneur',
  [TypeContenant.RORO]: 'RoRo',
  [TypeContenant.DIVERS]: 'Marchandises Diverses'
};

export const TYPE_CONTENANT_ICONS: { [key in TypeContenant]: string } = {
  [TypeContenant.CONTENEUR]: '📦',
  [TypeContenant.RORO]: '🚗',
  [TypeContenant.DIVERS]: '📋'
};

export const TYPE_CONTENANT_COLORS: { [key in TypeContenant]: string } = {
  [TypeContenant.CONTENEUR]: '#3B82F6',
  [TypeContenant.RORO]: '#F59E0B',
  [TypeContenant.DIVERS]: '#10B981'
};

export const QUOD_ISO_LABELS: { [key in QuodISO]: string } = {
  [QuodISO.DRY_20_STANDARD]: '22G1 - 20 pieds Standard Dry Van',
  [QuodISO.REEFER_20_STANDARD]: '22R1 - 20 pieds Standard Reefer',
  [QuodISO.DRY_40_STANDARD]: '45G1 - 40 pieds Standard Dry Van',
  [QuodISO.REEFER_40_STANDARD]: '45R1 - 40 pieds Standard Reefer',
  [QuodISO.DRY_40_HIGH]: '45H1 - 40 pieds High Cube Dry Van',
  [QuodISO.OPEN_TOP_20]: '22U1 - 20 pieds Standard Open Top',
  [QuodISO.OPEN_TOP_40]: '45U1 - 40 pieds Standard Open Top'
};

export const ETAT_CHARGEMENT_LABELS: { [key in EtatChargement]: string } = {
  [EtatChargement.PLEIN]: 'Plein',
  [EtatChargement.VIDE]: 'Vide'
};

export const NATURE_MARCHANDISE_LABELS: { [key in NatureMarchandise]: string } = {
  [NatureMarchandise.NORMAL]: 'Normal',
  [NatureMarchandise.DANGEREUX]: 'Dangereux',
  [NatureMarchandise.SPECIAL]: 'Spécial'
};

export const NATURE_MARCHANDISE_COLORS: { [key in NatureMarchandise]: string } = {
  [NatureMarchandise.NORMAL]: '#10B981',
  [NatureMarchandise.DANGEREUX]: '#EF4444',
  [NatureMarchandise.SPECIAL]: '#F59E0B'
};

export const NATURE_MARCHANDISE_ICONS: { [key in NatureMarchandise]: string } = {
  [NatureMarchandise.NORMAL]: '✅',
  [NatureMarchandise.DANGEREUX]: '⚠️',
  [NatureMarchandise.SPECIAL]: '⭐'
};

// ===== DTOs PRINCIPAUX =====

export interface DeclarationMarchandiseDto {
  // Informations de la visite maritime
  visiteMaritimeId: number;
  numeroVisite: string;
  navire?: NavireDto;
  agentMaritime?: AgentMaritimeDto;
  sensTrafic: string;
  portProvenance?: PortDto;
  portDestination?: PortDto;

  // Connaissements par type
  connaissements: ConnaissementDto[];
  connaissementsConteneur: ConnaissementDto[];
  connaissementsRoRo: ConnaissementDto[];
  connaissementsDivers: ConnaissementDto[];

  // Statistiques
  totalConnaissements: number;
  totalConteneurs: number;
  totalRoRos: number;
  totalDivers: number;
}

export interface ConnaissementDto {
  id: number;
  numeroConnaissement: string;
  visiteMaritimeId: number;
  navireId: number;
  agentMaritimeId: number;
  sensTrafic: string;
  portProvenanceId: number;
  portDestinationId: number;
  typeContenant: TypeContenant;
  
  // Quantités selon le type (un seul sera rempli)
  quantiteUnite?: number;  // Pour RORO
  tonnage?: number;        // Pour CONTENEUR
  volume?: number;         // Pour DIVERS
  
  createdBy: string;
  updatedBy?: string;
  createdAt: Date;
  updatedAt?: Date;

  // Objets enrichis
  navire?: NavireDto;
  agentMaritime?: AgentMaritimeDto;
  portProvenance?: PortDto;
  portDestination?: PortDto;
  conteneurs?: ConteneurDto[];
  roRos?: RoRoDto[];
  divers?: DiversDto[];
}

export interface ConteneurDto {
  id: number;
  connaissementId: number;
  numeroConteneur: string;
  quodISO: QuodISO;
  horsGabarit: boolean;
  part?: string;
  numeroScelle?: string;
  tare?: number;
  poidsBrut?: number;
  etatChargement: EtatChargement;
  tonnage?: number;
  
  portProvenanceId: number;
  portDestinationId: number;
  agentMaritimeId: number;
  createdBy: string;
  updatedBy?: string;
  createdAt: Date;
  updatedAt?: Date;

  // Objets enrichis
  portProvenance?: PortDto;
  portDestination?: PortDto;
  agentMaritime?: AgentMaritimeDto;
}

export interface RoRoDto {
  id: number;
  connaissementId: number;
  numeroVNM: string;
  marque: string;
  modele: string;
  poids?: number;
  nombreUnite?: number;
  
  portProvenanceId: number;
  portDestinationId: number;
  agentMaritimeId: number;
  createdBy: string;
  updatedBy?: string;
  createdAt: Date;
  updatedAt?: Date;

  // Objets enrichis
  portProvenance?: PortDto;
  portDestination?: PortDto;
  agentMaritime?: AgentMaritimeDto;
}

export interface DiversDto {
  id: number;
  connaissementId: number;
  codeMarchandise: string;
  poids?: number;
  natureMarchandise: NatureMarchandise;
  volume?: number;
  
  portProvenanceId: number;
  portDestinationId: number;
  agentMaritimeId: number;
  createdBy: string;
  updatedBy?: string;
  createdAt: Date;
  updatedAt?: Date;

  // Objets enrichis
  portProvenance?: PortDto;
  portDestination?: PortDto;
  agentMaritime?: AgentMaritimeDto;
}

// ===== REQUESTS POUR CRÉATION/MODIFICATION =====

export interface CreateConnaissementRequest {
  visiteMaritimeId: number;
  numeroConnaissement: string;
  typeContenant: TypeContenant;
  
  // Un seul de ces champs doit être rempli selon le type
  quantiteUnite?: number;  // Pour RORO
  tonnage?: number;        // Pour CONTENEUR
  volume?: number;         // Pour DIVERS
}

export interface CreateConteneurRequest {
  connaissementId: number;
  numeroConteneur: string;
  quodISO: QuodISO;
  horsGabarit?: boolean;
  part?: string;
  numeroScelle?: string;
  tare?: number;
  poidsBrut?: number;
  etatChargement: EtatChargement;
  tonnage?: number;
}

export interface CreateRoRoRequest {
  connaissementId: number;
  numeroVNM: string;
  marque: string;
  modele: string;
  poids?: number;
  nombreUnite?: number;
}

export interface CreateDiversRequest {
  connaissementId: number;
  codeMarchandise: string;
  poids?: number;
  natureMarchandise: NatureMarchandise;
  volume?: number;
}

// ===== INTERFACES UTILITAIRES =====

export interface ConnaissementSearchCriteria {
  visiteMaritimeId?: number;
  numeroConnaissement?: string;
  typeContenant?: TypeContenant;
  agentMaritimeId?: number;
  dateDebut?: Date;
  dateFin?: Date;
}

export interface QuodISODetails {
  code: string;
  longueur: string;
  hauteur: string;
  type: string;
  description: string;
}

export interface MarqueModeleOption {
  marque: string;
  modeles: string[];
}

export interface ReferenceData {
  typesContenant: TypeContenant[];
  quodISOs: QuodISO[];
  etatsChargement: EtatChargement[];
  naturesMarchandise: NatureMarchandise[];
  marques: string[];
  codesMarchandise: string[];
}

// ===== TYPES POUR LES FORMULAIRES =====

export type ConnaissementFormData = Omit<CreateConnaissementRequest, 'visiteMaritimeId'> & {
  visiteMaritimeId?: number;
};

export type ConteneurFormData = Omit<CreateConteneurRequest, 'connaissementId'> & {
  connaissementId?: number;
};

export type RoRoFormData = Omit<CreateRoRoRequest, 'connaissementId'> & {
  connaissementId?: number;
};

export type DiversFormData = Omit<CreateDiversRequest, 'connaissementId'> & {
  connaissementId?: number;
};

// ===== INTERFACES POUR L'AFFICHAGE =====

export interface DeclarationMarchandiseListItem {
  visiteMaritimeId: number;
  numeroVisite: string;
  navire: string;
  agentMaritime: string;
  sensTrafic: string;
  totalConnaissements: number;
  totalConteneurs: number;
  totalRoRos: number;
  totalDivers: number;
  dateCreation: Date;
}

export interface ConnaissementSummary {
  id: number;
  numeroConnaissement: string;
  typeContenant: TypeContenant;
  quantiteAffichee: string;
  uniteAffichage: string;
  nombreElements: number;
  portsSummary: string;
}

// ===== MÉTHODES UTILITAIRES =====

export class DeclarationMarchandiseUtils {
  
  static getTypeContenantLabel(type: TypeContenant): string {
    return TYPE_CONTENANT_LABELS[type] || type;
  }
  
  static getTypeContenantIcon(type: TypeContenant): string {
    return TYPE_CONTENANT_ICONS[type] || '📦';
  }
  
  static getTypeContenantColor(type: TypeContenant): string {
    return TYPE_CONTENANT_COLORS[type] || '#6B7280';
  }
  
  static getQuodISOLabel(quod: QuodISO): string {
    return QUOD_ISO_LABELS[quod] || quod;
  }
  
  static getEtatChargementLabel(etat: EtatChargement): string {
    return ETAT_CHARGEMENT_LABELS[etat] || etat;
  }
  
  static getNatureMarchandiseLabel(nature: NatureMarchandise): string {
    return NATURE_MARCHANDISE_LABELS[nature] || nature;
  }
  
  static getNatureMarchandiseColor(nature: NatureMarchandise): string {
    return NATURE_MARCHANDISE_COLORS[nature] || '#6B7280';
  }
  
  static getNatureMarchandiseIcon(nature: NatureMarchandise): string {
    return NATURE_MARCHANDISE_ICONS[nature] || '📦';
  }
  
  static getValeurSelonType(connaissement: ConnaissementDto): any {
    switch (connaissement.typeContenant) {
      case TypeContenant.RORO:
        return connaissement.quantiteUnite;
      case TypeContenant.CONTENEUR:
        return connaissement.tonnage;
      case TypeContenant.DIVERS:
        return connaissement.volume;
      default:
        return null;
    }
  }
  
  static getLibelleValeurSelonType(type: TypeContenant): string {
    switch (type) {
      case TypeContenant.RORO:
        return 'Nombre d\'unités';
      case TypeContenant.CONTENEUR:
        return 'Tonnage (T)';
      case TypeContenant.DIVERS:
        return 'Volume (m³)';
      default:
        return 'Quantité';
    }
  }
  
  static getUniteSelonType(type: TypeContenant): string {
    switch (type) {
      case TypeContenant.RORO:
        return 'unités';
      case TypeContenant.CONTENEUR:
        return 'T';
      case TypeContenant.DIVERS:
        return 'm³';
      default:
        return '';
    }
  }
  
  static isValidNumeroConteneur(numero: string): boolean {
    if (!numero || numero.length !== 11) {
      return false;
    }
    
    const lettres = numero.substring(0, 4);
    const chiffres = numero.substring(4);
    
    return /^[A-Z]{4}$/.test(lettres) && /^\d{7}$/.test(chiffres);
  }
  
  static formatNumeroConteneur(numero: string): string {
    if (!numero) return '';
    
    // Supprimer tous les caractères non alphanumériques
    const clean = numero.toUpperCase().replace(/[^A-Z0-9]/g, '');
    
    // Formater: 4 lettres + 7 chiffres
    if (clean.length <= 4) {
      return clean;
    } else if (clean.length <= 11) {
      return clean.substring(0, 4) + ' ' + clean.substring(4);
    } else {
      return clean.substring(0, 4) + ' ' + clean.substring(4, 11);
    }
  }
  
  static getPortsSummary(connaissement: ConnaissementDto): string {
    const provenance = connaissement.portProvenance?.designation || 'N/A';
    const destination = connaissement.portDestination?.designation || 'N/A';
    return `${provenance} → ${destination}`;
  }
  
  static calculatePoidsNet(conteneur: ConteneurDto): number | null {
    if (conteneur.poidsBrut && conteneur.tare) {
      return conteneur.poidsBrut - conteneur.tare;
    }
    return null;
  }
  
  static getVehiculeDescription(roro: RoRoDto): string {
    return `${roro.marque} ${roro.modele}`;
  }
  
  static validateCreateConnaissementRequest(request: CreateConnaissementRequest): string[] {
    const errors: string[] = [];
    
    if (!request.numeroConnaissement?.trim()) {
      errors.push('Le numéro de connaissement est obligatoire');
    }
    
    if (!request.typeContenant) {
      errors.push('Le type de contenant est obligatoire');
    }
    
    // Validation selon le type
    switch (request.typeContenant) {
      case TypeContenant.RORO:
        if (!request.quantiteUnite) {
          errors.push('Le nombre d\'unités est obligatoire pour un connaissement RoRo');
        }
        if (request.tonnage || request.volume) {
          errors.push('Seul le nombre d\'unités doit être renseigné pour un connaissement RoRo');
        }
        break;
        
      case TypeContenant.CONTENEUR:
        if (!request.tonnage) {
          errors.push('Le tonnage est obligatoire pour un connaissement Conteneur');
        }
        if (request.quantiteUnite || request.volume) {
          errors.push('Seul le tonnage doit être renseigné pour un connaissement Conteneur');
        }
        break;
        
      case TypeContenant.DIVERS:
        if (!request.volume) {
          errors.push('Le volume est obligatoire pour un connaissement Divers');
        }
        if (request.quantiteUnite || request.tonnage) {
          errors.push('Seul le volume doit être renseigné pour un connaissement Divers');
        }
        break;
    }
    
    return errors;
  }
  
  static shouldDisplayQuantiteUnite(type: TypeContenant): boolean {
    return type === TypeContenant.RORO;
  }
  
  static shouldDisplayTonnage(type: TypeContenant): boolean {
    return type === TypeContenant.CONTENEUR;
  }
  
  static shouldDisplayVolume(type: TypeContenant): boolean {
    return type === TypeContenant.DIVERS;
  }
}