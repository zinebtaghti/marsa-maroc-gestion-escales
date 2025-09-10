// src/app/features/terminals/services/terminal.service.ts - VERSION CORRIGÉE
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpHeaders } from '@angular/common/http';
import { Observable, BehaviorSubject, throwError, forkJoin, of } from 'rxjs';
import { tap, catchError, map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../auth/services/auth.service';


// 🔥 IMPORTS CORRECTS - Tout depuis terminal.model.ts pour éviter les références circulaires
import { 
  Terminal, 
  TerminalDto, 
  CreateTerminalRequest, 
  UpdateTerminalRequest,
  TerminalStatus,
  TerminalSearchCriteria,
  TerminalStats,
  CargoTypeDto,
  TerminalStructure,
  TerminalCompleteStats,
  TerminalHierarchy
} from '../models/terminal.model';

// 🔥 IMPORTS depuis les fichiers séparés - SEULEMENT les DTOs



@Injectable({
  providedIn: 'root'
})
export class TerminalService {
  private readonly apiUrl = `${environment.services.terminal}/api/terminals`;
  
  // Cache pour les terminaux
  private terminalsSubject = new BehaviorSubject<TerminalDto[]>([]);
  public terminals$ = this.terminalsSubject.asObservable();
  
  // Cache pour les statistiques
  private statsSubject = new BehaviorSubject<TerminalStats | null>(null);
  public stats$ = this.statsSubject.asObservable();

  // Cache pour les types de cargo
  private cargoTypesSubject = new BehaviorSubject<CargoTypeDto[]>([]);
  public cargoTypes$ = this.cargoTypesSubject.asObservable();

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  // 🔥 MÉTHODE PRIVÉE pour créer les headers avec authentification
  private createAuthHeaders(): HttpHeaders {
    const token = this.authService.getAccessToken();
    
    let headers = new HttpHeaders({
      'Content-Type': 'application/json'
    });
    
    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
      console.log('🔑 Headers d\'auth créés avec token');
    } else {
      console.error('❌ Aucun token disponible pour l\'authentification');
    }
    
    return headers;
  }

  // === CRUD OPERATIONS PRINCIPALES ===

  getAllTerminals(): Observable<TerminalDto[]> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<TerminalDto[]>(this.apiUrl, { headers })
      .pipe(
        tap(terminals => {
          console.log('✅ Terminaux chargés:', terminals.length);
          this.terminalsSubject.next(terminals);
        }),
        catchError((error) => {
          console.error('❌ getAllTerminals failed:', error);
          return throwError(() => error);
        })
      );
  }

  getTerminalById(id: number): Observable<TerminalDto> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<TerminalDto>(`${this.apiUrl}/${id}`, { headers })
      .pipe(
        tap(terminal => console.log('✅ Terminal chargé:', terminal)),
        catchError((error) => {
          console.error('❌ getTerminalById failed:', error);
          return throwError(() => error);
        })
      );
  }

  getTerminalByCode(code: string): Observable<TerminalDto> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<TerminalDto>(`${this.apiUrl}/code/${code}`, { headers })
      .pipe(
        tap(terminal => console.log('✅ Terminal trouvé par code:', terminal)),
        catchError((error) => {
          console.error('❌ getTerminalByCode failed:', error);
          return throwError(() => error);
        })
      );
  }

  getTerminalsByPortId(portId: number): Observable<TerminalDto[]> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<TerminalDto[]>(`${this.apiUrl}/port/${portId}`, { headers })
      .pipe(
        tap(terminals => console.log('✅ Terminaux du port chargés:', terminals.length)),
        catchError((error) => {
          console.error('❌ getTerminalsByPortId failed:', error);
          return throwError(() => error);
        })
      );
  }

  getTerminalsByCargoType(cargoType: string): Observable<TerminalDto[]> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<TerminalDto[]>(`${this.apiUrl}/cargo-type/${cargoType}`, { headers })
      .pipe(
        tap(terminals => console.log('✅ Terminaux par type cargo:', terminals.length)),
        catchError((error) => {
          console.error('❌ getTerminalsByCargoType failed:', error);
          return throwError(() => error);
        })
      );
  }

  getTerminalsByPortAndCargoType(portId: number, cargoType: string): Observable<TerminalDto[]> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<TerminalDto[]>(`${this.apiUrl}/port/${portId}/cargo-type/${cargoType}`, { headers })
      .pipe(
        tap(terminals => console.log('✅ Terminaux filtrés:', terminals.length)),
        catchError((error) => {
          console.error('❌ getTerminalsByPortAndCargoType failed:', error);
          return throwError(() => error);
        })
      );
  }

  getAvailableCargoTypes(): Observable<CargoTypeDto[]> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<CargoTypeDto[]>(`${this.apiUrl}/cargo-types`, { headers })
      .pipe(
        tap(cargoTypes => {
          console.log('✅ Types de cargo chargés:', cargoTypes.length);
          this.cargoTypesSubject.next(cargoTypes);
        }),
        catchError((error) => {
          console.error('❌ getAvailableCargoTypes failed:', error);
          return throwError(() => error);
        })
      );
  }

  createTerminal(request: CreateTerminalRequest): Observable<TerminalDto> {
    const headers = this.createAuthHeaders();
    
    console.log('🔍 Création terminal avec auth:', {
      url: this.apiUrl,
      hasToken: !!this.authService.getAccessToken(),
      userRoles: this.authService.getCurrentUserRoles(),
      request: request
    });

    return this.http.post<TerminalDto>(this.apiUrl, request, { headers })
      .pipe(
        tap(terminal => {
          console.log('✅ Terminal créé:', terminal);
          this.refreshTerminals();
        }),
        catchError((error) => {
          console.error('❌ createTerminal failed:', error);
          return throwError(() => error);
        })
      );
  }

  updateTerminal(id: number, request: UpdateTerminalRequest): Observable<TerminalDto> {
    const headers = this.createAuthHeaders();
    
    return this.http.put<TerminalDto>(`${this.apiUrl}/${id}`, request, { headers })
      .pipe(
        tap(terminal => {
          console.log('✅ Terminal mis à jour:', terminal);
          this.refreshTerminals();
        }),
        catchError((error) => {
          console.error('❌ updateTerminal failed:', error);
          return throwError(() => error);
        })
      );
  }

  deleteTerminal(id: number): Observable<void> {
    const headers = this.createAuthHeaders();
    
    return this.http.delete<void>(`${this.apiUrl}/${id}`, { headers })
      .pipe(
        tap(() => {
          console.log('✅ Terminal supprimé:', id);
          this.refreshTerminals();
        }),
        catchError((error) => {
          console.error('❌ deleteTerminal failed:', error);
          return throwError(() => error);
        })
      );
  }

  // === MÉTHODES UTILITAIRES ===

  searchTerminals(criteria: TerminalSearchCriteria): Observable<TerminalDto[]> {
    const headers = this.createAuthHeaders();
    let params = new HttpParams();
    
    if (criteria.portId) {
      params = params.set('portId', criteria.portId.toString());
    }
    if (criteria.cargoTypeCode) {
      params = params.set('cargoTypeCode', criteria.cargoTypeCode);
    }
    if (criteria.statut) {
      params = params.set('statut', criteria.statut);
    }
    if (criteria.designation) {
      params = params.set('designation', criteria.designation);
    }

    return this.http.get<TerminalDto[]>(`${this.apiUrl}/search`, { headers, params })
      .pipe(
        tap(terminals => console.log('🔍 Résultats recherche:', terminals.length)),
        catchError((error) => {
          console.error('❌ searchTerminals failed:', error);
          return throwError(() => error);
        })
      );
  }

  checkCodeExists(code: string, excludeId?: number): Observable<boolean> {
    const headers = this.createAuthHeaders();
    let params = new HttpParams();
    if (excludeId) {
      params = params.set('excludeId', excludeId.toString());
    }

    return this.http.get<boolean>(`${this.apiUrl}/code/${code}/exists`, { headers, params })
      .pipe(
        catchError((error) => {
          console.error('❌ checkCodeExists failed:', error);
          return throwError(() => error);
        })
      );
  }

getTerminalStats(): Observable<TerminalStats> {
  const headers = this.createAuthHeaders();
  
  return this.http.get<any>(`${this.apiUrl}/stats`, { headers }) // Use any to avoid strict type checking
    .pipe(
      map(response => {
        console.log('🌐 Raw API response for TerminalStats:', response);
        return {
          totalTerminals: response.totalTerminals || 0,
          terminalsByStatus: response.terminalsByStatus || {
            [TerminalStatus.ACTIF]: 0,
            [TerminalStatus.INACTIF]: 0,
            [TerminalStatus.MAINTENANCE]: 0,
            [TerminalStatus.CONSTRUCTION]: 0
          },
          terminalsByCargoType: response.terminalsByCargoType || {},
          averageCapacity: response.averageCapacity || 0,
          totalCapacity: response.totalCapacity || 0,
          utilizationRate: response.utilizationRate ?? this.calculateUtilizationRate(response),
          totalVolume: response.totalVolume || 0,
          averageVolume: response.averageVolume || 0,
          terminalsByPort: response.terminalsByPort || {},
          activeTerminals: response.activeTerminals || 0,
          inactiveTerminals: response.inactiveTerminals || 0
        } as TerminalStats; // Explicit type assertion
      }),
      tap(stats => {
        console.log('📊 Processed TerminalStats:', stats);
        this.statsSubject.next(stats);
      }),
      catchError((error) => {
        console.error('❌ getTerminalStats failed:', error);
        return of(this.getDefaultTerminalStats());
      })
    );
}

  private calculateUtilizationRate(stats: Partial<TerminalStats>): number {
    if (stats.activeTerminals && stats.totalTerminals && stats.totalTerminals > 0) {
      return Math.round((stats.activeTerminals / stats.totalTerminals) * 100);
    }
    return 0;
  }

 private getDefaultTerminalStats(): TerminalStats {
  return {
    totalTerminals: 0,
    activeTerminals: 0,
    terminalsByStatus: {
      [TerminalStatus.ACTIF]: 0,
      [TerminalStatus.INACTIF]: 0,
      [TerminalStatus.MAINTENANCE]: 0,
      [TerminalStatus.CONSTRUCTION]: 0
    },
    terminalsByCargoType: {},
    averageCapacity: 0,
    totalCapacity: 0,
    utilizationRate: 0, // Explicitly included
    totalVolume: 0,
    averageVolume: 0,
    terminalsByPort: {},
    inactiveTerminals: 0
  } as TerminalStats; // Explicit type assertion to enforce TerminalStats
}

  refreshTerminals(): void {
    this.getAllTerminals().subscribe();
  }

  refreshCargoTypes(): void {
    this.getAvailableCargoTypes().subscribe();
  }

  clearCache(): void {
    this.terminalsSubject.next([]);
    this.statsSubject.next(null);
    this.cargoTypesSubject.next([]);
  }

  // === NOUVELLES MÉTHODES POUR QUAIS ET PARCS ===



  

  getQuaisStatsByTerminal(terminalId: number): Observable<any> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<any>(`${this.apiUrl}/${terminalId}/quais/stats`, { headers })
      .pipe(
        tap(stats => console.log('📊 Stats quais terminal:', stats)),
        catchError((error) => {
          console.error('❌ getQuaisStatsByTerminal failed:', error);
          return throwError(() => error);
        })
      );
  }

 

  getParcsStatsByTerminal(terminalId: number): Observable<any> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<any>(`${this.apiUrl}/${terminalId}/parcs/stats`, { headers })
      .pipe(
        tap(stats => console.log('📊 Stats parcs terminal:', stats)),
        catchError((error) => {
          console.error('❌ getParcsStatsByTerminal failed:', error);
          return throwError(() => error);
        })
      );
  }

  getTerminalHierarchy(terminalId: number): Observable<TerminalHierarchy> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<TerminalHierarchy>(`${this.apiUrl}/${terminalId}/hierarchy`, { headers })
      .pipe(
        tap(hierarchy => console.log('🏗️ Hiérarchie terminal chargée:', hierarchy.summary)),
        catchError((error) => {
          console.error('❌ getTerminalHierarchy failed:', error);
          return throwError(() => error);
        })
      );
  }

  getTerminalStructure(terminalId: number): Observable<any> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<any>(`${this.apiUrl}/${terminalId}/structure`, { headers })
      .pipe(
        tap(structure => console.log('🏗️ Structure terminal chargée:', structure.summary)),
        catchError((error) => {
          console.error('❌ getTerminalStructure failed:', error);
          return throwError(() => error);
        })
      );
  }

  getTerminalCompleteStats(terminalId: number): Observable<any> {
    return forkJoin({
      terminal: this.getTerminalById(terminalId),
      quaisStats: this.getQuaisStatsByTerminal(terminalId),
      parcsStats: this.getParcsStatsByTerminal(terminalId)
    }).pipe(
      map(({ terminal, quaisStats, parcsStats }) => ({
        terminal: {
          id: terminal.id,
          code: terminal.code,
          designation: terminal.designation,
          capacite: terminal.capaciteMaximale
        },
        infrastructure: {
          totalQuais: quaisStats.totalQuais || 0,
          totalParcs: parcsStats.totalParcs || 0,
          quaisWithParcs: quaisStats.totalParcs || 0,
          averageParcsPerQuai: quaisStats.totalQuais > 0 ? 
            Math.round((parcsStats.totalParcs || 0) / quaisStats.totalQuais * 100) / 100 : 0
        },
        timestamp: new Date().toISOString()
      })),
      catchError((error) => {
        console.error('❌ getTerminalCompleteStats failed:', error);
        return throwError(() => error);
      })
    );
  }



  



  // === HELPER METHODS ===

  getTerminalStatuses(): TerminalStatus[] {
    return Object.values(TerminalStatus);
  }

  getCargoTypeDisplayName(code: string): string {
    const cargoTypes = this.cargoTypesSubject.getValue();
    const cargoType = cargoTypes.find(ct => ct.code === code);
    
    if (cargoType) {
      return cargoType.designation;
    }

    const fallbackNames: { [key: string]: string } = {
      'CONTENEUR': 'Conteneurs',
      'VRAC_SOLIDE': 'Vrac Solide',
      'VRAC_LIQUIDE': 'Vrac Liquide',
      'COLIS': 'Colis',
      'AUTOMOBILE': 'Automobile',
      'PASSAGERS': 'Passagers'
    };

    return fallbackNames[code] || code;
  }

  getCargoTypeIcon(code: string): string {
    const cargoTypes = this.cargoTypesSubject.getValue();
    const cargoType = cargoTypes.find(ct => ct.code === code);
    
    if (cargoType && cargoType.icon) {
      return cargoType.icon;
    }

    const fallbackIcons: { [key: string]: string } = {
      'CONTENEUR': '📦',
      'VRAC_SOLIDE': '🏗️',
      'VRAC_LIQUIDE': '🛢️',
      'COLIS': '📋',
      'AUTOMOBILE': '🚗',
      'PASSAGERS': '👥'
    };

    return fallbackIcons[code] || '📦';
  }

  getCargoTypeColor(code: string): string {
    const cargoTypes = this.cargoTypesSubject.getValue();
    const cargoType = cargoTypes.find(ct => ct.code === code);
    
    if (cargoType && cargoType.color) {
      return cargoType.color;
    }

    const fallbackColors: { [key: string]: string } = {
      'CONTENEUR': '#3B82F6',
      'VRAC_SOLIDE': '#8B5CF6',
      'VRAC_LIQUIDE': '#06B6D4',
      'COLIS': '#10B981',
      'AUTOMOBILE': '#F59E0B',
      'PASSAGERS': '#EF4444'
    };

    return fallbackColors[code] || '#6B7280';
  }

  getStatusDisplayName(status: TerminalStatus): string {
    const displayNames: { [key in TerminalStatus]: string } = {
      [TerminalStatus.ACTIF]: 'Actif',
      [TerminalStatus.INACTIF]: 'Inactif',
      [TerminalStatus.MAINTENANCE]: 'En Maintenance',
      [TerminalStatus.CONSTRUCTION]: 'En Construction'
    };
    return displayNames[status] || status;
  }

  getStatusColor(status: TerminalStatus): string {
    const colors: { [key in TerminalStatus]: string } = {
      [TerminalStatus.ACTIF]: '#10B981',
      [TerminalStatus.INACTIF]: '#6B7280',
      [TerminalStatus.MAINTENANCE]: '#F59E0B',
      [TerminalStatus.CONSTRUCTION]: '#3B82F6'
    };
    return colors[status] || '#6B7280';
  }

  getCachedCargoTypes(): CargoTypeDto[] {
    return this.cargoTypesSubject.getValue();
  }

  findCargoTypeByCode(code: string): CargoTypeDto | undefined {
    return this.getCachedCargoTypes().find(ct => ct.code === code);
  }

  areCargoTypesLoaded(): boolean {
    return this.cargoTypesSubject.getValue().length > 0;
  }
}