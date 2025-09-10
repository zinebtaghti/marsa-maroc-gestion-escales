import {Parc} from '../../ports/models/parc.model';
import {Quai} from '../../ports/models/quai.model';
import {Port} from '../../ports/models/port.model';
export interface PortHierarchy {
  port: Port;
  quais: Quai[];
  parcs: Parc[];
  quaisWithParcs: QuaiWithParcs[];
  summary: {
    totalQuais: number;
    totalParcs: number;
    activeQuais: number;
    activeParcs: number;
  };
  timestamp: Date;
}

export interface QuaiWithParcs {
  quai: Quai;
  parcs: Parc[];
}