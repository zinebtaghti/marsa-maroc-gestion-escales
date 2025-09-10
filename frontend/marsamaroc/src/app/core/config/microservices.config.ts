import { environment } from '../../../environments/environment';

export interface MicroserviceConfig {
  name: string;
  url: string;
  timeout: number;
  retryAttempts: number;
  healthCheckEndpoint: string;
  description: string;
  version?: string;
  maintainer?: string;
}

export const MICROSERVICES_CONFIG: { [key: string]: MicroserviceConfig } = {
  auth: {
    name: 'Authentication Service',
    url: environment.services?.auth || 'http://localhost:8081',
    timeout: 10000,
    retryAttempts: 3,
    healthCheckEndpoint: '/actuator/health',
    description: 'Service d\'authentification et gestion des utilisateurs',
    version: '1.0.0',
    maintainer: 'Équipe Sécurité'
  },
  port: {
    name: 'Port Management Service',
    url: environment.services?.port || 'http://localhost:8082',
    timeout: 15000,
    retryAttempts: 2,
    healthCheckEndpoint: '/actuator/health',
    description: 'Gestion des ports, quais et parcs',
    version: '1.0.0',
    maintainer: 'Équipe Infrastructure'
  },
  vessel: {
    name: 'Vessel Management Service',
    url: environment.services?.vessel || 'http://localhost:8083',
    timeout: 15000,
    retryAttempts: 2,
    healthCheckEndpoint: '/actuator/health',
    description: 'Gestion de la flotte et base de données navires',
    version: '1.0.0',
    maintainer: 'Équipe Maritime'
  },
  terminal: {
    name: 'Terminal Management Service',
    url: environment.services?.terminal || 'http://localhost:8084',
    timeout: 15000,
    retryAttempts: 2,
    healthCheckEndpoint: '/actuator/health',
    description: 'Administration des terminaux portuaires',
    version: '1.0.0',
    maintainer: 'Équipe Opérations'
  },
  escale: {
    name: 'Escale Management Service',
    url: environment.services?.escale || 'http://localhost:8086',
    timeout: 20000,
    retryAttempts: 3,
    healthCheckEndpoint: '/actuator/health',
    description: 'Suivi des escales et gestion documentaire',
    version: '1.0.0',
    maintainer: 'Équipe Logistique'
  },
  marchandise: {
    name: 'Cargo Type Service',
    url: environment.services?.marchandise || 'http://localhost:8085',
    timeout: 10000,
    retryAttempts: 2,
    healthCheckEndpoint: '/actuator/health',
    description: 'Classification et gestion des types de marchandises',
    version: '1.0.0',
    maintainer: 'Équipe Commercial'
  }
};