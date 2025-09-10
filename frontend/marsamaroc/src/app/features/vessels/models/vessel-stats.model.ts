export interface VesselStats {
  totalVessels: number;
  vesselsByCategory: { [key: string]: number };
  timestamp: string;
}