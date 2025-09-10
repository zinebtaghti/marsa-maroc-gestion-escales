
// src/app/features/cargo-types/services/cargo-type.service.ts

import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, BehaviorSubject, throwError, of } from 'rxjs';
import { catchError, tap, map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { 
  CargoType, 
  CargoTypeDto, 
  CreateCargoTypeRequest, 
  UpdateCargoTypeRequest,
  CargoTypeCode 
} from '../models/cargo-type.model';

@Injectable({
  providedIn: 'root'
})
export class CargoTypeService {
  private readonly apiUrl = `${environment.services.marchandise}/api/cargo-types`;
  
  // État local pour le cache
  private cargoTypesSubject = new BehaviorSubject<CargoType[]>([]);
  public cargoTypes$ = this.cargoTypesSubject.asObservable();
  
  private loadingSubject = new BehaviorSubject<boolean>(false);
  public loading$ = this.loadingSubject.asObservable();

  constructor(private http: HttpClient) {
    this.loadAllCargoTypes();
  }

  // === MÉTHODES PUBLIQUES POUR OPÉRATEURS ===

  /**
   * Récupère tous les types de cargaison
   */
  getAllCargoTypes(): Observable<CargoType[]> {
    this.loadingSubject.next(true);
    
    return this.http.get<CargoTypeDto[]>(this.apiUrl).pipe(
      map(dtos => dtos.map(dto => this.mapDtoToModel(dto))),
      tap(cargoTypes => {
        this.cargoTypesSubject.next(cargoTypes);
        this.loadingSubject.next(false);
      }),
      catchError(error => {
        this.loadingSubject.next(false);
        console.error('Erreur lors du chargement des types de cargaison:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Récupère un type de cargaison par ID
   */
  getCargoTypeById(id: number): Observable<CargoType> {
    return this.http.get<CargoTypeDto>(`${this.apiUrl}/${id}`).pipe(
      map(dto => this.mapDtoToModel(dto)),
      catchError(error => {
        console.error(`Erreur lors du chargement du type de cargaison ${id}:`, error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Récupère un type de cargaison par code
   */
  getCargoTypeByCode(code: CargoTypeCode): Observable<CargoType> {
    return this.http.get<CargoTypeDto>(`${this.apiUrl}/code/${code}`).pipe(
      map(dto => this.mapDtoToModel(dto)),
      catchError(error => {
        console.error(`Erreur lors du chargement du type de cargaison ${code}:`, error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Crée un nouveau type de cargaison (ADMIN seulement)
   */
  createCargoType(request: CreateCargoTypeRequest): Observable<CargoType> {
    return this.http.post<CargoTypeDto>(this.apiUrl, request).pipe(
      map(dto => this.mapDtoToModel(dto)),
      tap(cargoType => {
        // Mise à jour du cache local
        const currentCargoTypes = this.cargoTypesSubject.value;
        this.cargoTypesSubject.next([...currentCargoTypes, cargoType]);
      }),
      catchError(error => {
        console.error('Erreur lors de la création du type de cargaison:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Met à jour un type de cargaison (ADMIN seulement)
   */
  updateCargoType(id: number, request: UpdateCargoTypeRequest): Observable<CargoType> {
    return this.http.put<CargoTypeDto>(`${this.apiUrl}/${id}`, request).pipe(
      map(dto => this.mapDtoToModel(dto)),
      tap(updatedCargoType => {
        // Mise à jour du cache local
        const currentCargoTypes = this.cargoTypesSubject.value;
        const index = currentCargoTypes.findIndex(ct => ct.id === id);
        if (index !== -1) {
          const newCargoTypes = [...currentCargoTypes];
          newCargoTypes[index] = updatedCargoType;
          this.cargoTypesSubject.next(newCargoTypes);
        }
      }),
      catchError(error => {
        console.error(`Erreur lors de la mise à jour du type de cargaison ${id}:`, error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Supprime un type de cargaison (ADMIN seulement)
   */
  deleteCargoType(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(
      tap(() => {
        // Mise à jour du cache local
        const currentCargoTypes = this.cargoTypesSubject.value;
        const filteredCargoTypes = currentCargoTypes.filter(ct => ct.id !== id);
        this.cargoTypesSubject.next(filteredCargoTypes);
      }),
      catchError(error => {
        console.error(`Erreur lors de la suppression du type de cargaison ${id}:`, error);
        return throwError(() => error);
      })
    );
  }

  // === MÉTHODES UTILITAIRES ===

  /**
   * Recherche des types de cargaison par terme
   */
  searchCargoTypes(searchTerm: string): Observable<CargoType[]> {
    if (!searchTerm.trim()) {
      return this.getAllCargoTypes();
    }

    return this.cargoTypes$.pipe(
      map(cargoTypes => 
        cargoTypes.filter(cargoType =>
          cargoType.designation.toLowerCase().includes(searchTerm.toLowerCase()) ||
          cargoType.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (cargoType.description && cargoType.description.toLowerCase().includes(searchTerm.toLowerCase()))
        )
      )
    );
  }

  /**
   * Obtient les statistiques des types de cargaison
   */
 /**
 * Obtient les statistiques des types de cargaison
 */
getCargoTypeStats(): Observable<{ total: number; byCode: Record<string, number> }> {
  return this.http.get<{ total: number; byCode: Record<string, number> }>(`${this.apiUrl}/stats`).pipe(
    tap(stats => console.log('📊 Cargo type stats:', JSON.stringify(stats, null, 2))), // Debug log
    catchError(error => {
      console.error('❌ Error fetching cargo type stats:', error);
      return of({
        total: 0,
        byCode: {}
      });
    })
  );
}

  /**
   * Force le rechargement des données
   */
  refreshCargoTypes(): Observable<CargoType[]> {
    return this.getAllCargoTypes();
  }

  /**
   * Vérifie si un code existe déjà
   */
checkCodeExists(code: string, excludeId?: number): Observable<boolean> {
    let params = new HttpParams();
    if (excludeId) {
      params = params.set('excludeId', excludeId.toString());
    }

    return this.http.get<boolean>(`${this.apiUrl}/code/${code}/exists`, { params }).pipe(
      tap(exists => console.log(`🔍 Code "${code}" existe:`, exists)),
      catchError(error => {
        console.error('❌ Erreur lors de la vérification du code:', error);
        // En cas d'erreur, considérer que le code n'existe pas
        return throwError(() => false);
      })
    );
  }

  // === MÉTHODES PRIVÉES ===

  /**
   * Charge tous les types de cargaison au démarrage
   */
  private loadAllCargoTypes(): void {
    this.getAllCargoTypes().subscribe({
      next: () => console.log('Types de cargaison chargés avec succès'),
      error: (error) => console.error('Erreur lors du chargement initial:', error)
    });
  }

  /**
   * Mappe un DTO vers le modèle local
   */
  private mapDtoToModel(dto: CargoTypeDto): CargoType {
    return {
      id: dto.id,
      code: dto.code,
      designation: dto.designation,
      description: dto.description,
      createdBy: dto.createdBy,
      createdAt: dto.createdAt,
      updatedBy: dto.updatedBy,
      updatedAt: dto.updatedAt
    };
  }

  // === GETTERS POUR L'ÉTAT ===

  /**
   * Obtient la liste actuelle des types de cargaison
   */
  get currentCargoTypes(): CargoType[] {
    return this.cargoTypesSubject.value;
  }

  /**
   * Vérifie si les données sont en cours de chargement
   */
  get isLoading(): boolean {
    return this.loadingSubject.value;
  }
  
}