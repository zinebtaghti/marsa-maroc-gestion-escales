import {Parc} from '../../ports/models/parc.model';
import {Quai} from '../../ports/models/quai.model';
export interface Port {
  id: number;
  code: string;
  designation: string;
  quais: Quai[];
  parcs: Parc[];
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  updatedBy: string;
}

export interface CreatePortRequest {
  code: string;
  designation: string;
}

export interface UpdatePortRequest {
  code?: string;
  designation?: string;
}