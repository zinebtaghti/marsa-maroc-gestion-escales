// src/app/features/visite-maritime/services/visite-maritime.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpHeaders } from '@angular/common/http';
import { Observable, BehaviorSubject, throwError, of } from 'rxjs';
import { tap, catchError, map, timeout } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../auth/services/auth.service';

// Enums
export enum TypeVisite {
  IMPORT = 'IMPORT',
  EXPORT = 'EXPORT'
}

export enum StatutVisiteMaritime {
  PREVUE = 'PREVUE',
  VALIDEE = 'VALIDEE',
  ACTIVEE = 'ACTIVEE',
  CLOTUREE = 'CLOTUREE',
  ANNULEE = 'ANNULEE'
}

// Interfaces pour les DTOs
export interface VisiteMaritimeDto {
  id: number;
  numeroVisite: string;
  navireId: number;
  terminalId: number;
  agentMaritimeId: number;
  dateEta: string;
  dateEtd?: string;
  typeVisite: TypeVisite;
  statut: StatutVisiteMaritime;
  observations?: string;
  createdBy: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt?: string;
  
  // Objets enrichis
  navire?: NavireDto;
  terminal?: TerminalDto;
  agentMaritime?: AgentMaritimeDto;
  ad?: ADDto;
  dap?: DAPDto;
}

export interface ADDto {
  id: number;
  numeroAd: string;
  navireId: number;
  terminalId: number;
  agentMaritimeId: number;
  dateEta: string;
  typeVisite: TypeVisite;
  portChargementId: number;
  portDechargementId: number;
  createdBy: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt?: string;
  
  // Objets enrichis
  navire?: NavireDto;
  terminal?: TerminalDto;
  agentMaritime?: AgentMaritimeDto;
  portChargement?: PortDto;
  portDechargement?: PortDto;
}

export interface DAPDto {
  id: number;
  numeroDap: string;
  navireId: number;
  terminalId: number;
  agentMaritimeId: number;
  dateEta: string;
  dateEtd: string;
  typeVisite: TypeVisite;
  portChargementId: number;
  portDechargementId: number;
  createdBy: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt?: string;
  
  // Objets enrichis
  navire?: NavireDto;
  terminal?: TerminalDto;
  agentMaritime?: AgentMaritimeDto;
  portChargement?: PortDto;
  portDechargement?: PortDto;
}

export interface NavireDto {
  id: number;
  nom: string;
  numeroLloyd: string;
  longueur?: number;
  largeur?: number;
  tirantEau?: number;
  portAttache?: string;
}

export interface TerminalDto {
  id: number;
  code: string;
  designation: string;
  portId: number;
  portCode?: string;
  portDesignation?: string;
}

export interface AgentMaritimeDto {
  id: number;
  code: string;
  raisonSociale: string;
  email?: string;
  telephone?: string;
  actif: boolean;
}

export interface PortDto {
  id: number;
  code: string;
  designation: string;
  pays?: string;
}

// Requests
export interface CreateADRequest {
  numeroAd: string;
  navireId: number;
  terminalId: number;
  agentMaritimeId: number;
  dateEta: string;
  typeVisite: TypeVisite;
  portChargementId: number;
  portDechargementId: number;
}

export interface CreateDAPRequest {
  numeroDap: string;          // ✅ CE CHAMP MANQUE DANS VOTRE SERVICE !
  navireId: number;
  terminalId: number;
  agentMaritimeId: number;
  dateEta: string;
  dateEtd: string;
  typeVisite: TypeVisite;
  portChargementId: number;
  portDechargementId: number;
}

export interface ChangeVisiteStatusRequest {
  nouveauStatut: StatutVisiteMaritime;
  motif?: string;
}

export interface VisiteMaritimeSearchCriteria {
  numeroVisite?: string;
  numeroAd?: string;
  etaDebut?: string;
  etaFin?: string;
  etdDebut?: string;
  etdFin?: string;
  statuts?: StatutVisiteMaritime[];
  typeVisite?: TypeVisite;
  agentMaritimeId?: number;
  navireId?: number;
  terminalId?: number;
  portId?: number;
}

@Injectable({
  providedIn: 'root'
})
export class VisiteMaritimeService {
  private readonly apiUrl = `${environment.services.escale}/api/visite-maritime`;
  
  // Cache pour les visites
  private visitesSubject = new BehaviorSubject<VisiteMaritimeDto[]>([]);
  public visites$ = this.visitesSubject.asObservable();

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  private createAuthHeaders(): HttpHeaders {
    const token = this.authService.getAccessToken();
    let headers = new HttpHeaders({
      'Content-Type': 'application/json'
    });
    
    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }
    
    return headers;
  }

  // === CRÉATION AD ===
  createAD(request: CreateADRequest): Observable<VisiteMaritimeDto> {
    const headers = this.createAuthHeaders();
    console.log('🆕 Création AD:', request);
    
    return this.http.post<VisiteMaritimeDto>(`${this.apiUrl}/create-ad`, request, { headers })
      .pipe(
        tap(visite => {
          console.log('✅ AD créé, visite maritime générée:', visite);
          this.refreshVisites();
        }),
        catchError(error => {
          console.error('❌ Erreur création AD:', error);
          return throwError(() => error);
        })
      );
  }

  // === AJOUT DAP ===
  addDAP(visiteId: number, request: CreateDAPRequest): Observable<VisiteMaritimeDto> {
    const headers = this.createAuthHeaders();
    console.log('🆕 Ajout DAP à la visite', visiteId, ':', request);
    
    return this.http.post<VisiteMaritimeDto>(`${this.apiUrl}/${visiteId}/add-dap`, request, { headers })
      .pipe(
        tap(visite => {
          console.log('✅ DAP ajouté, visite mise à jour:', visite);
          this.refreshVisites();
        }),
        catchError(error => {
          console.error('❌ Erreur ajout DAP:', error);
          return throwError(() => error);
        })
      );
  }

  // === CONSULTATION VISITES ===
searchVisitesMaritimes(criteria?: VisiteMaritimeSearchCriteria): Observable<VisiteMaritimeDto[]> {
    const headers = this.createAuthHeaders();
    let params = new HttpParams();
    
    if (criteria) {
      if (criteria.numeroVisite) params = params.set('numeroVisite', criteria.numeroVisite);
      if (criteria.numeroAd) params = params.set('numeroAd', criteria.numeroAd);
      if (criteria.etaDebut) params = params.set('etaDebut', `${criteria.etaDebut}T00:00:00`);
      if (criteria.etaFin) params = params.set('etaFin', `${criteria.etaFin}T23:59:59`);
      if (criteria.etdDebut) params = params.set('etdDebut', `${criteria.etdDebut}T00:00:00`);
      if (criteria.etdFin) params = params.set('etdFin', `${criteria.etdFin}T23:59:59`);
      if (criteria.statuts && criteria.statuts.length > 0) {
        criteria.statuts.forEach(statut => {
          params = params.append('statuts', statut);
        });
      }
      if (criteria.typeVisite) params = params.set('typeVisite', criteria.typeVisite);
      if (criteria.agentMaritimeId) params = params.set('agentMaritimeId', criteria.agentMaritimeId.toString());
      if (criteria.navireId) params = params.set('navireId', criteria.navireId.toString());
      if (criteria.terminalId) params = params.set('terminalId', criteria.terminalId.toString());
      if (criteria.portId) params = params.set('portId', criteria.portId.toString());
    }
    
    console.log('🔍 Sending search request with params:', params.toString());
    return this.http.get<VisiteMaritimeDto[]>(`${this.apiUrl}/search`, { headers, params }).pipe(
      timeout(5000), // Timeout after 5 seconds
      tap(visites => {
        console.log('🔍 Visites trouvées:', visites.length, visites);
        this.visitesSubject.next(visites);
      }),
      catchError(error => {
        console.error('❌ Erreur recherche visites:', error);
        if (error.name === 'TimeoutError') {
          console.warn('⏰ Visite search timed out, returning empty array');
          return of([]);
        }
        if (error.status === 401 || error.status === 403) {
          console.warn('🔐 Authentication error, returning empty array');
          return of([]);
        }
        return throwError(() => error);
      })
    );
  }

  getVisiteMaritimeById(id: number): Observable<VisiteMaritimeDto> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<VisiteMaritimeDto>(`${this.apiUrl}/${id}`, { headers })
      .pipe(
        tap(visite => console.log('✅ Visite récupérée:', visite)),
        catchError(error => {
          console.error('❌ Erreur récupération visite:', error);
          return throwError(() => error);
        })
      );
  }

  // === GESTION STATUTS ===
  changeStatus(visiteId: number, request: ChangeVisiteStatusRequest): Observable<VisiteMaritimeDto> {
    const headers = this.createAuthHeaders();
    
    return this.http.patch<VisiteMaritimeDto>(`${this.apiUrl}/${visiteId}/status`, request, { headers })
      .pipe(
        tap(visite => {
          console.log('✅ Statut changé:', visite);
          this.refreshVisites();
        }),
        catchError(error => {
          console.error('❌ Erreur changement statut:', error);
          return throwError(() => error);
        })
      );
  }

  activerVisite(visiteId: number): Observable<VisiteMaritimeDto> {
    return this.changeStatus(visiteId, { nouveauStatut: StatutVisiteMaritime.ACTIVEE });
  }

  desactiverVisite(visiteId: number): Observable<VisiteMaritimeDto> {
    return this.changeStatus(visiteId, { nouveauStatut: StatutVisiteMaritime.VALIDEE });
  }

  cloturerVisite(visiteId: number, motif?: string): Observable<VisiteMaritimeDto> {
    return this.changeStatus(visiteId, { 
      nouveauStatut: StatutVisiteMaritime.CLOTUREE,
      motif 
    });
  }

  annulerVisite(visiteId: number, motif?: string): Observable<VisiteMaritimeDto> {
    const headers = this.createAuthHeaders();
    
    return this.http.patch<VisiteMaritimeDto>(`${this.apiUrl}/${visiteId}/cancel`, motif, { headers })
      .pipe(
        tap(visite => {
          console.log('✅ Visite annulée:', visite);
          this.refreshVisites();
        }),
        catchError(error => {
          console.error('❌ Erreur annulation visite:', error);
          return throwError(() => error);
        })
      );
  }

  // === MODIFICATION AD/DAP ===
  updateAD(visiteId: number, request: CreateADRequest): Observable<VisiteMaritimeDto> {
    const headers = this.createAuthHeaders();
    
    return this.http.put<VisiteMaritimeDto>(`${this.apiUrl}/${visiteId}/ad`, request, { headers })
      .pipe(
        tap(visite => {
          console.log('✅ AD modifié:', visite);
          this.refreshVisites();
        }),
        catchError(error => {
          console.error('❌ Erreur modification AD:', error);
          return throwError(() => error);
        })
      );
  }

  updateDAP(visiteId: number, request: CreateDAPRequest): Observable<VisiteMaritimeDto> {
    const headers = this.createAuthHeaders();
    
    return this.http.put<VisiteMaritimeDto>(`${this.apiUrl}/${visiteId}/dap`, request, { headers })
      .pipe(
        tap(visite => {
          console.log('✅ DAP modifié:', visite);
          this.refreshVisites();
        }),
        catchError(error => {
          console.error('❌ Erreur modification DAP:', error);
          return throwError(() => error);
        })
      );
  }

  // === SUPPRESSION AD/DAP ===
  deleteAD(visiteId: number): Observable<VisiteMaritimeDto> {
    const headers = this.createAuthHeaders();
    
    return this.http.delete<VisiteMaritimeDto>(`${this.apiUrl}/${visiteId}/ad`, { headers })
      .pipe(
        tap(visite => {
          console.log('✅ AD supprimé:', visite);
          this.refreshVisites();
        }),
        catchError(error => {
          console.error('❌ Erreur suppression AD:', error);
          return throwError(() => error);
        })
      );
  }

  deleteDAP(visiteId: number): Observable<VisiteMaritimeDto> {
    const headers = this.createAuthHeaders();
    
    return this.http.delete<VisiteMaritimeDto>(`${this.apiUrl}/${visiteId}/dap`, { headers })
      .pipe(
        tap(visite => {
          console.log('✅ DAP supprimé:', visite);
          this.refreshVisites();
        }),
        catchError(error => {
          console.error('❌ Erreur suppression DAP:', error);
          return throwError(() => error);
        })
      );
  }

  // === MÉTHODES UTILITAIRES ===
  refreshVisites(): void {
    this.searchVisitesMaritimes().subscribe();
  }

  getTypeVisiteDisplayName(type: TypeVisite): string {
    const names = {
      [TypeVisite.IMPORT]: 'Import',
      [TypeVisite.EXPORT]: 'Export'
    };
    return names[type] || type;
  }

  getStatutDisplayName(statut: StatutVisiteMaritime): string {
    const names = {
      [StatutVisiteMaritime.PREVUE]: 'Prévue',
      [StatutVisiteMaritime.VALIDEE]: 'Validée',
      [StatutVisiteMaritime.ACTIVEE]: 'Activée',
      [StatutVisiteMaritime.CLOTUREE]: 'Clôturée',
      [StatutVisiteMaritime.ANNULEE]: 'Annulée'
    };
    return names[statut] || statut;
  }

  getStatutColor(statut: StatutVisiteMaritime): string {
    const colors = {
      [StatutVisiteMaritime.PREVUE]: '#6B7280',
      [StatutVisiteMaritime.VALIDEE]: '#3B82F6',
      [StatutVisiteMaritime.ACTIVEE]: '#10B981',
      [StatutVisiteMaritime.CLOTUREE]: '#8B5CF6',
      [StatutVisiteMaritime.ANNULEE]: '#EF4444'
    };
    return colors[statut] || '#6B7280';
  }

  canModifyVisite(visite: VisiteMaritimeDto): boolean {
    return visite.statut !== StatutVisiteMaritime.CLOTUREE && 
           visite.statut !== StatutVisiteMaritime.ANNULEE;
  }

  canActivateVisite(visite: VisiteMaritimeDto): boolean {
    return visite.statut === StatutVisiteMaritime.VALIDEE && !!visite.dap;
  }

  canCloseVisite(visite: VisiteMaritimeDto): boolean {
    return visite.statut === StatutVisiteMaritime.ACTIVEE;
  }

  // === DONNÉES DE RÉFÉRENCE ===
  getAccessibleTerminals(): Observable<TerminalDto[]> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<{terminals: TerminalDto[]}>(`${this.apiUrl}/accessible-terminals`, { headers })
      .pipe(
        map(response => response.terminals),
        catchError(error => {
          console.error('❌ Erreur récupération terminaux:', error);
          return throwError(() => error);
        })
      );
  }

  getAvailablePorts(typeVisite?: TypeVisite): Observable<PortDto[]> {
    const headers = this.createAuthHeaders();
    let params = new HttpParams();
    
    if (typeVisite) {
      params = params.set('typeVisite', typeVisite);
    }
    
    return this.http.get<{allPorts: PortDto[]}>(`${this.apiUrl}/available-ports`, { headers, params })
      .pipe(
        map(response => response.allPorts),
        catchError(error => {
          console.error('❌ Erreur récupération ports:', error);
          return throwError(() => error);
        })
      );
  }

  // Pour les autocompletes navires et agents
  getVessels(): Observable<NavireDto[]> {
    // Utiliser le service vessel existant
    return this.http.get<NavireDto[]>(`${environment.services.vessel}/api/vessels`)
      .pipe(
        catchError(error => {
          console.error('❌ Erreur récupération navires:', error);
          return throwError(() => error);
        })
      );
  }

  getAgentsMaritimes(): Observable<AgentMaritimeDto[]> {
    return this.http.get<AgentMaritimeDto[]>(`${environment.services.escale}/api/agents-maritimes/actifs`)
      .pipe(
        catchError(error => {
          console.error('❌ Erreur récupération agents maritimes:', error);
          return throwError(() => error);
        })
      );
  }
}