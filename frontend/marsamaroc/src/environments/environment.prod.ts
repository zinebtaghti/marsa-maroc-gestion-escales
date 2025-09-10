export const environment = {
  production: true,
  keycloak: {
    url: 'https://auth.marsamaroc.ma',
    realm: 'marsa-maroc',
    clientId: 'marsa-client'
  },
  services: {
    auth: 'https://api-auth.marsamaroc.ma',
    port: 'https://api-port.marsamaroc.ma',
    vessel: 'https://api-vessel.marsamaroc.ma',
    terminal: 'https://api-terminal.marsamaroc.ma',
    escale: 'https://api-escale.marsamaroc.ma',
    marchandise: 'https://api-marchandise.marsamaroc.ma'
  },
  apiUrl: 'https://api-auth.marsamaroc.ma',
  httpTimeout: 30000,
  retryAttempts: 3,
  itemsPerPage: 10,
  maxFileSize: 10485760,
  supportedImageTypes: ['image/jpeg', 'image/png', 'image/gif'],
  features: {
    realTimeUpdates: true,
    offlineMode: true,
    advancedSearch: true,
    exportData: true
  }
};

// src/app/core/config/microservices.config.ts
export interface MicroserviceConfig {
  name: string;
  url: string;
  timeout: number;
  retryAttempts: number;
  healthCheckEndpoint: string;
}

export const MICROSERVICES_CONFIG: { [key: string]: MicroserviceConfig } = {
  auth: {
    name: 'Authentication Service',
    url: environment.services.auth,
    timeout: 10000,
    retryAttempts: 3,
    healthCheckEndpoint: '/actuator/health'
  },
  port: {
    name: 'Port Management Service',
    url: environment.services.port,
    timeout: 15000,
    retryAttempts: 2,
    healthCheckEndpoint: '/actuator/health'
  },
  vessel: {
    name: 'Vessel Management Service',
    url: environment.services.vessel,
    timeout: 15000,
    retryAttempts: 2,
    healthCheckEndpoint: '/actuator/health'
  },
  terminal: {
    name: 'Terminal Management Service',
    url: environment.services.terminal,
    timeout: 15000,
    retryAttempts: 2,
    healthCheckEndpoint: '/actuator/health'
  },
  escale: {
    name: 'Escale Management Service',
    url: environment.services.escale,
    timeout: 20000,
    retryAttempts: 3,
    healthCheckEndpoint: '/actuator/health'
  },
  marchandise: {
    name: 'Cargo Type Service',
    url: environment.services.marchandise,
    timeout: 10000,
    retryAttempts: 2,
    healthCheckEndpoint: '/actuator/health'
  }
};