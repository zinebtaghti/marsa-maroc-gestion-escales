import { TypeVisite } from './type-visite.enum';
import { StatutVisiteMaritime } from './statut-visite-maritime.enum';

export interface VisiteMaritimeDto {
  id: number;
  numeroVisite: string;
  navireId: number;
  terminalId: number;
  agentMaritimeId: number;
  dateEta: Date;
  dateEtd?: Date;
  typeVisite: TypeVisite;
  statut: StatutVisiteMaritime;
  observations?: string;
  createdBy: string;
  updatedBy?: string;
  createdAt: Date;
  updatedAt?: Date;

  // Objets enrichis
  navire?: NavireDto;
  terminal?: TerminalDto;
  agentMaritime?: AgentMaritimeDto;
  ad?: ADDto;
  dap?: DAPDto;
}

export interface CreateADRequest {
  numeroAd: string;
  navireId: number;
  terminalId: number;
  agentMaritimeId: number;
  dateEta: Date;
  typeVisite: TypeVisite;
  portChargementId: number;
  portDechargementId: number;
}

export interface CreateDAPRequest {
  numeroDap: string;
  navireId: number;
  terminalId: number;
  agentMaritimeId: number;
  dateEta: Date;
  dateEtd?: Date;
  typeVisite: TypeVisite;
  portChargementId: number;
  portDechargementId: number;
}

export interface ADDto {
  id: number;
  numeroAd: string;
  navireId: number;
  terminalId: number;
  agentMaritimeId: number;
  dateEta: Date;
  typeVisite: TypeVisite;
  portChargementId: number;
  portDechargementId: number;
  createdBy: string;
  updatedBy?: string;
  createdAt: Date;
  updatedAt?: Date;

  // Objets enrichis
  navire?: NavireDto;
  terminal?: TerminalDto;
  agentMaritime?: AgentMaritimeDto;
  portChargement?: PortDto;
  portDechargement?: PortDto;
}

export interface DAPDto {
  id: number;
  numeroDap: string;
  navireId: number;
  terminalId: number;
  agentMaritimeId: number;
  dateEta: Date;
  dateEtd?: Date;
  typeVisite: TypeVisite;
  portChargementId: number;
  portDechargementId: number;
  createdBy: string;
  updatedBy?: string;
  createdAt: Date;
  updatedAt?: Date;

  // Objets enrichis
  navire?: NavireDto;
  terminal?: TerminalDto;
  agentMaritime?: AgentMaritimeDto;
  portChargement?: PortDto;
  portDechargement?: PortDto;
}

export interface VisiteMaritimeSearchCriteria {
  numeroVisite?: string;
  numeroAd?: string;
  etaDebut?: Date;
  etaFin?: Date;
  etdDebut?: Date;
  etdFin?: Date;
  statuts?: StatutVisiteMaritime[];
  typeVisite?: TypeVisite;
  agentMaritimeId?: number;
  navireId?: number;
  terminalId?: number;
  portId?: number;
}

export interface ChangeVisiteStatusRequest {
  nouveauStatut: StatutVisiteMaritime;
  motif?: string;
}

export interface VisiteMaritimeStatisticsDto {
  totalVisites: number;
  visitesPrevues: number;
  visitesValidees: number;
  visitesActivees: number;
  visitesCloturees: number;
  visitesAnnulees: number;
  totalAD: number;
  totalDAP: number;
  visitesAvecADSeulement: number;
  visitesAvecADEtDAP: number;
}

// Interfaces pour les DTOs enrichis
export interface NavireDto {
  id: number;
  nom: string;
  numeroLloyd: string;
  longueur: number;
  largeur: number;
  tirantEauMax: number;
  createdBy?: string;
  createdAt?: Date;
  updatedBy?: string;
  updatedAt?: Date;
}

export interface TerminalDto {
  id: number;
  code: string;
  designation: string;
  portId: number;
  portCode?: string;
  portDesignation?: string;
  cargoTypeCode: string;
  cargoTypeDesignation?: string;
  longueur: number;
  largeur: number;
  profondeur: number;
  capaciteMaximale: number;
  equipements?: string;
  statut: string;
}

export interface AgentMaritimeDto {
  id: number;
  code: string;
  raisonSociale: string;
  email?: string;
  telephone?: string;
  adresse?: string;
  actif: boolean;
  createdBy?: string;
  createdAt?: Date;
  updatedBy?: string;
  updatedAt?: Date;
}

export interface PortDto {
  id: number;
  code: string;
  designation: string;
  createdAt?: Date;
  updatedAt?: Date;
  createdBy?: string;
  updatedBy?: string;
}

// Types utilitaires
export type VisiteMaritimeFormData = Omit<CreateADRequest, 'dateEta'> & {
  dateEta: string; // Format ISO pour les formulaires
};

export type DAPFormData = Omit<CreateDAPRequest, 'dateEta' | 'dateEtd'> & {
  dateEta: string;
  dateEtd?: string;
};

export interface VisiteMaritimeListItem {
  id: number;
  numeroVisite: string;
  agentMaritime: string;
  navire: string;
  dateEta: Date;
  dateEtd?: Date;
  statut: StatutVisiteMaritime;
  typeVisite: TypeVisite;
}

export interface VisiteMaritimeFilters {
  searchTerm?: string;
  statut?: StatutVisiteMaritime;
  typeVisite?: TypeVisite;
  agentMaritimeId?: number;
  navireId?: number;
  terminalId?: number;
  dateEtaDebut?: Date;
  dateEtaFin?: Date;
  sortField?: keyof VisiteMaritimeDto;
  sortDirection?: 'asc' | 'desc';
  page?: number;
  size?: number;
}