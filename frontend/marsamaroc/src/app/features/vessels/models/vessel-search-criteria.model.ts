export interface VesselSearchCriteria {
  name?: string;
  lloydNumber?: string;
  minLength?: number;
  maxLength?: number;
  category?: string;
  maxDraft?: number;
}