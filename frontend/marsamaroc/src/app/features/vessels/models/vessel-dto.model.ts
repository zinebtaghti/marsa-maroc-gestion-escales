export interface VesselDto {
  id: number;
  lloydNumber: string;
  name: string;
  length: number;
  width: number;
  maxDraft: number;
  surface?: number;
  sizeCategory?: string;
  createdBy: string;
  createdAt: string;
  updatedBy?: string;
  updatedAt?: string;
}