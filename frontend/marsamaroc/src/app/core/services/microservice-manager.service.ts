// src/app/core/services/microservice-manager.service.ts - FIXED VERSION
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { map, catchError, timeout, retry } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { MICROSERVICES_CONFIG, MicroserviceConfig } from '../config/microservices.config';

export interface ServiceHealth {
  serviceName: string;
  status: 'UP' | 'DOWN' | 'MAINTENANCE' | 'UNKNOWN';
  responseTime: number;
  lastChecked: Date;
  version?: string;
  details?: any;
}

@Injectable({
  providedIn: 'root'
})
export class MicroserviceManagerService {
  
  private servicesHealth = new BehaviorSubject<ServiceHealth[]>([]);
  public servicesHealth$ = this.servicesHealth.asObservable();
  
  private currentService = new BehaviorSubject<string>('auth');
  public currentService$ = this.currentService.asObservable();

  constructor(private http: HttpClient) {
    this.initializeHealthChecks();
  }

  /**
   * Initialise les vérifications de santé des services
   */
  private initializeHealthChecks(): void {
    // Vérification initiale
    this.checkAllServicesHealth();
    
    // Vérification périodique toutes les 30 secondes
    setInterval(() => {
      this.checkAllServicesHealth();
    }, 30000);
  }

  /**
   * Vérifie la santé de tous les services
   */
  checkAllServicesHealth(): void {
    const healthChecks: Promise<ServiceHealth>[] = [];
    
    Object.entries(MICROSERVICES_CONFIG).forEach(([key, config]) => {
      healthChecks.push(this.checkServiceHealth(key, config));
    });

    Promise.all(healthChecks).then(results => {
      this.servicesHealth.next(results);
    });
  }

  /**
   * Vérifie la santé d'un service spécifique
   */
  private async checkServiceHealth(serviceName: string, config: MicroserviceConfig): Promise<ServiceHealth> {
    const startTime = Date.now();
    
    try {
      const response = await this.http.get(`${config.url}${config.healthCheckEndpoint}`)
        .pipe(
          timeout(config.timeout),
          retry(1)
        )
        .toPromise();

      const responseTime = Date.now() - startTime;
      
      return {
        serviceName: config.name,
        status: 'UP',
        responseTime,
        lastChecked: new Date(),
        details: response
      };
    } catch (error) {
      const responseTime = Date.now() - startTime;
      
      return {
        serviceName: config.name,
        status: 'DOWN',
        responseTime,
        lastChecked: new Date(),
        details: error
      };
    }
  }

  /**
   * Obtient l'URL d'un service
   */
  getServiceUrl(serviceName: keyof typeof MICROSERVICES_CONFIG): string {
    const config = MICROSERVICES_CONFIG[serviceName];
    if (!config) {
      throw new Error(`Service ${String(serviceName)} not configured`);
    }
    return config.url;
  }

  /**
   * Crée les headers HTTP appropriés selon la méthode
   */
  private createHeaders(method: string, customHeaders?: HttpHeaders): HttpHeaders {
    let headers = customHeaders || new HttpHeaders();
    
    // Ajouter les headers de base
    if (!headers.has('Accept')) {
      headers = headers.set('Accept', 'application/json');
    }
    
    // Content-Type seulement pour les méthodes qui envoient un body
    if (['POST', 'PUT', 'PATCH'].includes(method) && !headers.has('Content-Type')) {
      headers = headers.set('Content-Type', 'application/json');
    }
    
    return headers;
  }

  /**
   * Effectue un appel HTTP vers un service spécifique - VERSION CORRIGÉE
   */
  callService<T>(
    serviceName: keyof typeof MICROSERVICES_CONFIG,
    endpoint: string,
    options?: {
      method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
      body?: any;
      headers?: HttpHeaders;
      params?: any;
    }
  ): Observable<T> {
    const serviceUrl = this.getServiceUrl(serviceName);
    const fullUrl = `${serviceUrl}${endpoint}`;
    
    // Définir le service actuel pour le monitoring
    this.currentService.next(String(serviceName));
    
    const config = MICROSERVICES_CONFIG[serviceName];
    const method = options?.method || 'GET';
    
    // Créer les headers appropriés
    const headers = this.createHeaders(method, options?.headers);
    
    console.log(`[MicroserviceManager] Calling ${method} ${fullUrl}`);
    
    let httpCall: Observable<T>;

    switch (method) {
      case 'GET':
        httpCall = this.http.get<T>(fullUrl, {
          headers,
          params: options?.params
        });
        break;
        
      case 'POST':
        httpCall = this.http.post<T>(fullUrl, options?.body, {
          headers,
          params: options?.params
        });
        break;
        
      case 'PUT':
        httpCall = this.http.put<T>(fullUrl, options?.body, {
          headers,
          params: options?.params
        });
        break;
        
      case 'DELETE':
        httpCall = this.http.delete<T>(fullUrl, {
          headers,
          params: options?.params
        });
        break;
        
      case 'PATCH':
        httpCall = this.http.patch<T>(fullUrl, options?.body, {
          headers,
          params: options?.params
        });
        break;
        
      default:
        httpCall = this.http.get<T>(fullUrl, { headers });
    }
    
    return httpCall.pipe(
      timeout(config.timeout),
      retry(config.retryAttempts),
      catchError((error: HttpErrorResponse) => {
        console.error(`[MicroserviceManager] Erreur ${method} ${fullUrl}:`, {
          status: error.status,
          statusText: error.statusText,
          message: error.message,
          url: error.url,
          error: error.error
        });
        
        // Gestion spécifique des erreurs
        let errorMessage = 'Erreur inconnue';
        
        switch (error.status) {
          case 0:
            errorMessage = 'Service non disponible - Vérifiez la connexion réseau';
            break;
          case 400:
            errorMessage = 'Requête incorrecte - Paramètres invalides';
            break;
          case 401:
            errorMessage = 'Non autorisé - Token d\'authentification manquant ou invalide';
            break;
          case 403:
            errorMessage = 'Accès interdit - Permissions insuffisantes';
            break;
          case 404:
            errorMessage = 'Ressource non trouvée';
            break;
          case 500:
            errorMessage = 'Erreur interne du serveur';
            break;
          case 503:
            errorMessage = 'Service temporairement indisponible';
            break;
          default:
            errorMessage = `Erreur ${error.status}: ${error.statusText}`;
        }
        
        return throwError(() => ({
          ...error,
          userMessage: errorMessage,
          serviceName: String(serviceName),
          endpoint
        }));
      })
    );
  }

  /**
   * Méthode helper pour les appels GET avec paramètres
   */
  get<T>(
    serviceName: keyof typeof MICROSERVICES_CONFIG,
    endpoint: string,
    params?: any,
    headers?: HttpHeaders
  ): Observable<T> {
    return this.callService<T>(serviceName, endpoint, {
      method: 'GET',
      params,
      headers
    });
  }

  /**
   * Méthode helper pour les appels POST
   */
  post<T>(
    serviceName: keyof typeof MICROSERVICES_CONFIG,
    endpoint: string,
    body: any,
    headers?: HttpHeaders
  ): Observable<T> {
    return this.callService<T>(serviceName, endpoint, {
      method: 'POST',
      body,
      headers
    });
  }

  /**
   * Méthode helper pour les appels PUT
   */
  put<T>(
    serviceName: keyof typeof MICROSERVICES_CONFIG,
    endpoint: string,
    body: any,
    headers?: HttpHeaders
  ): Observable<T> {
    return this.callService<T>(serviceName, endpoint, {
      method: 'PUT',
      body,
      headers
    });
  }

  /**
   * Méthode helper pour les appels DELETE
   */
  delete<T>(
    serviceName: keyof typeof MICROSERVICES_CONFIG,
    endpoint: string,
    headers?: HttpHeaders
  ): Observable<T> {
    return this.callService<T>(serviceName, endpoint, {
      method: 'DELETE',
      headers
    });
  }

  /**
   * Obtient la santé d'un service spécifique
   */
  getServiceHealth(serviceName: string): Observable<ServiceHealth | undefined> {
    return this.servicesHealth$.pipe(
      map(services => services.find(s => s.serviceName === serviceName))
    );
  }

  /**
   * Obtient le nombre de services opérationnels
   */
  getOperationalServicesCount(): Observable<number> {
    return this.servicesHealth$.pipe(
      map(services => services.filter(s => s.status === 'UP').length)
    );
  }

  /**
   * Obtient le nombre de services en maintenance
   */
  getMaintenanceServicesCount(): Observable<number> {
    return this.servicesHealth$.pipe(
      map(services => services.filter(s => s.status === 'MAINTENANCE').length)
    );
  }

  /**
   * Vérifie si un service est disponible
   */
  isServiceAvailable(serviceName: string): Observable<boolean> {
    return this.getServiceHealth(serviceName).pipe(
      map(health => health?.status === 'UP')
    );
  }

  /**
   * Obtient la liste des services disponibles
   */
  getAvailableServices(): string[] {
    return Object.keys(MICROSERVICES_CONFIG);
  }

  /**
   * Bascule vers un service spécifique (pour les tests)
   */
  switchToService(serviceName: keyof typeof MICROSERVICES_CONFIG): void {
    this.currentService.next(String(serviceName));
  }
}