// src/app/features/cargo-types/components/cargo-type-list/cargo-type-list.component.ts

import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subject, takeUntil, debounceTime, distinctUntilChanged, forkJoin, of } from 'rxjs';
import { map, catchError, switchMap } from 'rxjs/operators';

import { CargoTypeService } from '../../services/cargo-type.service';
import { AuthService } from '../../../../auth/services/auth.service';
import { UserProfile } from '../../../../auth/models/user-profile.model';
import { 
  CargoType, 
  CargoTypeCode, 
  getCargoTypeLabel, 
  getCargoTypeIcon, 
  getCargoTypeColor 
} from '../../models/cargo-type.model';

@Component({
  selector: 'app-cargo-type-list',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './cargo-type-list.component.html',
  styleUrls: ['./cargo-type-list.component.scss']
})
export class CargoTypeListComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  
  // Profil de l'utilisateur connecté
  currentUser: UserProfile | null = null;
  isLoggedIn = false;
  
  // Données
  cargoTypes: CargoType[] = [];
  filteredCargoTypes: CargoType[] = [];
  
  // Cache des utilisateurs pour la traçabilité
  private usersCache = new Map<string, UserProfile>();
  
  // États
  loading = false;
  error: string | null = null;
  
  // Recherche et filtres
  searchTerm = '';
  selectedCodeFilter: CargoTypeCode | 'ALL' = 'ALL';
  
  // Pagination
  currentPage = 1;
  itemsPerPage = 10;
  totalItems = 0;
  
  // Tri
  sortField: keyof CargoType = 'designation';
  sortDirection: 'asc' | 'desc' = 'asc';
  
  // Permissions utilisateur
  canCreate = false;
  canEdit = false;
  canDelete = false;
  
  // Options de filtrage
  readonly cargoTypeCodes = Object.values(CargoTypeCode);
  
  // Exposer Math pour le template
  readonly Math = Math;

  constructor(
    private router: Router,
    private cargoTypeService: CargoTypeService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.checkAuthStatus();
    this.loadCargoTypes();
    this.setupSearch();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // === AUTHENTIFICATION ===

  /**
   * Vérification du statut d'authentification
   */
  private checkAuthStatus(): void {
    console.log('🔍 === DEBUT VERIFICATION AUTH STATUS ===');
    
    this.isLoggedIn = this.authService.isLoggedIn();
    console.log('Is logged in:', this.isLoggedIn);
    
    if (this.isLoggedIn) {
      // Essayer d'abord getCurrentUser() de manière synchrone
      try {
        const syncUser = this.authService.getCurrentUser();
        console.log('Sync user from getCurrentUser():', syncUser);
        
        if (syncUser) {
          this.currentUser = syncUser;
          this.checkUserPermissions();
        }
      } catch (error) {
        console.log('Erreur lors de getCurrentUser() synchrone:', error);
      }
      
      // Puis essayer getCurrentUserProfile() de manière asynchrone
      this.authService.getCurrentUserProfile().subscribe({
        next: (user) => {
          console.log('Async user from getCurrentUserProfile():', user);
          this.currentUser = user;
          this.checkUserPermissions();
        },
        error: (error) => {
          console.error('❌ Erreur lors du chargement du profil async:', error);
          // En cas d'erreur, utiliser les méthodes de fallback du service auth
          this.setFallbackPermissions();
        }
      });
    } else {
      console.log('ℹ️ Utilisateur non connecté');
      this.setDefaultPermissions();
    }
    
    console.log('=== FIN VERIFICATION AUTH STATUS ===');
  }

  // === CHARGEMENT DES DONNÉES ===

  private loadCargoTypes(): void {
    this.loading = true;
    this.error = null;
    
    this.cargoTypeService.getAllCargoTypes()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (cargoTypes) => {
          this.cargoTypes = cargoTypes;
          this.applyFilters();
          
          // Charger les informations des utilisateurs pour la traçabilité (seulement pour les admins)
          if (this.canEdit || this.canDelete) {
            this.loadUserInformation(cargoTypes);
          }
          
          this.loading = false;
        },
        error: (error) => {
          this.error = 'Erreur lors du chargement des types de cargaison';
          this.loading = false;
          console.error('Erreur:', error);
        }
      });
  }

  /**
   * Charger les informations des utilisateurs pour la traçabilité
   */
  private loadUserInformation(cargoTypes: CargoType[]): void {
    // Extraire tous les IDs d'utilisateurs uniques
    const userIds = new Set<string>();
    cargoTypes.forEach(cargoType => {
      if (cargoType.createdBy) {
        userIds.add(cargoType.createdBy);
      }
      if (cargoType.updatedBy) {
        userIds.add(cargoType.updatedBy);
      }
    });

    console.log('🔍 IDs utilisateurs à charger:', Array.from(userIds));
    console.log('🔍 Format des IDs:', Array.from(userIds).map(id => ({ id, length: id.length, type: typeof id })));

    // Vérifier si le CargoType a déjà les noms (Solution 1)
    const hasDirectNames = cargoTypes.some(ct => (ct as any).createdByName);
    if (hasDirectNames) {
      console.log('✅ Les noms sont déjà présents dans les données CargoType');
      // Pas besoin de charger les utilisateurs, les noms sont déjà là
      return;
    }

    // Pour chaque ID utilisateur, essayer de le charger ou créer un fallback
    Array.from(userIds).forEach(userId => {
      // Vérifier si on a déjà cet utilisateur en cache
      if (this.usersCache.has(userId)) {
        console.log(`✅ Utilisateur ${userId} déjà en cache`);
        return;
      }

      console.log(`🔍 Tentative de chargement de l'utilisateur: "${userId}"`);
      console.log(`🔍 Type de getUserById:`, typeof this.authService.getUserById);

      // Essayer de charger l'utilisateur depuis l'API
      if (this.authService.getUserById && typeof this.authService.getUserById === 'function') {
        console.log(`📡 Appel API getUserById pour: ${userId}`);
        
        this.authService.getUserById(userId).pipe(
          takeUntil(this.destroy$)
        ).subscribe({
          next: (user) => {
            console.log(`✅ Utilisateur ${userId} chargé depuis l'API:`, user);
            this.usersCache.set(userId, user);
            // Aussi mettre en cache par username
            if (user.username && user.username !== userId) {
              this.usersCache.set(user.username, user);
            }
          },
          error: (error) => {
            console.warn(`❌ Erreur lors du chargement de l'utilisateur ${userId}:`, error);
            console.warn(`❌ Status:`, error.status);
            console.warn(`❌ Message:`, error.message);
            console.warn(`❌ URL:`, error.url);
            this.createFallbackUser(userId);
          }
        });
      } else {
        console.warn('⚠️ Méthode getUserById non disponible dans AuthService');
        this.createFallbackUser(userId);
      }
    });
  }

  /**
   * Créer un utilisateur fallback basé sur l'analyse de l'userId
   */
  private createFallbackUser(userId: string): void {
    const fallbackUser: UserProfile = {
      id: userId,
      username: userId,
      firstName: this.parseFirstName(userId),
      lastName: this.parseLastName(userId),
      email: `${userId}@unknown.com`,
      enabled: true,
      emailVerified: false,
      roles: []
    };
    
    console.log(`🔧 Utilisateur fallback créé pour ${userId}:`, fallbackUser);
    this.usersCache.set(userId, fallbackUser);
    
    // Aussi mettre en cache par username si différent
    if (fallbackUser.username && fallbackUser.username !== userId) {
      this.usersCache.set(fallbackUser.username, fallbackUser);
    }
  }

  /**
   * Extraire le prénom d'un username (tentative intelligente)
   */
  private parseFirstName(userId: string): string {
    // Si c'est un format "prenom.nom" ou "prenom_nom"
    if (userId.includes('.') || userId.includes('_')) {
      const separator = userId.includes('.') ? '.' : '_';
      const parts = userId.split(separator);
      return this.capitalizeFirst(parts[0]);
    }
    
    // Sinon retourner une valeur par défaut
    return 'Utilisateur';
  }

  /**
   * Extraire le nom d'un username (tentative intelligente)
   */
  private parseLastName(userId: string): string {
    // Si c'est un format "prenom.nom" ou "prenom_nom"
    if (userId.includes('.') || userId.includes('_')) {
      const separator = userId.includes('.') ? '.' : '_';
      const parts = userId.split(separator);
      if (parts.length > 1) {
        return this.capitalizeFirst(parts[1]);
      }
    }
    
    // Sinon retourner une valeur par défaut
    return 'Inconnu';
  }

  /**
   * Capitaliser la première lettre
   */
  private capitalizeFirst(str: string): string {
    if (!str) return str;
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  }

  private setupSearch(): void {
    // Implémentation de la recherche avec debounce si nécessaire
    // Pour l'instant, la recherche est directe via applyFilters()
  }

  // === FILTRAGE ET RECHERCHE ===

  onSearchChange(): void {
    this.currentPage = 1;
    this.applyFilters();
  }

  onCodeFilterChange(): void {
    this.currentPage = 1;
    this.applyFilters();
  }

  private applyFilters(): void {
    let filtered = [...this.cargoTypes];
    
    // Filtre par terme de recherche
    if (this.searchTerm.trim()) {
      const term = this.searchTerm.toLowerCase();
      filtered = filtered.filter(cargoType =>
        cargoType.designation.toLowerCase().includes(term) ||
        cargoType.code.toLowerCase().includes(term) ||
        (cargoType.description && cargoType.description.toLowerCase().includes(term))
      );
    }
    
    // Filtre par code
    if (this.selectedCodeFilter !== 'ALL') {
      filtered = filtered.filter(cargoType => cargoType.code === this.selectedCodeFilter);
    }
    
    // Application du tri
    filtered.sort((a, b) => {
      const aValue = a[this.sortField];
      const bValue = b[this.sortField];
      
      if (aValue === null || aValue === undefined) return 1;
      if (bValue === null || bValue === undefined) return -1;
      
      const comparison = aValue.toString().localeCompare(bValue.toString());
      return this.sortDirection === 'asc' ? comparison : -comparison;
    });
    
    this.filteredCargoTypes = filtered;
    this.totalItems = filtered.length;
  }

  // === TRI ===

  sortBy(field: keyof CargoType): void {
    if (this.sortField === field) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortField = field;
      this.sortDirection = 'asc';
    }
    this.applyFilters();
  }

  getSortIcon(field: keyof CargoType): string {
    if (this.sortField !== field) return '↕️';
    return this.sortDirection === 'asc' ? '↑' : '↓';
  }

  // === PAGINATION ===

  get paginatedCargoTypes(): CargoType[] {
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    const endIndex = startIndex + this.itemsPerPage;
    return this.filteredCargoTypes.slice(startIndex, endIndex);
  }

  get totalPages(): number {
    return Math.ceil(this.totalItems / this.itemsPerPage);
  }

  onPageChange(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
    }
  }

  // === ACTIONS ===

  refreshList(): void {
    this.loadCargoTypes();
  }

  onDeleteCargoType(cargoType: CargoType): void {
    if (!this.canDelete) {
      alert('Vous n\'avez pas les permissions pour supprimer ce type de cargaison');
      return;
    }

    if (confirm(`Êtes-vous sûr de vouloir supprimer le type "${cargoType.designation}" ?`)) {
      this.cargoTypeService.deleteCargoType(cargoType.id)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.loadCargoTypes();
          },
          error: (error) => {
            this.error = 'Erreur lors de la suppression';
            console.error('Erreur:', error);
          }
        });
    }
  }

  // === UTILITAIRES ===

  getCargoTypeLabel(code: CargoTypeCode): string {
    return getCargoTypeLabel(code);
  }

  getCargoTypeIcon(code: CargoTypeCode): string {
    return getCargoTypeIcon(code);
  }

  getCargoTypeColor(code: CargoTypeCode): string {
    return getCargoTypeColor(code);
  }

  formatDate(date: string): string {
    return new Date(date).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  /**
   * Récupérer le nom d'affichage du créateur
   */
  getCreatorDisplayName(userId: string): string {
    console.log(`🔍 getCreatorDisplayName appelé pour: "${userId}"`);
    
    if (!userId) {
      console.log('❌ userId est vide');
      return 'Utilisateur Inconnu';
    }

    // MÉTHODE 1: Vérifier si le nom est directement dans les données CargoType
    const cargoType = this.paginatedCargoTypes.find(ct => ct.createdBy === userId);
    if (cargoType && cargoType.createdByName) {
      console.log(`✅ Nom trouvé directement dans CargoType: "${cargoType.createdByName}"`);
      return cargoType.createdByName;
    }

    // MÉTHODE 2: Rechercher dans tous les cargoTypes au cas où ce serait pour un updatedBy
    for (const ct of this.filteredCargoTypes) {
      if (ct.createdBy === userId && ct.createdByName) {
        console.log(`✅ Nom trouvé dans createdByName: "${ct.createdByName}"`);
        return ct.createdByName;
      }
      if (ct.updatedBy === userId && ct.updatedByName) {
        console.log(`✅ Nom trouvé dans updatedByName: "${ct.updatedByName}"`);
        return ct.updatedByName;
      }
    }

    // MÉTHODE 3: Fallback vers le cache utilisateur (pour compatibilité)
    const user = this.usersCache.get(userId);
    if (user) {
      const displayName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
      if (displayName && displayName !== 'Utilisateur Inconnu') {
        console.log(`✅ Nom trouvé dans cache: "${displayName}"`);
        return displayName;
      }
      if (user.username && user.username !== userId) {
        return user.username;
      }
    }
    
    // MÉTHODE 4: Si c'est un UUID, afficher une version tronquée
    const isUUID = /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i.test(userId);
    if (isUUID) {
      console.log(`🆔 UUID détecté: "${userId}"`);
      return `Utilisateur ${userId.substring(0, 8)}...`;
    }
    
    // MÉTHODE 5: Parser intelligemment l'userId
    const parsedName = this.parseUserIdToDisplayName(userId);
    console.log(`📝 Nom parsé: "${parsedName}"`);
    return parsedName;
  }

  /**
   * Parser intelligemment un userId pour créer un nom d'affichage
   */
  private parseUserIdToDisplayName(userId: string): string {
    if (!userId) return 'Utilisateur Inconnu';
    
    // Si c'est un format email
    if (userId.includes('@')) {
      const localPart = userId.split('@')[0];
      return this.parseUserIdToDisplayName(localPart);
    }
    
    // Si c'est un format "prenom.nom" ou "prenom_nom" ou "prenom-nom"
    const separators = ['.', '_', '-'];
    for (const sep of separators) {
      if (userId.includes(sep)) {
        const parts = userId.split(sep);
        if (parts.length >= 2) {
          const firstName = this.capitalizeFirst(parts[0]);
          const lastName = this.capitalizeFirst(parts[1]);
          return `${firstName} ${lastName}`;
        }
      }
    }
    
    // Si c'est un format camelCase ou PascalCase
    const camelCaseMatch = userId.match(/^([a-z]+)([A-Z][a-z]+)$/);
    if (camelCaseMatch) {
      const firstName = this.capitalizeFirst(camelCaseMatch[1]);
      const lastName = camelCaseMatch[2];
      return `${firstName} ${lastName}`;
    }
    
    // Sinon, simplement capitaliser
    return this.capitalizeFirst(userId);
  }

  // === PERMISSIONS ===

  private checkUserPermissions(): void {
    console.log('🔍 === VÉRIFICATION PERMISSIONS CARGO-TYPES ===');
    console.log('Current user object:', this.currentUser);
    console.log('Is logged in:', this.isLoggedIn);
    
    try {
      if (this.currentUser) {
        console.log('User properties:', Object.keys(this.currentUser));
        
        let isOperator = false;
        let isAdministrator = false;
        let roleFound = false;
        
        // Méthode 1: Vérifier la propriété 'role' (string unique)
        if ((this.currentUser as any).role) {
          const userRole = (this.currentUser as any).role;
          console.log('Single role found:', userRole);
          isOperator = userRole === 'OPERATOR';
          isAdministrator = userRole === 'ADMINISTRATOR';
          roleFound = true;
        }
        
        // Méthode 2: Vérifier la propriété 'roles' (array)
        if (this.currentUser.roles && Array.isArray(this.currentUser.roles) && this.currentUser.roles.length > 0) {
          console.log('Roles array found:', this.currentUser.roles);
          isOperator = this.currentUser.roles.includes('OPERATOR');
          isAdministrator = this.currentUser.roles.includes('ADMINISTRATOR');
          roleFound = true;
        }
        
        console.log('Role detection results:', {
          roleFound,
          isOperator,
          isAdministrator
        });
        
        if (roleFound) {
          // SELON LA LOGIQUE CARGO-TYPES :
          // ADMINISTRATOR : peut tout faire (CRUD)
          // OPERATOR : peut seulement consulter (Read)
          this.canCreate = isOperator;
          this.canEdit = isOperator; 
          this.canDelete = isOperator;
        } else {
          console.log('⚠️ Aucun rôle trouvé - essai des méthodes de fallback');
          this.setFallbackPermissions();
        }
        
      } else {
        console.log('⚠️ Pas d\'utilisateur - permissions par défaut');
        this.setDefaultPermissions();
      }
    } catch (error) {
      console.error('🔧 Erreur vérification permissions:', error);
      this.setFallbackPermissions();
    }
    
    console.log('📋 Permissions finales:', {
      canCreate: this.canCreate,
      canEdit: this.canEdit,
      canDelete: this.canDelete
    });
    console.log('=======================================');
  }

  /**
   * Permissions par défaut en cas d'erreur ou utilisateur non connecté
   */
  private setDefaultPermissions(): void {
    // Aucune permission pour les utilisateurs non connectés
    this.canCreate = false;
    this.canEdit = false;
    this.canDelete = false;
    console.log('🔒 Permissions par défaut appliquées (aucune permission)');
  }

  /**
   * Permissions de fallback utilisant les méthodes du service d'authentification
   */
  private setFallbackPermissions(): void {
    console.log('🔧 Utilisation des méthodes de fallback du service auth');
    
    try {
      // Utiliser les méthodes du service d'authentification comme fallback
      const isAdmin = this.authService.isAdministrator();
      const isOp = this.authService.isOperator();
      
      console.log('Fallback permissions from AuthService:', {
        isAdministrator: isAdmin,
        isOperator: isOp
      });
      
      this.canCreate = isOp;
      this.canEdit = isOp;
      this.canDelete = isOp;
      
      console.log('✅ Permissions de fallback appliquées');
      
    } catch (fallbackError) {
      console.error('❌ Erreur lors des permissions de fallback:', fallbackError);
      // En dernier recours, permissions temporaires pour développement
      this.canCreate = true;
      this.canEdit = true;
      this.canDelete = true;
      console.log('🚨 Permissions temporaires de développement appliquées');
    }
  }

  // === GESTION DES CLICS SUR LES CARTES ===

  onCardClick(event: Event, cargoType: CargoType): void {
    // Vérifier si le clic provient des actions de la carte
    const target = event.target as HTMLElement;
    if (target.closest('.card-actions')) {
      return; // Ne pas naviguer si c'est un clic sur les actions
    }
    
    // Naviguer vers les détails
    this.router.navigate(['/cargo-types/view', cargoType.id]);
  }

  exportToCSV(): void {
    const headers = ['Code', 'Désignation', 'Description'];
    
    // Ajouter les colonnes de traçabilité seulement pour les admins
    if (this.canEdit || this.canDelete) {
      headers.push('Créé par', 'Créé le');
    }

    const data = this.filteredCargoTypes.map(ct => {
      const row = [
        ct.code,
        ct.designation,
        ct.description || ''
      ];
      
      // Ajouter les données de traçabilité seulement pour les admins
      if (this.canEdit || this.canDelete) {
        row.push(
          this.getCreatorDisplayName(ct.createdBy),
          this.formatDate(ct.createdAt)
        );
      }
      
      return row;
    });

    const csvContent = [headers, ...data]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `cargo-types-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  }
}