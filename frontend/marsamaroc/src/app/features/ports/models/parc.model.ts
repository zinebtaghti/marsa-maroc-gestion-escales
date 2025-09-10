import {Port} from '../../ports/models/port.model';
import {Quai} from '../../ports/models/quai.model';

export interface Parc {
  id: number;
  code: string; // Format: P01, P02, etc.
  designation: string;
  quaiId: number;
  quai?: Quai;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  updatedBy: string;
}

export interface CreateParcRequest {
  code: string;
  designation: string;
  // Note: quaiId est passé dans l'URL (/api/quais/{quaiId}/parcs)
}

export interface UpdateParcRequest {
  code?: string;
  designation?: string;
  quaiId?: number; // ✅ Ajouté pour permettre le déplacement entre quais
}