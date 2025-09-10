// src/app/features/cargo-types/models/cargo-type.model.ts

export interface CargoType {
  id: number;
  code: CargoTypeCode;
  designation: string;
  description?: string;
  createdBy: string;
  createdByName?: string;      // ⬅️ NOUVEAU : Nom complet de l'utilisateur
  createdAt: string;
  updatedBy?: string;
  updatedByName?: string;      // ⬅️ NOUVEAU : Nom de celui qui a modifié
  updatedAt?: string;
}

export enum CargoTypeCode {
  CNT = 'CNT',
  ROR = 'ROR',
  DIV = 'DIV'
}

export interface CreateCargoTypeRequest {
  code: CargoTypeCode;
  designation: string;
  description?: string;
}

export interface UpdateCargoTypeRequest {
  designation: string;
  description?: string;
}

export interface CargoTypeDto {
  id: number;
  code: CargoTypeCode;
  designation: string;
  description?: string;
  createdBy: string;
  createdByName?: string;      // ⬅️ NOUVEAU
  createdAt: string;
  updatedBy?: string;
  updatedByName?: string;      // ⬅️ NOUVEAU
  updatedAt?: string;
}

// Utilitaires pour l'affichage
export const CARGO_TYPE_LABELS: Record<CargoTypeCode, string> = {
  [CargoTypeCode.CNT]: 'Conteneurs',
  [CargoTypeCode.ROR]: 'RoRo',
  [CargoTypeCode.DIV]: 'Divers'
};

export const CARGO_TYPE_ICONS: Record<CargoTypeCode, string> = {
  [CargoTypeCode.CNT]: '📦',
  [CargoTypeCode.ROR]: '🚛',
  [CargoTypeCode.DIV]: '📋'
};

export const CARGO_TYPE_COLORS: Record<CargoTypeCode, string> = {
  [CargoTypeCode.CNT]: '#3B82F6',
  [CargoTypeCode.ROR]: '#10B981',
  [CargoTypeCode.DIV]: '#F59E0B'
};

// Fonctions utilitaires
export function getCargoTypeLabel(code: CargoTypeCode): string {
  return CARGO_TYPE_LABELS[code] || code;
}

export function getCargoTypeIcon(code: CargoTypeCode): string {
  return CARGO_TYPE_ICONS[code] || '📦';
}

export function getCargoTypeColor(code: CargoTypeCode): string {
  return CARGO_TYPE_COLORS[code] || '#6B7280';
}