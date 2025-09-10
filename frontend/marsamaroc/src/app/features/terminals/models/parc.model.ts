// src/app/features/terminals/models/parc.model.ts
export interface Parc {
  id: number;
  code: string;
  designation: string;
  quaiId: number;
  quai?: any; // Évite la référence circulaire
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  updatedBy: string;
}

export interface ParcDto {
  id: number;
  code: string;
  designation: string;
  quaiId: number;
  quai?: any; // Évite la référence circulaire
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
}