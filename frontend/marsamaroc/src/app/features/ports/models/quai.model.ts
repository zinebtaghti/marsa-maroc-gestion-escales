import {Parc} from '../../ports/models/parc.model';
import {Port} from '../../ports/models/port.model';
export interface Quai {
  id: number;
  code: string; // Format: Q01, Q02, etc.
  designation: string;
  portId: number;
  port?: Port;
  parcs: Parc[];
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  updatedBy: string;
}

export interface CreateQuaiRequest {
  code: string;
  designation: string;
}

export interface UpdateQuaiRequest {
  code?: string;
  designation?: string;
}