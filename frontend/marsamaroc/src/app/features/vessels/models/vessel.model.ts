export interface Vessel {
  id?: number;
  lloydNumber: string;
  name: string;
  length: number;
  width: number;
  maxDraft: number;
  createdBy?: string;
  createdAt?: string;
  updatedBy?: string;
  updatedAt?: string;
}