// src/app/features/terminals/models/quai.model.ts
export interface Quai {
  id: number;
  code: string;
  designation: string;
  terminalId: number;
  terminal?: any; // Évite la référence circulaire
  nombreParcs?: number;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  updatedBy: string;
}

export interface QuaiDto {
  id: number;
  code: string;
  designation: string;
  terminalId: number;
  terminal?: any; // Évite la référence circulaire
  nombreParcs?: number;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
}