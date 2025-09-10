// src/app/features/terminals/services/parc.service.ts - VERSION CORRIGÉE
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, throwError, of } from 'rxjs';
import { tap, catchError, map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../auth/services/auth.service';

// 🔥 IMPORTS CORRECTS
import { ParcDto } from '../models/parc.model';
import { CreateParcRequest, UpdateParcRequest } from '../models/terminal.model';

@Injectable({
  providedIn: 'root'
})
export class ParcService {
  private readonly apiUrl = `${environment.services.terminal}/api`;

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  // Headers avec authentification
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

  // === CRUD OPERATIONS ===

  /**
   * Récupère tous les parcs
   */
  getAllParcs(): Observable<ParcDto[]> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<ParcDto[]>(`${this.apiUrl}/parcs`, { headers })
      .pipe(
        tap(parcs => console.log('✅ Parcs chargés:', parcs.length)),
        catchError((error) => {
          console.error('❌ getAllParcs failed:', error);
          return throwError(() => error);
        })
      );
  }

  /**
   * Récupère un parc par son ID
   */
  getParcById(id: number): Observable<ParcDto> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<ParcDto>(`${this.apiUrl}/parcs/${id}`, { headers })
      .pipe(
        tap(parc => console.log('✅ Parc chargé:', parc)),
        catchError((error) => {
          console.error('❌ getParcById failed:', error);
          return throwError(() => error);
        })
      );
  }

  /**
   * Récupère tous les parcs d'un terminal
   */
  getParcsByTerminalId(terminalId: number): Observable<ParcDto[]> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<ParcDto[]>(`${this.apiUrl}/terminals/${terminalId}/parcs`, { headers })
      .pipe(
        tap(parcs => console.log('✅ Parcs du terminal chargés:', parcs.length)),
        catchError((error) => {
          console.error('❌ getParcsByTerminalId failed:', error);
          return throwError(() => error);
        })
      );
  }

  /**
   * Récupère les parcs d'un quai
   */
  getParcsByQuaiId(quaiId: number): Observable<ParcDto[]> {
    // 🔥 STRATÉGIE: Essayer l'endpoint direct, puis fallback sur filtrage
    const headers = this.createAuthHeaders();
    
    return this.http.get<ParcDto[]>(`${this.apiUrl}/quais/${quaiId}/parcs`, { headers })
      .pipe(
        tap(parcs => console.log('✅ Parcs du quai chargés (direct):', parcs.length)),
        catchError((error) => {
          console.warn('⚠️ Endpoint direct quai/parcs non trouvé, fallback sur getAllParcs');
          // 🔥 FALLBACK: Si l'endpoint direct n'existe pas, filtrer tous les parcs
          return this.getAllParcs().pipe(
            map(allParcs => allParcs.filter(parc => parc.quaiId === quaiId)),
            tap(parcs => console.log('✅ Parcs du quai chargés (fallback):', parcs.length))
          );
        })
      );
  }

  /**
   * Récupère un parc par quai et code
   */
  getParcByQuaiIdAndCode(quaiId: number, code: string): Observable<ParcDto> {
    return this.getParcsByQuaiId(quaiId).pipe(
      map(parcs => {
        const parc = parcs.find(p => p.code === code);
        if (!parc) {
          throw new Error(`Parc avec le code ${code} non trouvé dans le quai ${quaiId}`);
        }
        return parc;
      }),
      tap(parc => console.log('✅ Parc trouvé par code:', parc)),
      catchError((error) => {
        console.error('❌ getParcByQuaiIdAndCode failed:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Crée un nouveau parc dans un quai
   * 🔥 CORRECTION: Utilise l'URL exacte de votre backend TerminalController
   */
createParc(quaiId: number, request: CreateParcRequest): Observable<ParcDto> {
  const headers = this.createAuthHeaders();
  
  // ✅ URL finale: /api/parcs/quai/{quaiId}
  console.log(`🔄 POST ${this.apiUrl}/parcs/quai/${quaiId}`, request);
  
  return this.http.post<ParcDto>(`${this.apiUrl}/parcs/quai/${quaiId}`, request, { headers })
    .pipe(
      tap(parc => console.log('✅ Parc créé:', parc)),
      catchError((error) => {
        console.error('❌ createParc failed:', error);
        return throwError(() => error);
      })
    );
}

  /**
   * Met à jour un parc
   */
  updateParc(id: number, request: UpdateParcRequest): Observable<ParcDto> {
    const headers = this.createAuthHeaders();
    
    return this.http.put<ParcDto>(`${this.apiUrl}/parcs/${id}`, request, { headers })
      .pipe(
        tap(parc => console.log('✅ Parc mis à jour:', parc)),
        catchError((error) => {
          console.error('❌ updateParc failed:', error);
          return throwError(() => error);
        })
      );
  }

  /**
   * Supprime un parc
   */
  deleteParc(id: number): Observable<void> {
    const headers = this.createAuthHeaders();
    
    return this.http.delete<void>(`${this.apiUrl}/parcs/${id}`, { headers })
      .pipe(
        tap(() => console.log('✅ Parc supprimé:', id)),
        catchError((error) => {
          console.error('❌ deleteParc failed:', error);
          return throwError(() => error);
        })
      );
  }

  // === MÉTHODES UTILITAIRES ===

  /**
   * Génère le prochain code de parc disponible pour un quai
   */
  generateNextParcCode(existingCodes: string[]): string {
    const baseCode = 'P';
    let counter = 1;
    
    while (existingCodes.includes(`${baseCode}${counter.toString().padStart(3, '0')}`)) {
      counter++;
    }
    
    return `${baseCode}${counter.toString().padStart(3, '0')}`;
  }

  /**
   * Valide un code de parc
   */
  validateParcCode(code: string): boolean {
    const pattern = /^P\d{3,4}$/;
    return pattern.test(code);
  }

  /**
   * Vérifie si un code de parc existe déjà dans un quai
   */
  checkParcCodeExists(quaiId: number, code: string, excludeId?: number): Observable<boolean> {
    return this.getParcsByQuaiId(quaiId).pipe(
      map(parcs => {
        const exists = parcs.some(parc => 
          parc.code === code && (!excludeId || parc.id !== excludeId)
        );
        console.log(`🔍 Code ${code} exists in quai ${quaiId}:`, exists);
        return exists;
      }),
      catchError((error) => {
        console.error('❌ checkParcCodeExists failed:', error);
        return of(false);
      })
    );
  }

  /**
   * Obtient les statistiques des parcs pour un terminal
   */
  getParcStatsByTerminal(terminalId: number): Observable<any> {
    return this.getParcsByTerminalId(terminalId).pipe(
      map(parcs => ({
        totalParcs: parcs.length,
        parcsByQuai: parcs.reduce((acc, parc) => {
          const quaiId = parc.quaiId;
          acc[quaiId] = (acc[quaiId] || 0) + 1;
          return acc;
        }, {} as { [key: number]: number }),
        timestamp: new Date().toISOString()
      })),
      catchError((error) => {
        console.error('❌ getParcStatsByTerminal failed:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Filtre les parcs par quai pour un terminal donné
   */
  filterParcsByQuai(terminalParcs: ParcDto[], selectedQuaiId: number | null): ParcDto[] {
    if (!selectedQuaiId) {
      return terminalParcs;
    }
    
    return terminalParcs.filter(parc => parc.quaiId === selectedQuaiId);
  }

  /**
   * Groupe les parcs par quai
   */
  groupParcsByQuai(parcs: ParcDto[]): { [quaiId: number]: ParcDto[] } {
    return parcs.reduce((groups, parc) => {
      const quaiId = parc.quaiId;
      if (!groups[quaiId]) {
        groups[quaiId] = [];
      }
      groups[quaiId].push(parc);
      return groups;
    }, {} as { [quaiId: number]: ParcDto[] });
  }

  /**
   * Vérifie si un terminal a des parcs
   */
  hasParcs(terminalId: number): Observable<boolean> {
    return this.getParcsByTerminalId(terminalId).pipe(
      map(parcs => parcs.length > 0),
      catchError(() => of(false))
    );
  }

  /**
   * Obtient le nombre de parcs pour un terminal
   */
  getParcsCount(terminalId: number): Observable<number> {
    return this.getParcsByTerminalId(terminalId).pipe(
      map(parcs => parcs.length),
      catchError(() => of(0))
    );
  }

  /**
   * Obtient le nombre de parcs pour un quai
   */
  getParcsCountByQuai(quaiId: number): Observable<number> {
    return this.getParcsByQuaiId(quaiId).pipe(
      map(parcs => parcs.length),
      catchError(() => of(0))
    );
  }

  /**
   * Recherche des parcs par nom
   */
  searchParcs(terminalId: number, searchTerm: string): Observable<ParcDto[]> {
    return this.getParcsByTerminalId(terminalId).pipe(
      map(parcs => {
        if (!searchTerm.trim()) {
          return parcs;
        }
        const term = searchTerm.toLowerCase();
        return parcs.filter(parc =>
          parc.code.toLowerCase().includes(term) ||
          parc.designation.toLowerCase().includes(term)
        );
      }),
      catchError((error) => {
        console.error('❌ searchParcs failed:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Recherche des parcs par nom dans un quai spécifique
   */
  searchParcsInQuai(quaiId: number, searchTerm: string): Observable<ParcDto[]> {
    return this.getParcsByQuaiId(quaiId).pipe(
      map(parcs => {
        if (!searchTerm.trim()) {
          return parcs;
        }
        const term = searchTerm.toLowerCase();
        return parcs.filter(parc =>
          parc.code.toLowerCase().includes(term) ||
          parc.designation.toLowerCase().includes(term)
        );
      }),
      catchError((error) => {
        console.error('❌ searchParcsInQuai failed:', error);
        return throwError(() => error);
      })
    );
  }
}