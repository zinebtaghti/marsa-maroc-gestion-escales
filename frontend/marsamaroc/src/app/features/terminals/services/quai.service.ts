// src/app/features/terminals/services/quai.service.ts - VERSION CORRIGÉE
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, throwError, of } from 'rxjs'; // 🔥 AJOUT: of
import { tap, catchError, map } from 'rxjs/operators'; // 🔥 AJOUT: map
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../auth/services/auth.service';
import { QuaiDto} from '../models/quai.model';
import { 
 
  CreateQuaiRequest, 
  UpdateQuaiRequest 
} from '../models/terminal.model'; // 🔥 CORRECTION: import depuis terminal.model.ts

@Injectable({
  providedIn: 'root'
})
export class QuaiService {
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
   * Récupère tous les quais
   */
  getAllQuais(): Observable<QuaiDto[]> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<QuaiDto[]>(`${this.apiUrl}/quais`, { headers })
      .pipe(
        tap(quais => console.log('✅ Quais chargés:', quais.length)),
        catchError((error) => {
          console.error('❌ getAllQuais failed:', error);
          return throwError(() => error);
        })
      );
  }

  /**
   * Récupère un quai par son ID
   */
  getQuaiById(id: number): Observable<QuaiDto> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<QuaiDto>(`${this.apiUrl}/quais/${id}`, { headers })
      .pipe(
        tap(quai => console.log('✅ Quai chargé:', quai)),
        catchError((error) => {
          console.error('❌ getQuaiById failed:', error);
          return throwError(() => error);
        })
      );
  }

  /**
   * Récupère les quais d'un terminal
   */
  getQuaisByTerminalId(terminalId: number): Observable<QuaiDto[]> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<QuaiDto[]>(`${this.apiUrl}/terminals/${terminalId}/quais`, { headers })
      .pipe(
        tap(quais => console.log('✅ Quais du terminal chargés:', quais.length)),
        catchError((error) => {
          console.error('❌ getQuaisByTerminalId failed:', error);
          return throwError(() => error);
        })
      );
  }

  /**
   * Récupère un quai par terminal et code
   */
  getQuaiByTerminalIdAndCode(terminalId: number, code: string): Observable<QuaiDto> {
    const headers = this.createAuthHeaders();
    
    return this.http.get<QuaiDto>(`${this.apiUrl}/terminals/${terminalId}/quais/${code}`, { headers })
      .pipe(
        tap(quai => console.log('✅ Quai trouvé par code:', quai)),
        catchError((error) => {
          console.error('❌ getQuaiByTerminalIdAndCode failed:', error);
          return throwError(() => error);
        })
      );
  }

  /**
   * Crée un nouveau quai dans un terminal
   */
  createQuai(terminalId: number, request: CreateQuaiRequest): Observable<QuaiDto> {
    const headers = this.createAuthHeaders();
    
    return this.http.post<QuaiDto>(`${this.apiUrl}/terminals/${terminalId}/quais`, request, { headers })
      .pipe(
        tap(quai => console.log('✅ Quai créé:', quai)),
        catchError((error) => {
          console.error('❌ createQuai failed:', error);
          return throwError(() => error);
        })
      );
  }

  /**
   * Met à jour un quai
   */
  updateQuai(id: number, request: UpdateQuaiRequest): Observable<QuaiDto> {
    const headers = this.createAuthHeaders();
    
    return this.http.put<QuaiDto>(`${this.apiUrl}/quais/${id}`, request, { headers })
      .pipe(
        tap(quai => console.log('✅ Quai mis à jour:', quai)),
        catchError((error) => {
          console.error('❌ updateQuai failed:', error);
          return throwError(() => error);
        })
      );
  }

  /**
   * Supprime un quai
   */
  deleteQuai(id: number): Observable<void> {
    const headers = this.createAuthHeaders();
    
    return this.http.delete<void>(`${this.apiUrl}/quais/${id}`, { headers })
      .pipe(
        tap(() => console.log('✅ Quai supprimé:', id)),
        catchError((error) => {
          console.error('❌ deleteQuai failed:', error);
          return throwError(() => error);
        })
      );
  }

  // === MÉTHODES UTILITAIRES ===

  /**
   * Génère le prochain code de quai disponible
   */
  generateNextQuaiCode(existingCodes: string[]): string {
    const baseCode = 'Q';
    let counter = 1;
    
    while (existingCodes.includes(`${baseCode}${counter.toString().padStart(2, '0')}`)) {
      counter++;
    }
    
    return `${baseCode}${counter.toString().padStart(2, '0')}`;
  }

  /**
   * Valide un code de quai
   */
  validateQuaiCode(code: string): boolean {
    const pattern = /^Q\d{2,3}$/;
    return pattern.test(code);
  }

  /**
   * 🔥 CORRECTION: Vérifie si un code de quai existe déjà dans un terminal
   * Retourne maintenant Observable<boolean> au lieu de Observable<QuaiDto[]>
   */
  checkQuaiCodeExists(terminalId: number, code: string, excludeId?: number): Observable<boolean> {
    return this.getQuaisByTerminalId(terminalId).pipe(
      map(quais => {
        const exists = quais.some(quai => 
          quai.code === code && (!excludeId || quai.id !== excludeId)
        );
        console.log(`🔍 Code ${code} exists in terminal ${terminalId}:`, exists);
        return exists;
      }),
      catchError((error) => {
        console.error('❌ checkQuaiCodeExists failed:', error);
        return of(false); // 🔥 CORRECTION: retourner false en cas d'erreur
      })
    );
  }

  /**
   * 🔥 NOUVELLE MÉTHODE: Obtient les statistiques des quais pour un terminal
   */
  getQuaisStatsByTerminal(terminalId: number): Observable<any> {
    return this.getQuaisByTerminalId(terminalId).pipe(
      map(quais => ({
        terminalId: terminalId,
        totalQuais: quais.length,
        quaisList: quais.map(quai => ({
          id: quai.id,
          code: quai.code,
          designation: quai.designation,
          nombreParcs: quai.nombreParcs || 0
        })),
        timestamp: new Date().toISOString()
      })),
      catchError((error) => {
        console.error('❌ getQuaisStatsByTerminal failed:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * 🔥 NOUVELLE MÉTHODE: Vérifie si un terminal a des quais
   */
  hasQuais(terminalId: number): Observable<boolean> {
    return this.getQuaisByTerminalId(terminalId).pipe(
      map(quais => quais.length > 0),
      catchError(() => of(false))
    );
  }

  /**
   * 🔥 NOUVELLE MÉTHODE: Obtient le nombre de quais pour un terminal
   */
  getQuaisCount(terminalId: number): Observable<number> {
    return this.getQuaisByTerminalId(terminalId).pipe(
      map(quais => quais.length),
      catchError(() => of(0))
    );
  }

  /**
   * 🔥 NOUVELLE MÉTHODE: Recherche des quais par nom
   */
  searchQuais(terminalId: number, searchTerm: string): Observable<QuaiDto[]> {
    return this.getQuaisByTerminalId(terminalId).pipe(
      map(quais => {
        if (!searchTerm.trim()) {
          return quais;
        }
        const term = searchTerm.toLowerCase();
        return quais.filter(quai =>
          quai.code.toLowerCase().includes(term) ||
          quai.designation.toLowerCase().includes(term)
        );
      }),
      catchError((error) => {
        console.error('❌ searchQuais failed:', error);
        return throwError(() => error);
      })
    );
  }
}