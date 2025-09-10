export const environment = {
  production: false,
  keycloak: {
    url: 'http://localhost:8080',
    realm: 'marsa-maroc',
    clientId: 'marsa-client'
  },
  // Configuration des microservices
  services: {
    auth: 'http://localhost:8081',
    port: 'http://localhost:8082',      // Port Service
    vessel: 'http://localhost:8083',    // Vessel Service  
    terminal: 'http://localhost:8084',  // Terminal Service
    escale: 'http://localhost:8086',    // Escale Service
    marchandise: 'http://localhost:8085' // Marchandise Service
  },
  // API URL principale (actuellement Auth Service)
  apiUrl: 'http://localhost:8081',
  // Configuration des timeouts et retry
  httpTimeout: 30000,
  retryAttempts: 3,
  
  // Configuration UI
  itemsPerPage: 10,
  maxFileSize: 10485760, // 10MB
  supportedImageTypes: ['image/jpeg', 'image/png', 'image/gif'],
  
  // Feature flags
  features: {
    realTimeUpdates: true,
    offlineMode: false,
    advancedSearch: true,
    exportData: true
  }
};