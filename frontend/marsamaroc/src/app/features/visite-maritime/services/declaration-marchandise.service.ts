// src/app/features/visite-maritime/services/declaration-marchandise.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpHeaders } from '@angular/common/http';
import { Observable, BehaviorSubject, throwError, of } from 'rxjs';
import { tap, catchError, map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../auth/services/auth.service';

import {
  DeclarationMarchandiseDto,
  ConnaissementDto,
  ConteneurDto,
  RoRoDto,
  DiversDto,
  CreateConnaissementRequest,
  CreateConteneurRequest,
  CreateRoRoRequest,
  CreateDiversRequest,
  TypeContenant,
  QuodISO,
  EtatChargement,
  NatureMarchandise,
  ReferenceData
} from '../models/declaration-marchandise.model';

@Injectable({
  providedIn: 'root'
})
export class DeclarationMarchandiseService {
  private readonly apiUrl = `${environment.services.escale}/api/declaration-marchandise`;
  
  // Cache pour les déclarations
  private declarationsSubject = new BehaviorSubject<DeclarationMarchandiseDto[]>([]);
  public declarations$ = this.declarationsSubject.asObservable();

  // Cache pour les données de référence
  private referenceDataSubject = new BehaviorSubject<ReferenceData | null>(null);
  public referenceData$ = this.referenceDataSubject.asObservable();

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

  // ===== DÉCLARATION COMPLÈTE =====

  getDeclarationCompleteByVisiteMaritimeId(visiteMaritimeId: number): Observable<DeclarationMarchandiseDto> {
    const headers = this.createAuthHeaders();
    console.log('🔍 Récupération déclaration complète pour visite:', visiteMaritimeId);
    
    return this.http.get<DeclarationMarchandiseDto>(`${this.apiUrl}/visite/${visiteMaritimeId}`, { headers })
      .pipe(
        tap(declaration => {
          console.log('✅ Déclaration complète récupérée:', declaration);
        }),
        catchError(error => {
          console.error('❌ Erreur récupération déclaration:', error);
          return throwError(() => error);
        })
      );
  }

  // ===== GESTION DES CONNAISSEMENTS =====

  createConnaissement(request: CreateConnaissementRequest): Observable<ConnaissementDto> {
    const headers = this.createAuthHeaders();
    console.log('🆕 Création connaissement:', request);
    
    return this.http.post<ConnaissementDto>(`${this.apiUrl}/connaissements`, request, { headers })
      .pipe(
        tap(connaissement => {
          console.log('✅ Connaissement créé:', connaissement);
        }),
        catchError(error => {
          console.error('❌ Erreur création connaissement:', error);
          return throwError(() => error);
        })
      );
  }

  updateConnaissement(id: number, request: CreateConnaissementRequest): Observable<ConnaissementDto> {
    const headers = this.createAuthHeaders();
    console.log('📝 Modification connaissement:', id, request);
    
    return this.http.put<ConnaissementDto>(`${this.apiUrl}/connaissements/${id}`, request, { headers })
      .pipe(
        tap(connaissement => {
          console.log('✅ Connaissement modifié:', connaissement);
        }),
        catchError(error => {
          console.error('❌ Erreur modification connaissement:', error);
          return throwError(() => error);
        })
      );
  }

  deleteConnaissement(id: number): Observable<void> {
    const headers = this.createAuthHeaders();
    console.log('🗑️ Suppression connaissement:', id);
    
    return this.http.delete<void>(`${this.apiUrl}/connaissements/${id}`, { headers })
      .pipe(
        tap(() => {
          console.log('✅ Connaissement supprimé:', id);
        }),
        catchError(error => {
          console.error('❌ Erreur suppression connaissement:', error);
          return throwError(() => error);
        })
      );
  }

  getConnaissementById(id: number): Observable<ConnaissementDto> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<ConnaissementDto>(`${this.apiUrl}/connaissements/${id}`, { headers })
      .pipe(
        tap(connaissement => {
          console.log('✅ Connaissement récupéré:', connaissement);
        }),
        catchError(error => {
          console.error('❌ Erreur récupération connaissement:', error);
          return throwError(() => error);
        })
      );
  }

  getConnaissementsByVisiteMaritimeId(visiteMaritimeId: number): Observable<ConnaissementDto[]> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<ConnaissementDto[]>(`${this.apiUrl}/connaissements/visite/${visiteMaritimeId}`, { headers })
      .pipe(
        tap(connaissements => {
          console.log('✅ Connaissements récupérés:', connaissements.length);
        }),
        catchError(error => {
          console.error('❌ Erreur récupération connaissements:', error);
          return throwError(() => error);
        })
      );
  }

getConnaissementsByTypeContenant(visiteMaritimeId: number, typeContenant: TypeContenant): Observable<ConnaissementDto[]> {
  const headers = this.createAuthHeaders(); // ← AJOUTER CETTE LIGNE
  console.log('🔍 SERVICE - Recherche connaissements:', { visiteMaritimeId, typeContenant });
  
  return this.http.get<ConnaissementDto[]>(`${this.apiUrl}/connaissements/visite/${visiteMaritimeId}/type/${typeContenant}`, { headers }) // ← AJOUTER { headers }
    .pipe(
      tap(result => console.log('🔍 SERVICE - Résultat API:', result)),
      catchError(error => {
        console.error('❌ SERVICE - Erreur API:', error);
        return of([]); // Retourner un tableau vide en cas d'erreur
      })
    );
}

  // ===== GESTION DES CONTENEURS =====

  createConteneur(request: CreateConteneurRequest): Observable<ConteneurDto> {
    const headers = this.createAuthHeaders();
    console.log('🆕 Création conteneur:', request);
    
    return this.http.post<ConteneurDto>(`${this.apiUrl}/conteneurs`, request, { headers })
      .pipe(
        tap(conteneur => {
          console.log('✅ Conteneur créé:', conteneur);
        }),
        catchError(error => {
          console.error('❌ Erreur création conteneur:', error);
          return throwError(() => error);
        })
      );
  }

  updateConteneur(id: number, request: CreateConteneurRequest): Observable<ConteneurDto> {
    const headers = this.createAuthHeaders();
    console.log('📝 Modification conteneur:', id, request);
    
    return this.http.put<ConteneurDto>(`${this.apiUrl}/conteneurs/${id}`, request, { headers })
      .pipe(
        tap(conteneur => {
          console.log('✅ Conteneur modifié:', conteneur);
        }),
        catchError(error => {
          console.error('❌ Erreur modification conteneur:', error);
          return throwError(() => error);
        })
      );
  }

  deleteConteneur(id: number): Observable<void> {
    const headers = this.createAuthHeaders();
    console.log('🗑️ Suppression conteneur:', id);
    
    return this.http.delete<void>(`${this.apiUrl}/conteneurs/${id}`, { headers })
      .pipe(
        tap(() => {
          console.log('✅ Conteneur supprimé:', id);
        }),
        catchError(error => {
          console.error('❌ Erreur suppression conteneur:', error);
          return throwError(() => error);
        })
      );
  }

  getConteneurById(id: number): Observable<ConteneurDto> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<ConteneurDto>(`${this.apiUrl}/conteneurs/${id}`, { headers })
      .pipe(
        catchError(error => {
          console.error('❌ Erreur récupération conteneur:', error);
          return throwError(() => error);
        })
      );
  }

  getConteneursByConnaissementId(connaissementId: number): Observable<ConteneurDto[]> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<ConteneurDto[]>(`${this.apiUrl}/conteneurs/connaissement/${connaissementId}`, { headers })
      .pipe(
        tap(conteneurs => {
          console.log('✅ Conteneurs du connaissement récupérés:', conteneurs.length);
        }),
        catchError(error => {
          console.error('❌ Erreur récupération conteneurs:', error);
          return throwError(() => error);
        })
      );
  }

  getConteneursByVisiteMaritimeId(visiteMaritimeId: number): Observable<ConteneurDto[]> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<ConteneurDto[]>(`${this.apiUrl}/conteneurs/visite/${visiteMaritimeId}`, { headers })
      .pipe(
        tap(conteneurs => {
          console.log('✅ Conteneurs de la visite récupérés:', conteneurs.length);
        }),
        catchError(error => {
          console.error('❌ Erreur récupération conteneurs visite:', error);
          return throwError(() => error);
        })
      );
  }

  // ===== GESTION DES RORO =====

  createRoRo(request: CreateRoRoRequest): Observable<RoRoDto> {
    const headers = this.createAuthHeaders();
    console.log('🆕 Création RoRo:', request);
    
    return this.http.post<RoRoDto>(`${this.apiUrl}/roros`, request, { headers })
      .pipe(
        tap(roRo => {
          console.log('✅ RoRo créé:', roRo);
        }),
        catchError(error => {
          console.error('❌ Erreur création RoRo:', error);
          return throwError(() => error);
        })
      );
  }

  updateRoRo(id: number, request: CreateRoRoRequest): Observable<RoRoDto> {
    const headers = this.createAuthHeaders();
    console.log('📝 Modification RoRo:', id, request);
    
    return this.http.put<RoRoDto>(`${this.apiUrl}/roros/${id}`, request, { headers })
      .pipe(
        tap(roRo => {
          console.log('✅ RoRo modifié:', roRo);
        }),
        catchError(error => {
          console.error('❌ Erreur modification RoRo:', error);
          return throwError(() => error);
        })
      );
  }

  deleteRoRo(id: number): Observable<void> {
    const headers = this.createAuthHeaders();
    console.log('🗑️ Suppression RoRo:', id);
    
    return this.http.delete<void>(`${this.apiUrl}/roros/${id}`, { headers })
      .pipe(
        tap(() => {
          console.log('✅ RoRo supprimé:', id);
        }),
        catchError(error => {
          console.error('❌ Erreur suppression RoRo:', error);
          return throwError(() => error);
        })
      );
  }

  getRoRoById(id: number): Observable<RoRoDto> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<RoRoDto>(`${this.apiUrl}/roros/${id}`, { headers })
      .pipe(
        catchError(error => {
          console.error('❌ Erreur récupération RoRo:', error);
          return throwError(() => error);
        })
      );
  }

  getRoRosByConnaissementId(connaissementId: number): Observable<RoRoDto[]> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<RoRoDto[]>(`${this.apiUrl}/roros/connaissement/${connaissementId}`, { headers })
      .pipe(
        tap(roRos => {
          console.log('✅ RoRos du connaissement récupérés:', roRos.length);
        }),
        catchError(error => {
          console.error('❌ Erreur récupération RoRos:', error);
          return throwError(() => error);
        })
      );
  }

  getRoRosByVisiteMaritimeId(visiteMaritimeId: number): Observable<RoRoDto[]> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<RoRoDto[]>(`${this.apiUrl}/roros/visite/${visiteMaritimeId}`, { headers })
      .pipe(
        tap(roRos => {
          console.log('✅ RoRos de la visite récupérés:', roRos.length);
        }),
        catchError(error => {
          console.error('❌ Erreur récupération RoRos visite:', error);
          return throwError(() => error);
        })
      );
  }

  // ===== GESTION DES MARCHANDISES DIVERSES =====

  createDivers(request: CreateDiversRequest): Observable<DiversDto> {
    const headers = this.createAuthHeaders();
    console.log('🆕 Création Divers:', request);
    
    return this.http.post<DiversDto>(`${this.apiUrl}/marchandises-diverses`, request, { headers })
      .pipe(
        tap(divers => {
          console.log('✅ Divers créé:', divers);
        }),
        catchError(error => {
          console.error('❌ Erreur création Divers:', error);
          return throwError(() => error);
        })
      );
  }

  updateDivers(id: number, request: CreateDiversRequest): Observable<DiversDto> {
    const headers = this.createAuthHeaders();
    console.log('📝 Modification Divers:', id, request);
    
    return this.http.put<DiversDto>(`${this.apiUrl}/marchandises-diverses/${id}`, request, { headers })
      .pipe(
        tap(divers => {
          console.log('✅ Divers modifié:', divers);
        }),
        catchError(error => {
          console.error('❌ Erreur modification Divers:', error);
          return throwError(() => error);
        })
      );
  }

  deleteDivers(id: number): Observable<void> {
    const headers = this.createAuthHeaders();
    console.log('🗑️ Suppression Divers:', id);
    
    return this.http.delete<void>(`${this.apiUrl}/marchandises-diverses/${id}`, { headers })
      .pipe(
        tap(() => {
          console.log('✅ Divers supprimé:', id);
        }),
        catchError(error => {
          console.error('❌ Erreur suppression Divers:', error);
          return throwError(() => error);
        })
      );
  }

  getDiversById(id: number): Observable<DiversDto> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<DiversDto>(`${this.apiUrl}/marchandises-diverses/${id}`, { headers })
      .pipe(
        catchError(error => {
          console.error('❌ Erreur récupération Divers:', error);
          return throwError(() => error);
        })
      );
  }

  getDiversByConnaissementId(connaissementId: number): Observable<DiversDto[]> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<DiversDto[]>(`${this.apiUrl}/marchandises-diverses/connaissement/${connaissementId}`, { headers })
      .pipe(
        tap(diversList => {
          console.log('✅ Divers du connaissement récupérés:', diversList.length);
        }),
        catchError(error => {
          console.error('❌ Erreur récupération Divers:', error);
          return throwError(() => error);
        })
      );
  }

  getDiversByVisiteMaritimeId(visiteMaritimeId: number): Observable<DiversDto[]> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<DiversDto[]>(`${this.apiUrl}/marchandises-diverses/visite/${visiteMaritimeId}`, { headers })
      .pipe(
        tap(diversList => {
          console.log('✅ Divers de la visite récupérés:', diversList.length);
        }),
        catchError(error => {
          console.error('❌ Erreur récupération Divers visite:', error);
          return throwError(() => error);
        })
      );
  }

  // ===== DONNÉES DE RÉFÉRENCE =====

  getTypesContenant(): Observable<{ typesContenant: TypeContenant[], descriptions: any }> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<{ typesContenant: TypeContenant[], descriptions: any }>(`${this.apiUrl}/reference/types-contenant`, { headers })
      .pipe(
        tap(response => {
          console.log('✅ Types contenant récupérés:', response.typesContenant.length);
        }),
        catchError(error => {
          console.error('❌ Erreur récupération types contenant:', error);
          return throwError(() => error);
        })
      );
  }

  getQuodISO(): Observable<{ quodISOs: QuodISO[], descriptions: any }> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<{ quodISOs: QuodISO[], descriptions: any }>(`${this.apiUrl}/reference/quod-iso`, { headers })
      .pipe(
        tap(response => {
          console.log('✅ QuodISO récupérés:', response.quodISOs.length);
        }),
        catchError(error => {
          console.error('❌ Erreur récupération QuodISO:', error);
          return throwError(() => error);
        })
      );
  }

  getDistinctMarques(): Observable<string[]> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<string[]>(`${this.apiUrl}/reference/marques`, { headers })
      .pipe(
        tap(marques => {
          console.log('✅ Marques récupérées:', marques.length);
        }),
        catchError(error => {
          console.error('❌ Erreur récupération marques:', error);
          return throwError(() => error);
        })
      );
  }

  getDistinctModelesByMarque(marque: string): Observable<string[]> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<string[]>(`${this.apiUrl}/reference/marques/${marque}/modeles`, { headers })
      .pipe(
        tap(modeles => {
          console.log(`✅ Modèles pour ${marque} récupérés:`, modeles.length);
        }),
        catchError(error => {
          console.error(`❌ Erreur récupération modèles pour ${marque}:`, error);
          return throwError(() => error);
        })
      );
  }

  getDistinctCodesMarchandise(): Observable<string[]> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<string[]>(`${this.apiUrl}/reference/codes-marchandise`, { headers })
      .pipe(
        tap(codes => {
          console.log('✅ Codes marchandise récupérés:', codes.length);
        }),
        catchError(error => {
          console.error('❌ Erreur récupération codes marchandise:', error);
          return throwError(() => error);
        })
      );
  }

  // ===== MÉTHODES UTILITAIRES =====

  getTypeContenantDisplayName(type: TypeContenant): string {
    const names = {
      [TypeContenant.CONTENEUR]: 'Conteneur',
      [TypeContenant.RORO]: 'RoRo',
      [TypeContenant.DIVERS]: 'Marchandises Diverses'
    };
    return names[type] || type;
  }

  getTypeContenantIcon(type: TypeContenant): string {
    const icons = {
      [TypeContenant.CONTENEUR]: '📦',
      [TypeContenant.RORO]: '🚗',
      [TypeContenant.DIVERS]: '📋'
    };
    return icons[type] || '📦';
  }

  getTypeContenantColor(type: TypeContenant): string {
    const colors = {
      [TypeContenant.CONTENEUR]: '#3B82F6',
      [TypeContenant.RORO]: '#F59E0B',
      [TypeContenant.DIVERS]: '#10B981'
    };
    return colors[type] || '#6B7280';
  }

  getQuodISODisplayName(quod: QuodISO): string {
    const names = {
      [QuodISO.DRY_20_STANDARD]: '22G1 - 20 pieds Standard Dry Van',
      [QuodISO.REEFER_20_STANDARD]: '22R1 - 20 pieds Standard Reefer',
      [QuodISO.DRY_40_STANDARD]: '45G1 - 40 pieds Standard Dry Van',
      [QuodISO.REEFER_40_STANDARD]: '45R1 - 40 pieds Standard Reefer',
      [QuodISO.DRY_40_HIGH]: '45H1 - 40 pieds High Cube Dry Van',
      [QuodISO.OPEN_TOP_20]: '22U1 - 20 pieds Standard Open Top',
      [QuodISO.OPEN_TOP_40]: '45U1 - 40 pieds Standard Open Top'
    };
    return names[quod] || quod;
  }

  getEtatChargementDisplayName(etat: EtatChargement): string {
    const names = {
      [EtatChargement.PLEIN]: 'Plein',
      [EtatChargement.VIDE]: 'Vide'
    };
    return names[etat] || etat;
  }

  getNatureMarchandiseDisplayName(nature: NatureMarchandise): string {
    const names = {
      [NatureMarchandise.NORMAL]: 'Normal',
      [NatureMarchandise.DANGEREUX]: 'Dangereux',
      [NatureMarchandise.SPECIAL]: 'Spécial'
    };
    return names[nature] || nature;
  }

  getNatureMarchandiseColor(nature: NatureMarchandise): string {
    const colors = {
      [NatureMarchandise.NORMAL]: '#10B981',
      [NatureMarchandise.DANGEREUX]: '#EF4444',
      [NatureMarchandise.SPECIAL]: '#F59E0B'
    };
    return colors[nature] || '#6B7280';
  }

  getNatureMarchandiseIcon(nature: NatureMarchandise): string {
    const icons = {
      [NatureMarchandise.NORMAL]: '✅',
      [NatureMarchandise.DANGEREUX]: '⚠️',
      [NatureMarchandise.SPECIAL]: '⭐'
    };
    return icons[nature] || '📦';
  }

  // Validation des formulaires
  validateConnaissementForm(data: CreateConnaissementRequest): string[] {
    const errors: string[] = [];
    
    if (!data.numeroConnaissement?.trim()) {
      errors.push('Le numéro de connaissement est obligatoire');
    }
    
    if (!data.typeContenant) {
      errors.push('Le type de contenant est obligatoire');
    }
    
    // Validation selon le type
    switch (data.typeContenant) {
      case TypeContenant.RORO:
        if (!data.quantiteUnite) {
          errors.push('Le nombre d\'unités est obligatoire pour un connaissement RoRo');
        }
        if (data.tonnage || data.volume) {
          errors.push('Seul le nombre d\'unités doit être renseigné pour un connaissement RoRo');
        }
        break;
        
      case TypeContenant.CONTENEUR:
        if (!data.tonnage) {
          errors.push('Le tonnage est obligatoire pour un connaissement Conteneur');
        }
        if (data.quantiteUnite || data.volume) {
          errors.push('Seul le tonnage doit être renseigné pour un connaissement Conteneur');
        }
        break;
        
      case TypeContenant.DIVERS:
        if (!data.volume) {
          errors.push('Le volume est obligatoire pour un connaissement Divers');
        }
        if (data.quantiteUnite || data.tonnage) {
          errors.push('Seul le volume doit être renseigné pour un connaissement Divers');
        }
        break;
    }
    
    return errors;
  }

  validateConteneurForm(data: CreateConteneurRequest): string[] {
    const errors: string[] = [];
    
    if (!data.numeroConteneur?.trim()) {
      errors.push('Le numéro de conteneur est obligatoire');
    } else if (!this.isValidNumeroConteneur(data.numeroConteneur)) {
      errors.push('Le numéro de conteneur doit avoir le format: 4 lettres majuscules + 7 chiffres');
    }
    
    if (!data.quodISO) {
      errors.push('Le QuodISO est obligatoire');
    }
    
    if (!data.etatChargement) {
      errors.push('L\'état de chargement est obligatoire');
    }
    
    return errors;
  }

  validateRoRoForm(data: CreateRoRoRequest): string[] {
    const errors: string[] = [];
    
    if (!data.numeroVNM?.trim()) {
      errors.push('Le numéro VNM est obligatoire');
    }
    
    if (!data.marque?.trim()) {
      errors.push('La marque est obligatoire');
    }
    
    if (!data.modele?.trim()) {
      errors.push('Le modèle est obligatoire');
    }
    
    return errors;
  }

  validateDiversForm(data: CreateDiversRequest): string[] {
    const errors: string[] = [];
    
    if (!data.codeMarchandise?.trim()) {
      errors.push('Le code marchandise est obligatoire');
    }
    
    if (!data.natureMarchandise) {
      errors.push('La nature de la marchandise est obligatoire');
    }
    
    return errors;
  }

  // Validation numéro conteneur
  isValidNumeroConteneur(numero: string): boolean {
    if (!numero || numero.length !== 11) {
      return false;
    }
    
    const lettres = numero.substring(0, 4);
    const chiffres = numero.substring(4);
    
    return /^[A-Z]{4}$/.test(lettres) && /^\d{7}$/.test(chiffres);
  }

  // Formatage numéro conteneur
  formatNumeroConteneur(numero: string): string {
    if (!numero) return '';
    
    // Supprimer tous les caractères non alphanumériques
    const clean = numero.toUpperCase().replace(/[^A-Z0-9]/g, '');
    
    // Formater: 4 lettres + 7 chiffres
    if (clean.length <= 4) {
      return clean;
    } else if (clean.length <= 11) {
      return clean.substring(0, 4) + clean.substring(4);
    } else {
      return clean.substring(0, 4) + clean.substring(4, 11);
    }
  }

  // Calcul poids net
  calculatePoidsNet(poidsBrut?: number, tare?: number): number | null {
    if (poidsBrut && tare) {
      return poidsBrut - tare;
    }
    return null;
  }

  // Formatage des dates
  formatDate(date: Date | string): string {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  // Formatage des ports
  getPortsSummary(portProvenance?: any, portDestination?: any): string {
    const provenance = portProvenance?.designation || 'N/A';
    const destination = portDestination?.designation || 'N/A';
    return `${provenance} → ${destination}`;
  }

  // Cache management
  refreshDeclarations(): void {
    // Méthode pour rafraîchir le cache si nécessaire
    console.log('🔄 Rafraîchissement du cache des déclarations');
  }

  clearCache(): void {
    this.declarationsSubject.next([]);
    this.referenceDataSubject.next(null);
    console.log('🗑️ Cache des déclarations vidé');
  }
}

