// src/app/auth/models/user-profile.model.ts - EXTENSION
export interface UserProfile {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  enabled: boolean;
  emailVerified: boolean;
  roles: string[]; 
  attributes?: { [key: string]: string[] };
  createdTimestamp?: number;
  
  // AJOUT : Support de la photo de profil
  profilePictureUrl?: string;
  
  // Propriétés helper existantes
  phoneNumber?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserStatisticsResponse {
  userStats?: {
    totalUsers?: number;
    enabledUsers?: number;
    disabledUsers?: number;
    operatorUsers?: number;
    administratorUsers?: number;
  };
  unassignedUsers?: number;
  usersByTerminal?: Record<number, number>; // Dictionnaire clé: terminalId, valeur: nombre d'utilisateurs
}
export interface TerminalWithPort {
  id: number;
  code: string;
  designation: string;
  port?: {
    id: number;
    code: string;
    designation: string;
  };
}


// Enum pour les rôles
export enum UserRole {
  ADMINISTRATOR = 'ADMINISTRATOR',
  OPERATOR = 'OPERATOR'
}

// === NOUVELLES INTERFACES POUR TERMINAL/PORT ===

/**
 * Interface étendue avec les informations de terminal et port
 */
export interface UserProfileWithTerminal extends UserProfile {
  assignedTerminalId?: number;
  assignedTerminal?: {
    id: number;
    code: string;
    designation: string;
    port: {
      id: number;
      code: string;
      designation: string;
    };
  };
  terminalDisplayName?: string;
  portDisplayName?: string;
  
  // Hérite déjà de profilePictureUrl via UserProfile
}


/**
 * Interface pour l'assignation de terminal
 */
export interface TerminalAssignment {
  userId: string;
  terminalId: number;
  assignedAt: Date;
  assignedBy: string;
}

/**
 * Interface pour les statistiques détaillées
 */
export interface DetailedUserStatistics {
  totalUsers: number;
  enabledUsers: number;
  disabledUsers: number;
  operatorUsers: number;
  administratorUsers: number;
  unassignedUsers: number;
  
  // Statistiques par terminal avec noms complets
  usersByTerminal: {
    [terminalId: string]: {
      count: number;
      terminal: {
        id: number;
        code: string;
        designation: string;
      };
      port: {
        id: number;
        code: string;
        designation: string;
      };
    };
  };
}

/**
 * Interface pour les filtres de recherche d'utilisateurs
 */
export interface UserFilters {
  search?: string;
  role?: string;
  status?: 'enabled' | 'disabled';
  terminalId?: number;
  portId?: number;
}

/**
 * Type pour les données de réponse du backend
 */
export interface UserBackendResponse {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  enabled: boolean;
  emailVerified: boolean;
  role?: string;
  roles?: string[];
  attributes?: { [key: string]: string[] };
  createdTimestamp?: number;
  assignedTerminalId?: number;
  terminalCode?: string;
  terminalName?: string;
  portCode?: string;
  portName?: string;
  
  // AJOUT : Support de la photo de profil
  profilePictureUrl?: string;
}
