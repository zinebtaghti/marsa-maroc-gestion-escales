import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, retry } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { VesselStats 
} from '../models/vessel-stats.model';
import { VesselDto } from '../models/vessel-dto.model';
import { CreateVesselRequest } from '../models/create-vessel-request.model';
import { UpdateVesselRequest } from '../models/update-vessel-request.model';
import { VesselSearchCriteria } from '../models/vessel-search-criteria.model';
@Injectable({
  providedIn: 'root'
})
export class VesselService {
  private readonly baseUrl = `${environment.services.vessel}/api/vessels`;

  constructor(private http: HttpClient) {}

  /**
   * Récupère tous les navires
   */
  getAllVessels(): Observable<VesselDto[]> {
    return this.http.get<VesselDto[]>(this.baseUrl)
      .pipe(
        retry(environment.retryAttempts),
        catchError(this.handleError)
      );
  }

  /**
   * Récupère un navire par son ID
   */
  getVesselById(id: number): Observable<VesselDto> {
    return this.http.get<VesselDto>(`${this.baseUrl}/${id}`)
      .pipe(
        retry(environment.retryAttempts),
        catchError(this.handleError)
      );
  }

  /**
   * Récupère un navire par son numéro LLOYD
   */
  getVesselByLloydNumber(lloydNumber: string): Observable<VesselDto> {
    return this.http.get<VesselDto>(`${this.baseUrl}/lloyd/${lloydNumber}`)
      .pipe(
        retry(environment.retryAttempts),
        catchError(this.handleError)
      );
  }

  /**
   * Crée un nouveau navire
   */
  createVessel(request: CreateVesselRequest): Observable<VesselDto> {
    return this.http.post<VesselDto>(this.baseUrl, request)
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Met à jour un navire existant
   */
  updateVessel(id: number, request: UpdateVesselRequest): Observable<VesselDto> {
    return this.http.put<VesselDto>(`${this.baseUrl}/${id}`, request)
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Supprime un navire
   */
  deleteVessel(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`)
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Vérifie si un navire existe par son numéro LLOYD
   */
  existsByLloydNumber(lloydNumber: string): Observable<boolean> {
    return this.http.get<boolean>(`${this.baseUrl}/exists/${lloydNumber}`)
      .pipe(
        retry(environment.retryAttempts),
        catchError(this.handleError)
      );
  }

  /**
   * Recherche des navires par nom
   */
  searchVesselsByName(name: string): Observable<VesselDto[]> {
    const params = new HttpParams().set('name', name);
    return this.http.get<VesselDto[]>(`${this.baseUrl}/search`, { params })
      .pipe(
        retry(environment.retryAttempts),
        catchError(this.handleError)
      );
  }

  /**
   * Récupère les statistiques des navires
   */
  getVesselStats(): Observable<VesselStats> {
    return this.http.get<VesselStats>(`${this.baseUrl}/stats`)
      .pipe(
        retry(environment.retryAttempts),
        catchError(this.handleError)
      );
  }

  /**
   * Récupère les navires par catégorie de taille
   */
  getVesselsByCategory(category: string): Observable<VesselDto[]> {
    return this.http.get<VesselDto[]>(`${this.baseUrl}/category/${category}`)
      .pipe(
        retry(environment.retryAttempts),
        catchError(this.handleError)
      );
  }

  /**
   * Récupère les navires compatibles avec un tirant d'eau donné
   */
  getVesselsByMaxDraft(maxDraft: number): Observable<VesselDto[]> {
    const params = new HttpParams().set('maxDraft', maxDraft.toString());
    return this.http.get<VesselDto[]>(`${this.baseUrl}/compatible`, { params })
      .pipe(
        retry(environment.retryAttempts),
        catchError(this.handleError)
      );
  }

  /**
   * Recherche avancée de navires
   */
  advancedSearchVessels(criteria: VesselSearchCriteria): Observable<VesselDto[]> {
    let params = new HttpParams();
    
    if (criteria.name) params = params.set('name', criteria.name);
    if (criteria.lloydNumber) params = params.set('lloydNumber', criteria.lloydNumber);
    if (criteria.minLength) params = params.set('minLength', criteria.minLength.toString());
    if (criteria.maxLength) params = params.set('maxLength', criteria.maxLength.toString());

    return this.http.get<VesselDto[]>(`${this.baseUrl}/advanced-search`, { params })
      .pipe(
        retry(environment.retryAttempts),
        catchError(this.handleError)
      );
  }

  /**
   * Récupère les statistiques détaillées par catégorie
   */
  getVesselStatsByCategory(): Observable<{ [key: string]: number }> {
    return this.http.get<{ [key: string]: number }>(`${this.baseUrl}/stats/categories`)
      .pipe(
        retry(environment.retryAttempts),
        catchError(this.handleError)
      );
  }

  /**
   * Gestion centralisée des erreurs
   */
  private handleError(error: any): Observable<never> {
    let errorMessage = 'Une erreur inattendue s\'est produite';
    
    if (error.error instanceof ErrorEvent) {
      // Erreur côté client
      errorMessage = `Erreur: ${error.error.message}`;
    } else {
      // Erreur côté serveur
      switch (error.status) {
        case 400:
          errorMessage = 'Données invalides';
          break;
        case 401:
          errorMessage = 'Non autorisé';
          break;
        case 403:
          errorMessage = 'Accès refusé';
          break;
        case 404:
          errorMessage = 'Navire non trouvé';
          break;
        case 409:
          errorMessage = 'Un navire avec ce numéro LLOYD existe déjà';
          break;
        case 500:
          errorMessage = 'Erreur interne du serveur';
          break;
        default:
          errorMessage = `Erreur ${error.status}: ${error.message}`;
      }
    }

    console.error('VesselService Error:', error);
    return throwError(() => new Error(errorMessage));
  }
}