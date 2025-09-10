// src/app/features/terminals/models/terminal.model.ts - VERSION FINALE
import { QuaiDto } from './quai.model';
import { ParcDto } from './parc.model';

export interface Terminal {
  id: number;
  code: string;
  designation: string;
  description?: string;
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
  statut: TerminalStatus;
  dateCreation: string;
  dateModification?: string;
  createdBy?: string;
  updatedBy?: string;
}

export interface TerminalDto {
  id: number;
  code: string;
  designation: string;
  description?: string;
  portId: number;
  port?: PortDto;
  portCode?: string;
  portDesignation?: string;
  cargoTypeCode: string;
  cargoType?: CargoTypeDto;
  cargoTypeDesignation?: string;
  longueur: number;
  largeur: number;
  profondeur: number;
  capaciteMaximale: number;
  equipements?: string;
  statut: TerminalStatus;
  dateCreation: string;
  dateModification?: string;
  createdBy?: string;
  updatedBy?: string;
  createdAt?: string;
  updatedAt?: string;
  
  // 🔥 NOUVELLES PROPRIÉTÉS pour quais et parcs
  quais?: QuaiDto[];
  parcs?: ParcDto[];
  nombreQuais?: number;
  nombreParcs?: number;
}

export interface CreateTerminalRequest {
  code: string;
  designation: string;
  description?: string;
  portId: number;
  cargoTypeCode: string;
  longueur: number;
  largeur: number;
  profondeur: number;
  capaciteMaximale: number;
  equipements?: string;
  statut: TerminalStatus;
}

export interface UpdateTerminalRequest {
  designation?: string;
  description?: string;
  cargoTypeCode?: string;
  longueur?: number;
  largeur?: number;
  profondeur?: number;
  capaciteMaximale?: number;
  equipements?: string;
  statut?: TerminalStatus;
}

// 🔥 INTERFACES DE REQUÊTES POUR QUAIS ET PARCS
export interface CreateQuaiRequest {
  code: string;
  designation: string;
}

export interface UpdateQuaiRequest {
  code?: string;
  designation?: string;
  terminalId?: number;
}

export interface CreateParcRequest {
  code: string;
  designation: string;
}

export interface UpdateParcRequest {
  code?: string;
  designation?: string;
  quaiId?: number;
}

// 🔥 INTERFACE POUR LA HIÉRARCHIE COMPLÈTE
export interface TerminalHierarchy {
  terminal: TerminalDto;
  quais: QuaiDto[];
  parcs: ParcDto[];
  summary: {
    totalQuais: number;
    totalParcs: number;
  };
  timestamp: string;
}

export interface CargoTypeDto {
  code: string;
  designation: string;
  description?: string;
  icon?: string;
  color?: string;
  active?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface PortDto {
  id: number;
  code: string;
  name: string;
  description?: string;
  latitude?: number;
  longitude?: number;
  country?: string;
  region?: string;
}

export enum TerminalStatus {
  ACTIF = 'ACTIF',
  INACTIF = 'INACTIF',
  MAINTENANCE = 'MAINTENANCE',
  CONSTRUCTION = 'CONSTRUCTION'
}

export interface TerminalSearchCriteria {
  portId?: number;
  cargoTypeCode?: string;
  statut?: TerminalStatus;
  designation?: string;
  capaciteMin?: number;
  capaciteMax?: number;
  longueurMin?: number;
  longueurMax?: number;
  largeurMin?: number;
  largeurMax?: number;
  profondeurMin?: number;
  profondeurMax?: number;
}

export interface TerminalStats {
  utilizationRate: number;
  totalTerminals: number;
  terminalsByStatus: { [key in TerminalStatus]: number };
  terminalsByCargoType: { [cargoTypeCode: string]: number };
  averageCapacity: number;
  totalCapacity: number;
  totalVolume?: number;
  averageVolume?: number;
  terminalsByPort?: { [portId: string]: number };
  activeTerminals?: number;
  inactiveTerminals?: number;
}

export interface CargoTypeOption {
  code: string;
  label: string;
  icon?: string;
  color?: string;
}

export interface PortOption {
  id: number;
  code: string;
  designation: string;
}

export type TerminalFormData = Omit<CreateTerminalRequest, 'statut'> & {
  statut: TerminalStatus;
};

export type TerminalUpdateFormData = Omit<UpdateTerminalRequest, 'statut'> & {
  statut?: TerminalStatus;
};

export interface TerminalPageResponse {
  content: TerminalDto[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  first: boolean;
  last: boolean;
}

export interface TerminalListFilters {
  searchTerm?: string;
  portId?: number;
  cargoTypeCode?: string;
  statut?: TerminalStatus;
  sortField?: keyof TerminalDto;
  sortDirection?: 'asc' | 'desc';
  page?: number;
  size?: number;
}

export interface TerminalError {
  code: string;
  message: string;
  details?: string;
  timestamp?: string;
}

export type TerminalAction = 'CREATE' | 'UPDATE' | 'DELETE' | 'ACTIVATE' | 'DEACTIVATE';

export interface TerminalActionRequest {
  terminalId: number;
  action: TerminalAction;
  reason?: string;
  performedBy: string;
}

export interface TerminalHistory {
  id: number;
  terminalId: number;
  action: TerminalAction;
  previousValues?: Partial<TerminalDto>;
  newValues?: Partial<TerminalDto>;
  performedBy: string;
  performedAt: string;
  reason?: string;
}

export interface TerminalStructure {
  terminal: TerminalDto;
  quaisWithParcs: {
    quai: QuaiDto;
    parcs: ParcDto[];
  }[];
  summary: {
    totalQuais: number;
    totalParcs: number;
  };
  timestamp: string;
}

export interface TerminalCompleteStats extends TerminalStats {
  infrastructure: {
    totalQuais: number;
    totalParcs: number;
    quaisWithParcs: number;
    averageParcsPerQuai: number;
  };
  parcsByQuai: { [quaiId: string]: number };
}

export interface TerminalQuaisResponse {
  quais: QuaiDto[];
  terminalId: number;
  totalQuais: number;
  timestamp: string;
}

export interface TerminalParcsResponse {
  parcs: ParcDto[];
  terminalId: number;
  totalParcs: number;
  timestamp: string;
}

export interface BulkQuaiOperation {
  terminalId: number;
  operation: 'CREATE' | 'UPDATE' | 'DELETE';
  quais: (CreateQuaiRequest | UpdateQuaiRequest)[];
}

export interface BulkParcOperation {
  quaiId: number;
  operation: 'CREATE' | 'UPDATE' | 'DELETE';
  parcs: (CreateParcRequest | UpdateParcRequest)[];
}

export type QuaiCode = string; // Format: Q01, Q02, etc.
export type ParcCode = string; // Format: P001, P002, etc.

export interface TerminalExportData {
  terminal: TerminalDto;
  quais: QuaiDto[];
  parcs: ParcDto[];
  metadata: {
    exportDate: string;
    exportedBy: string;
    totalElements: number;
  };
}