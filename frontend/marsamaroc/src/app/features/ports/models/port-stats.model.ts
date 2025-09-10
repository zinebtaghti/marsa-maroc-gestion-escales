// === STATISTIQUES SIMPLIFIÉES ===
export interface PortStatistics {
  totalPorts: number;
  activePorts: number;
  totalQuais: number;
  activeQuais: number;
  totalParcs: number;
  activeParcs: number;
  portsByCountry: { [country: string]: number };
  averageQuaisPerPort: number;
  averageParcsPerQuai: number;
  timestamp: Date;
}