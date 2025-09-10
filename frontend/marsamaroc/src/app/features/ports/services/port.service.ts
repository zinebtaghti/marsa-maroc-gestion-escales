import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, BehaviorSubject, of, combineLatest, forkJoin } from 'rxjs';
import { map, tap, catchError, shareReplay, switchMap } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { Quai, CreateQuaiRequest, UpdateQuaiRequest } from '../models/quai.model';
import { Parc, CreateParcRequest, UpdateParcRequest } from '../models/parc.model';
import { PortStatistics } from '../models/port-stats.model';
import { PortHierarchy, QuaiWithParcs } from '../models/port-hierarchy.model';
import { Port, CreatePortRequest, UpdatePortRequest } from '../models/port.model';
import { MicroserviceManagerService } from '../../../core/services/microservice-manager.service';

@Injectable({
  providedIn: 'root'
})
export class PortService {
  
  // Cache local optimisé
  private portsCache$ = new BehaviorSubject<Port[]>([]);
  public ports$ = this.portsCache$.asObservable();

  // Cache pour les relations
  private quaisCache = new Map<number, Observable<Quai[]>>();
  private parcsCache = new Map<number, Observable<Parc[]>>();

  constructor(
    private http: HttpClient,
    private microserviceManager: MicroserviceManagerService
  ) {
    console.log('[PortService] Service simplifié initialisé');
  }

  // === GESTION DES PORTS (SIMPLIFIÉE) ===

  /**
   * Récupère tous les ports
   */
  getAllPorts(): Observable<Port[]> {
    console.log('[PortService] Récupération de tous les ports (version simplifiée)...');
    
    return this.microserviceManager.get<Port[]>('port', '/api/ports').pipe(
      tap(ports => {
        console.log(`[PortService] ${ports.length} ports récupérés`);
        this.portsCache$.next(ports);
      }),
      catchError(error => {
        console.error('[PortService] Erreur getAllPorts:', error);
        return of(this.getTestPorts());
      }),
      shareReplay(1)
    );
  }

  /**
   * Récupère un port par son ID
   */
  getPortById(id: number): Observable<Port> {
    console.log(`[PortService] Récupération du port ID: ${id}`);
    
    return this.microserviceManager.get<Port>('port', `/api/ports/${id}`).pipe(
      tap(port => console.log(`[PortService] Port récupéré:`, port)),
      catchError(error => {
        console.error(`[PortService] Erreur getPortById(${id}):`, error);
        throw error;
      })
    );
  }

  /**
   * Crée un nouveau port
   */
  createPort(request: CreatePortRequest): Observable<Port> {
    console.log('[PortService] Création d\'un nouveau port:', request);
    
    return this.microserviceManager.post<Port>('port', '/api/ports', request).pipe(
      tap(port => {
        console.log('[PortService] Port créé:', port);
        this.invalidateCache();
      }),
      catchError(error => {
        console.error('[PortService] Erreur createPort:', error);
        throw error;
      })
    );
  }

  /**
   * Met à jour un port
   */
  updatePort(id: number, request: UpdatePortRequest): Observable<Port> {
    console.log(`[PortService] Mise à jour du port ${id}:`, request);
    
    return this.microserviceManager.put<Port>('port', `/api/ports/${id}`, request).pipe(
      tap(port => {
        console.log('[PortService] Port mis à jour:', port);
        this.invalidateCache();
      }),
      catchError(error => {
        console.error(`[PortService] Erreur updatePort(${id}):`, error);
        throw error;
      })
    );
  }

  /**
   * Supprime un port
   */
  deletePort(id: number): Observable<void> {
    console.log(`[PortService] Suppression du port ${id}`);
    
    return this.microserviceManager.delete<void>('port', `/api/ports/${id}`).pipe(
      tap(() => {
        console.log(`[PortService] Port ${id} supprimé`);
        this.invalidateCache();
      }),
      catchError(error => {
        console.error(`[PortService] Erreur deletePort(${id}):`, error);
        throw error;
      })
    );
  }

  // === GESTION DES QUAIS (SIMPLIFIÉE) ===

  /**
   * Récupère tous les quais d'un port
   */
  getQuaisByPortId(portId: number): Observable<Quai[]> {
    console.log(`[PortService] Récupération des quais du port ${portId}`);

    // Vérifier le cache
    if (this.quaisCache.has(portId)) {
      return this.quaisCache.get(portId)!;
    }

    // Créer l'observable et le mettre en cache
    const quais$ = this.microserviceManager.get<Quai[]>('port', `/api/ports/${portId}/quais`).pipe(
      tap(quais => console.log(`[PortService] ${quais.length} quais récupérés pour le port ${portId}`)),
      catchError(error => {
        console.error(`[PortService] Erreur getQuaisByPortId(${portId}):`, error);
        this.quaisCache.delete(portId);
        return of([]);
      }),
      shareReplay(1)
    );

    this.quaisCache.set(portId, quais$);
    return quais$;
  }

  /**
   * Récupère un quai par son ID
   */
  getQuaiById(id: number): Observable<Quai> {
    return this.microserviceManager.get<Quai>('quai', `/api/quais/${id}`).pipe(
      catchError(error => {
        console.error(`[PortService] Erreur getQuaiById(${id}):`, error);
        throw error;
      })
    );
  }

  /**
   * Crée un nouveau quai dans un port
   */
  createQuai(portId: number, request: CreateQuaiRequest): Observable<Quai> {
    return this.microserviceManager.post<Quai>('port', `/api/ports/${portId}/quais`, request).pipe(
      tap(() => {
        console.log(`[PortService] Quai créé dans le port ${portId}`);
        this.invalidatePortCache(portId);
      }),
      catchError(error => {
        console.error(`[PortService] Erreur createQuai:`, error);
        throw error;
      })
    );
  }

  /**
   * Met à jour un quai
   */
  updateQuai(id: number, request: UpdateQuaiRequest): Observable<Quai> {
    return this.microserviceManager.put<Quai>('quai', `/api/quais/${id}`, request).pipe(
      tap(() => {
        console.log(`[PortService] Quai ${id} mis à jour`);
        this.invalidateCache();
      }),
      catchError(error => {
        console.error(`[PortService] Erreur updateQuai(${id}):`, error);
        throw error;
      })
    );
  }

  /**
   * Supprime un quai
   */
  deleteQuai(id: number): Observable<void> {
    return this.microserviceManager.delete<void>('quai', `/api/quais/${id}`).pipe(
      tap(() => {
        console.log(`[PortService] Quai ${id} supprimé`);
        this.invalidateCache();
      }),
      catchError(error => {
        console.error(`[PortService] Erreur deleteQuai(${id}):`, error);
        throw error;
      })
    );
  }

  // === GESTION DES PARCS (SIMPLIFIÉE) ===

  /**
   * Récupère tous les parcs d'un port
   */
  getParcsByPortId(portId: number): Observable<Parc[]> {
    console.log(`[PortService] Récupération des parcs du port ${portId}`);

    // Vérifier le cache
    if (this.parcsCache.has(portId)) {
      return this.parcsCache.get(portId)!;
    }

    // Créer l'observable et le mettre en cache
    const parcs$ = this.microserviceManager.get<Parc[]>('port', `/api/ports/${portId}/parcs`).pipe(
      tap(parcs => console.log(`[PortService] ${parcs.length} parcs récupérés pour le port ${portId}`)),
      catchError(error => {
        console.error(`[PortService] Erreur getParcsByPortId(${portId}):`, error);
        this.parcsCache.delete(portId);
        return of([]);
      }),
      shareReplay(1)
    );

    this.parcsCache.set(portId, parcs$);
    return parcs$;
  }

  /**
   * Récupère tous les parcs d'un quai
   */
  getParcsByQuaiId(quaiId: number): Observable<Parc[]> {
    console.log(`[PortService] Récupération des parcs du quai ${quaiId}`);
    
    return this.microserviceManager.get<Parc[]>('quai', `/api/quais/${quaiId}/parcs`).pipe(
      tap(parcs => console.log(`[PortService] ${parcs.length} parcs récupérés pour le quai ${quaiId}`)),
      catchError(error => {
        console.error(`[PortService] Erreur getParcsByQuaiId(${quaiId}):`, error);
        return of([]);
      })
    );
  }

  /**
   * Récupère un parc par son ID
   */
  getParcById(id: number): Observable<Parc> {
    return this.microserviceManager.get<Parc>('parc', `/api/parcs/${id}`).pipe(
      catchError(error => {
        console.error(`[PortService] Erreur getParcById(${id}):`, error);
        throw error;
      })
    );
  }

  /**
   * Crée un nouveau parc dans un quai
   */
  createParc(quaiId: number, request: CreateParcRequest): Observable<Parc> {
    return this.microserviceManager.post<Parc>('quai', `/api/quais/${quaiId}/parcs`, request).pipe(
      tap(() => {
        console.log(`[PortService] Parc créé dans le quai ${quaiId}`);
        this.invalidateCache();
      }),
      catchError(error => {
        console.error(`[PortService] Erreur createParc:`, error);
        throw error;
      })
    );
  }

  /**
   * Met à jour un parc
   */
  updateParc(id: number, request: UpdateParcRequest): Observable<Parc> {
    return this.microserviceManager.put<Parc>('parc', `/api/parcs/${id}`, request).pipe(
      tap(() => {
        console.log(`[PortService] Parc ${id} mis à jour`);
        this.invalidateCache();
      }),
      catchError(error => {
        console.error(`[PortService] Erreur updateParc(${id}):`, error);
        throw error;
      })
    );
  }

  /**
   * Supprime un parc
   */
  deleteParc(id: number): Observable<void> {
    return this.microserviceManager.delete<void>('parc', `/api/parcs/${id}`).pipe(
      tap(() => {
        console.log(`[PortService] Parc ${id} supprimé`);
        this.invalidateCache();
      }),
      catchError(error => {
        console.error(`[PortService] Erreur deleteParc(${id}):`, error);
        throw error;
      })
    );
  }

  // === STATISTIQUES SIMPLIFIÉES ===

  /**
   * Récupère les statistiques des ports (version corrigée)
   */
  getPortStats(): Observable<PortStatistics> {
    console.log('[PortService] Récupération des statistiques simplifiées...');
    
    return this.microserviceManager.get<any>('port', '/api/ports/stats').pipe(
      map(response => {
        console.log('[PortService] Statistiques reçues:', response);
        
        // Retourner toutes les propriétés requises par l'interface
        return {
          totalPorts: response.totalPorts || 0,
          activePorts: response.activePorts || response.totalPorts || 0, // Fallback
          totalQuais: response.totalQuais || 0,
          activeQuais: response.activeQuais || response.totalQuais || 0, // Fallback
          totalParcs: response.totalParcs || 0,
          activeParcs: response.activeParcs || response.totalParcs || 0, // Fallback
          portsByCountry: response.portsByCountry || {}, // Propriété requise
          averageQuaisPerPort: response.averageQuaisPerPort || 0,
          averageParcsPerQuai: response.averageParcsPerQuai || 0,
          timestamp: response.timestamp ? new Date(response.timestamp) : new Date()
        } as PortStatistics;
      }),
      catchError(error => {
        console.error('[PortService] Erreur getPortStats:', error);
        return of(this.getDefaultStats());
      })
    );
  }

  /**
   * Récupère la hiérarchie complète d'un port (version corrigée)
   */
  getPortHierarchy(portId: number): Observable<PortHierarchy> {
    console.log(`[PortService] Récupération de la hiérarchie du port ${portId}`);
    
    return combineLatest([
      this.getPortById(portId),
      this.getQuaisByPortId(portId),
      this.getParcsByPortId(portId)
    ]).pipe(
      switchMap(([port, quais, allParcs]) => {
        // Si pas de quais, retourner directement la hiérarchie
        if (quais.length === 0) {
          return of({
            port,
            quais: [],
            parcs: allParcs,
            quaisWithParcs: [],
            summary: {
              totalQuais: 0,
              totalParcs: allParcs.length,
              activeQuais: 0,
              activeParcs: allParcs.length // Tous actifs par défaut
            },
            timestamp: new Date()
          } as PortHierarchy);
        }

        // Pour chaque quai, récupérer ses parcs
        const quaisWithParcsRequests = quais.map(quai => 
          this.getParcsByQuaiId(quai.id).pipe(
            map(parcs => ({
              quai,
              parcs
            } as QuaiWithParcs))
          )
        );

        return forkJoin(quaisWithParcsRequests).pipe(
          map(quaisWithParcs => ({
            port,
            quais,
            parcs: allParcs,
            quaisWithParcs,
            summary: {
              totalQuais: quais.length,
              totalParcs: allParcs.length,
              activeQuais: quais.length, // Tous actifs par défaut
              activeParcs: allParcs.length // Tous actifs par défaut
            },
            timestamp: new Date()
          } as PortHierarchy))
        );
      }),
      catchError(error => {
        console.error(`[PortService] Erreur getPortHierarchy(${portId}):`, error);
        throw error;
      })
    );
  }

  // === GESTION DU CACHE ===

  /**
   * Invalide tout le cache
   */
  private invalidateCache(): void {
    console.log('[PortService] Invalidation du cache complet');
    this.quaisCache.clear();
    this.parcsCache.clear();
    this.loadPorts();
  }

  /**
   * Invalide le cache pour un port spécifique
   */
  private invalidatePortCache(portId: number): void {
    console.log(`[PortService] Invalidation du cache pour le port ${portId}`);
    this.quaisCache.delete(portId);
    this.parcsCache.delete(portId);
  }

  /**
   * Charge les ports et met à jour le cache
   */
  loadPorts(): void {
    this.getAllPorts().subscribe({
      next: (ports) => console.log(`[PortService] ${ports.length} ports chargés`),
      error: (error) => console.error('[PortService] Erreur lors du chargement des ports:', error)
    });
  }

  // === DONNÉES DE TEST SIMPLIFIÉES ===

  private getTestPorts(): Port[] {
    return [
      {
        id: 1,
        code: 'MACAS',
        designation: 'Port de Casablanca',
        quais: [],
        parcs: [],
        createdAt: new Date('2023-01-15'),
        updatedAt: new Date('2023-12-01'),
        createdBy: 'admin',
        updatedBy: 'admin'
      },
      {
        id: 2,
        code: 'MATAN',
        designation: 'Port de Tanger Med',
        quais: [],
        parcs: [],
        createdAt: new Date('2023-03-22'),
        updatedAt: new Date('2023-12-01'),
        createdBy: 'admin',
        updatedBy: 'admin'
      },
      {
        id: 3,
        code: 'MAAGA',
        designation: 'Port d\'Agadir',
        quais: [],
        parcs: [],
        createdAt: new Date('2023-06-08'),
        updatedAt: new Date('2023-12-01'),
        createdBy: 'admin',
        updatedBy: 'admin'
      }
    ];
  }

  private getDefaultStats(): PortStatistics {
    return {
      totalPorts: 0,
      activePorts: 0, // Propriété requise
      totalQuais: 0,
      activeQuais: 0, // Propriété requise
      totalParcs: 0,
      activeParcs: 0, // Propriété requise
      portsByCountry: {}, // Propriété requise
      averageQuaisPerPort: 0,
      averageParcsPerQuai: 0,
      timestamp: new Date()
    };
  }

  // === MÉTHODES UTILITAIRES SIMPLIFIÉES ===

  /**
   * Valide un code de port (format simple)
   */
  validatePortCode(code: string): boolean {
    // Format simple : 3-10 caractères alphanumériques
    const portCodePattern = /^[A-Z0-9]{3,10}$/;
    return portCodePattern.test(code);
  }

  /**
   * Valide un code de quai (format Q + chiffres)
   */
  validateQuaiCode(code: string): boolean {
    const quaiCodePattern = /^Q\d{2,3}$/;
    return quaiCodePattern.test(code);
  }

  /**
   * Valide un code de parc (format P + chiffres)
   */
  validateParcCode(code: string): boolean {
    const parcCodePattern = /^P\d{2,3}$/;
    return parcCodePattern.test(code);
  }

  /**
   * Génère un code de quai suggéré
   */
  generateQuaiCodeSuggestion(existingCodes: string[]): string {
    let nextNumber = 1;
    while (existingCodes.includes(`Q${nextNumber.toString().padStart(2, '0')}`)) {
      nextNumber++;
    }
    return `Q${nextNumber.toString().padStart(2, '0')}`;
  }

  /**
   * Génère un code de parc suggéré
   */
  generateParcCodeSuggestion(existingCodes: string[]): string {
    let nextNumber = 1;
    while (existingCodes.includes(`P${nextNumber.toString().padStart(2, '0')}`)) {
      nextNumber++;
    }
    return `P${nextNumber.toString().padStart(2, '0')}`;
  }

  /**
   * Recherche dans le cache local
   */
  searchPortsInCache(query: string): Observable<Port[]> {
    return this.ports$.pipe(
      map(ports => ports.filter(port => 
        port.designation.toLowerCase().includes(query.toLowerCase()) ||
        port.code.toLowerCase().includes(query.toLowerCase())
      ))
    );
  }

  /**
   * Filtre les ports par IDs
   */
  getPortsByIds(ids: number[]): Observable<Port[]> {
    return this.ports$.pipe(
      map(ports => ports.filter(port => ids.includes(port.id)))
    );
  }

  /**
   * Compte le nombre total d'éléments
   */
  getTotalCounts(): Observable<{ports: number, quais: number, parcs: number}> {
    return this.ports$.pipe(
      map(ports => ({
        ports: ports.length,
        quais: ports.reduce((total, port) => total + (port.quais?.length || 0), 0),
        parcs: ports.reduce((total, port) => total + (port.parcs?.length || 0), 0)
      }))
    );
  }

  // === MÉTHODES DE FORMATAGE ===

  /**
   * Formate la date pour l'affichage
   */
  formatDate(date: Date | string): string {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  }

  /**
   * Formate la date et l'heure pour l'affichage
   */
  formatDateTime(date: Date | string): string {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  /**
   * Obtient la couleur selon l'état (pour les futurs développements)
   */
  getStatusColor(hasItems: boolean): string {
    return hasItems ? '#10B981' : '#EF4444';
  }

  /**
   * Obtient l'icône selon l'état
   */
  getStatusIcon(hasItems: boolean): string {
    return hasItems ? '✅' : '❌';
  }
}