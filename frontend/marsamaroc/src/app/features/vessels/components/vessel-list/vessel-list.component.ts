// src/app/features/vessels/components/vessel-list/vessel-list.component.ts - VERSION OPTIMISÉE
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subject, takeUntil, forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

import { VesselService } from '../../services/vessel.service';
import { AuthService } from '../../../../auth/services/auth.service';
import { UserProfile } from '../../../../auth/models/user-profile.model';
import { VesselDto } from '../../models/vessel-dto.model';

interface UserInfo {
  firstName: string;
  lastName: string;
  username: string;
}

@Component({
  selector: 'app-vessel-list',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './vessel-list.component.html',
  styleUrls: ['./vessel-list.component.scss']
})
export class VesselListComponent implements OnInit, OnDestroy {
  vessels: VesselDto[] = [];
  filteredVessels: VesselDto[] = [];
  loading = false;
  error: string | null = null;
  searchTerm = '';
  sortField = 'name';
  sortDirection: 'asc' | 'desc' = 'asc';
  
  // Pagination
  currentPage = 1;
  itemsPerPage = 10;
  totalPages = 0;
  
  // Permissions
  canCreate = false;
  canEdit = false;
  canDelete = false;
  canView = false;

  // Authentification
  currentUser: UserProfile | null = null;
  isLoggedIn = false;
  
  // ✅ CACHE OPTIMISÉ avec interface typée
  private usersCache = new Map<string, UserInfo>();
  private loadingUsers = new Set<string>(); // Pour éviter les chargements multiples

  private destroy$ = new Subject<void>();

  constructor(
    private vesselService: VesselService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    console.log('🚢 NgOnInit - Démarrage du composant vessel-list');
    this.checkAuthStatus();
    // Attendre un peu pour s'assurer que l'auth est bien initialisée
    setTimeout(() => {
      this.loadVessels();
    }, 100);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ✅ MÉTHODE OPTIMISÉE pour charger les infos utilisateur
  private async loadUserInfo(userId: string): Promise<UserInfo | null> {
    // Vérifier le cache d'abord
    if (this.usersCache.has(userId)) {
      return this.usersCache.get(userId)!;
    }

    // Éviter les chargements multiples simultanés
    if (this.loadingUsers.has(userId)) {
      // Attendre un peu et réessayer
      await new Promise(resolve => setTimeout(resolve, 100));
      return this.usersCache.get(userId) || null;
    }

    this.loadingUsers.add(userId);

    try {
      const userInfo = await this.authService.getUserById(userId)
        .pipe(
          map(user => ({
            firstName: user.firstName || '',
            lastName: user.lastName || '',
            username: user.username || userId
          })),
          catchError(error => {
            console.warn(`⚠️ Erreur chargement utilisateur ${userId}:`, error);
            return of({
              firstName: '',
              lastName: '',
              username: userId
            });
          })
        )
        .toPromise();
      
      if (userInfo) {
        this.usersCache.set(userId, userInfo);
        return userInfo;
      }
    } catch (error) {
      console.warn(`❌ Exception chargement utilisateur ${userId}:`, error);
    } finally {
      this.loadingUsers.delete(userId);
    }
    
    // Fallback
    const fallbackInfo: UserInfo = {
      firstName: '',
      lastName: '',
      username: userId
    };
    this.usersCache.set(userId, fallbackInfo);
    return fallbackInfo;
  }

  // ✅ CHARGEMENT OPTIMISÉ avec forkJoin pour paralléliser
  private async loadUsersInfo(vessels: VesselDto[]): Promise<void> {
    const userIds = new Set<string>();
    
    // Collecter tous les IDs utilisateur uniques
    vessels.forEach(vessel => {
      if (vessel.createdBy && !this.usersCache.has(vessel.createdBy)) {
        userIds.add(vessel.createdBy);
      }
      if (vessel.updatedBy && !this.usersCache.has(vessel.updatedBy)) {
        userIds.add(vessel.updatedBy);
      }
    });

    if (userIds.size === 0) {
      console.log('✅ Tous les utilisateurs sont déjà en cache');
      return;
    }

    console.log(`🔄 Chargement de ${userIds.size} utilisateurs...`);

    // ✅ UTILISER forkJoin pour charger en parallèle
    const userRequests = Array.from(userIds).map(userId =>
      this.authService.getUserById(userId).pipe(
        map(user => ({
          id: userId,
          info: {
            firstName: user.firstName || '',
            lastName: user.lastName || '',
            username: user.username || userId
          }
        })),
        catchError(error => {
          console.warn(`⚠️ Erreur pour utilisateur ${userId}:`, error);
          return of({
            id: userId,
            info: {
              firstName: '',
              lastName: '',
              username: userId
            }
          });
        })
      )
    );

    try {
      const results = await forkJoin(userRequests).toPromise();
      
      results?.forEach(result => {
        this.usersCache.set(result.id, result.info);
      });
      
      console.log('✅ Informations utilisateur chargées:', this.usersCache.size, 'utilisateurs en cache');
    } catch (error) {
      console.error('❌ Erreur lors du chargement batch des utilisateurs:', error);
    }
  }

  // ✅ FORMATAGE avec gestion du loading
  getCreatorName(vessel: VesselDto): string {
    console.log('🚢 getCreatorName appelé pour:', vessel.createdBy);
    
    if (!vessel.createdBy) {
      console.log('🚢 Pas de createdBy');
      return 'Inconnu';
    }
    
    const userInfo = this.usersCache.get(vessel.createdBy);
    console.log('🚢 UserInfo dans cache:', userInfo);
    
    if (userInfo) {
      const formattedName = this.formatUserName(userInfo, vessel.createdBy);
      console.log('🚢 Nom formaté:', formattedName);
      return formattedName;
    }
    
    // Si pas en cache et qu'on peut voir la traçabilité, charger de façon asynchrone
    if (this.canViewTraceability && !this.loadingUsers.has(vessel.createdBy)) {
      console.log('🚢 Lancement chargement async pour:', vessel.createdBy);
      this.loadUserInfo(vessel.createdBy).then(() => {
        console.log('🚢 Chargement terminé pour:', vessel.createdBy);
        // Trigger change detection manually
        setTimeout(() => {
          // Force a re-render after loading
        }, 0);
      });
    }
    
    // Afficher "Chargement..." si en cours de chargement, sinon l'ID
    const isLoading = this.loadingUsers.has(vessel.createdBy);
    console.log('🚢 IsLoading:', isLoading);
    return isLoading ? 'Chargement...' : vessel.createdBy;
  }

  getUpdaterName(vessel: VesselDto): string {
    if (!vessel.updatedBy) return '-';
    
    const userInfo = this.usersCache.get(vessel.updatedBy);
    
    if (userInfo) {
      return this.formatUserName(userInfo, vessel.updatedBy);
    }
    
    // Si pas en cache et qu'on peut voir la traçabilité, charger de façon asynchrone
    if (this.canViewUpdateTraceability && !this.loadingUsers.has(vessel.updatedBy)) {
      this.loadUserInfo(vessel.updatedBy).then(() => {
        // Trigger change detection manually
        setTimeout(() => {
          // Force a re-render after loading
        }, 0);
      });
    }
    
    // Afficher "Chargement..." si en cours de chargement, sinon l'ID
    return this.loadingUsers.has(vessel.updatedBy) ? 'Chargement...' : vessel.updatedBy;
  }

  // ✅ MÉTHODE UTILITAIRE pour formater le nom
  private formatUserName(userInfo: UserInfo, fallbackId: string): string {
    const { firstName, lastName, username } = userInfo;
    
    // Priorité : Prénom + Nom
    if (firstName && lastName) {
      return `${firstName} ${lastName}`;
    }
    
    // Sinon : un des deux
    if (firstName || lastName) {
      return firstName || lastName;
    }
    
    // Sinon : username
    if (username && username !== fallbackId) {
      return username;
    }
    
    // Fallback : ID
    return fallbackId;
  }

  // ✅ NOUVELLE MÉTHODE pour vérifier si on affiche un ID utilisateur brut
  isDisplayingUserId(userId: string | undefined): boolean {
    if (!userId) return false;
    
    const userInfo = this.usersCache.get(userId);
    if (!userInfo) return true; // Si pas d'info, on affiche l'ID
    
    // Si on a seulement le username qui est identique à l'ID, on considère qu'on affiche l'ID
    const { firstName, lastName, username } = userInfo;
    const hasRealName = firstName || lastName;
    const hasUsernameOtherThanId = username && username !== userId;
    
    return !hasRealName && !hasUsernameOtherThanId;
  }

  // ✅ CHARGEMENT OPTIMISÉ des vessels
  loadVessels(): void {
    console.log('🚢 LoadVessels - Début du chargement');
    console.log('🚢 LoadVessels - canViewTraceability:', this.canViewTraceability);
    
    this.loading = true;
    this.error = null;

    this.vesselService.getAllVessels()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: async (vessels) => {
          console.log('🚢 LoadVessels - Vessels reçus:', vessels.length);
          this.vessels = vessels;
          this.applyFilters();
          this.loading = false;
          
          // Charger les informations utilisateur APRÈS que les vessels soient affichés
          if (this.canViewTraceability) {
            console.log('🔄 Démarrage du chargement des utilisateurs...');
            try {
              await this.loadUsersInfo(vessels);
              console.log('✅ Utilisateurs chargés, rafraîchissement de l\'affichage');
              // Forcer une nouvelle application des filtres pour rafraîchir l'affichage
              this.applyFilters();
            } catch (error) {
              console.error('❌ Erreur lors du chargement des utilisateurs:', error);
            }
          } else {
            console.log('⚠️ Pas de permission pour voir la traçabilité');
          }
        },
        error: (error) => {
          console.error('❌ Erreur chargement vessels:', error);
          this.error = error.message;
          this.loading = false;
        }
      });
  }

  // ✅ MÉTHODE pour vérifier si on peut voir la traçabilité
  get canViewTraceability(): boolean {
    const canView = this.authService.isAdministrator();
    console.log('🚢 canViewTraceability appelé:', canView);
    return canView;
  }

  get canViewUpdateTraceability(): boolean {
    const canView = this.authService.isAdministrator();
    console.log('🚢 canViewUpdateTraceability appelé:', canView);
    return canView;
  }

  // ✅ MÉTHODE pour obtenir le statut de chargement d'un utilisateur
  isUserLoading(userId: string | undefined): boolean {
    if (!userId) return false;
    return this.loadingUsers.has(userId);
  }

  // ✅ MÉTHODE pour forcer le rechargement d'un utilisateur
  async refreshUserInfo(userId: string): Promise<void> {
    this.usersCache.delete(userId);
    await this.loadUserInfo(userId);
  }

  // ✅ MÉTHODE pour vider le cache des utilisateurs
  clearUsersCache(): void {
    this.usersCache.clear();
    this.loadingUsers.clear();
  }

  // === MÉTHODES D'AUTHENTIFICATION (inchangées) ===
  private checkAuthStatus(): void {
    console.log('🚢 Vessels - checkAuthStatus');
    
    this.isLoggedIn = this.authService.isLoggedIn();
    console.log('🚢 Vessels - isLoggedIn:', this.isLoggedIn);
    
    if (this.isLoggedIn) {
      this.authService.currentUser$
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (user) => {
            console.log('🚢 Vessels - User profile loaded:', user);
            this.currentUser = user;
            this.checkPermissions();
          },
          error: (error) => {
            console.error('🚢 Vessels - Erreur lors du chargement du profil:', error);
            this.setDefaultPermissions();
          }
        });
    } else {
      console.log('🚢 Vessels - Utilisateur non connecté');
      this.setDefaultPermissions();
    }
  }

  private checkPermissions(): void {
    console.log('🚢 === VÉRIFICATION PERMISSIONS VESSELS ===');
    
    try {
      if (this.currentUser && this.isLoggedIn) {
        const isOperator = this.authService.isOperator();
        const isAdministrator = this.authService.isAdministrator();
        
        console.log('🚢 Is OPERATOR:', isOperator);
        console.log('🚢 Is ADMINISTRATOR:', isAdministrator);
        
        // PERMISSIONS selon vos spécifications
        this.canCreate = isOperator;
        this.canEdit = isOperator;
        this.canDelete = isOperator;
        this.canView = isAdministrator || isOperator;
        
        // Si les vessels sont déjà chargés et qu'on vient d'obtenir les permissions admin,
        // relancer le chargement des utilisateurs
        if (isAdministrator && this.vessels.length > 0 && this.usersCache.size === 0) {
          console.log('🔄 Rechargement des utilisateurs après obtention des permissions admin');
          this.loadUsersInfo(this.vessels);
        }
        
      } else {
        this.setDefaultPermissions();
      }
    } catch (error) {
      console.error('🚢 Erreur vérification permissions:', error);
      this.setDefaultPermissions();
    }
    
    console.log('🚢 Permissions finales:', {
      canCreate: this.canCreate,
      canEdit: this.canEdit,
      canDelete: this.canDelete,
      canView: this.canView,
      canViewTraceability: this.canViewTraceability
    });
  }

  private setDefaultPermissions(): void {
    this.canCreate = true;
    this.canEdit = true;
    this.canDelete = true;
    this.canView = true;
  }

  // === MÉTHODES DE FILTRAGE ET TRI ===
  applyFilters(): void {
    let filtered = [...this.vessels];

    if (this.searchTerm.trim()) {
      const term = this.searchTerm.toLowerCase();
      filtered = filtered.filter(vessel =>
        vessel.name.toLowerCase().includes(term) ||
        vessel.lloydNumber.toLowerCase().includes(term)
      );
    }

    filtered.sort((a, b) => {
      const aValue = this.getFieldValue(a, this.sortField);
      const bValue = this.getFieldValue(b, this.sortField);
      
      let comparison = 0;
      if (aValue > bValue) comparison = 1;
      if (aValue < bValue) comparison = -1;
      
      return this.sortDirection === 'desc' ? -comparison : comparison;
    });

    this.filteredVessels = filtered;
    this.updatePagination();
  }

  getFieldValue(vessel: VesselDto, field: string): any {
    switch (field) {
      case 'name': return vessel.name.toLowerCase();
      case 'lloydNumber': return vessel.lloydNumber.toLowerCase();
      case 'length': return vessel.length;
      case 'width': return vessel.width;
      case 'maxDraft': return vessel.maxDraft;
      case 'createdAt': return new Date(vessel.createdAt);
      case 'updatedAt': return vessel.updatedAt ? new Date(vessel.updatedAt) : new Date(0);
      default: return '';
    }
  }

  updatePagination(): void {
    this.totalPages = Math.ceil(this.filteredVessels.length / this.itemsPerPage);
    if (this.currentPage > this.totalPages) {
      this.currentPage = 1;
    }
  }

  get paginatedVessels(): VesselDto[] {
    const start = (this.currentPage - 1) * this.itemsPerPage;
    const end = start + this.itemsPerPage;
    return this.filteredVessels.slice(start, end);
  }

  onSearch(): void {
    this.currentPage = 1;
    this.applyFilters();
  }

  onSort(field: string): void {
    if (this.sortField === field) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortField = field;
      this.sortDirection = 'asc';
    }
    this.applyFilters();
  }

  onPageChange(page: number): void {
    this.currentPage = page;
  }

  getSortIcon(field: string): string {
    if (this.sortField !== field) return '↕️';
    return this.sortDirection === 'asc' ? '↑' : '↓';
  }

  // === NAVIGATION ===
  navigateToDetail(id: number): void {
    if (this.canView) {
      this.router.navigate(['/vessels', id]);
    }
  }

  navigateToEdit(id: number): void {
    if (this.canEdit) {
      this.router.navigate(['/vessels', id, 'edit']);
    }
  }

  navigateToCreate(): void {
    if (this.canCreate) {
      this.router.navigate(['/vessels/new']);
    }
  }

  confirmDelete(vessel: VesselDto): void {
    if (!this.canDelete) return;

    if (confirm(`Êtes-vous sûr de vouloir supprimer le navire "${vessel.name}" ?`)) {
      this.deleteVessel(vessel.id);
    }
  }

  deleteVessel(id: number): void {
    if (!this.canDelete) return;

    this.loading = true;
    
    this.vesselService.deleteVessel(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.loadVessels();
        },
        error: (error) => {
          this.error = error.message;
          this.loading = false;
        }
      });
  }

  // === MÉTHODES UTILITAIRES ===
  getSizeCategory(vessel: VesselDto): string {
    if (vessel.length < 100) return 'Petit';
    if (vessel.length < 200) return 'Moyen';
    if (vessel.length < 300) return 'Grand';
    return 'Très Grand';
  }

  getSizeCategoryClass(vessel: VesselDto): string {
    if (vessel.length < 100) return 'size-small';
    if (vessel.length < 200) return 'size-medium';
    if (vessel.length < 300) return 'size-large';
    return 'size-extra-large';
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('fr-FR');
  }

  get pageNumbers(): number[] {
    const pages: number[] = [];
    for (let i = 1; i <= this.totalPages; i++) {
      pages.push(i);
    }
    return pages;
  }

  get userDisplayName(): string {
    if (!this.currentUser) return 'Utilisateur';
    return `${this.currentUser.firstName || ''} ${this.currentUser.lastName || ''}`.trim() 
           || this.currentUser.username || 'Utilisateur';
  }

  get userRole(): string {
    if (this.authService.isAdministrator()) return 'Administrateur';
    if (this.authService.isOperator()) return 'Opérateur';
    return 'Utilisateur';
  }

  // ✅ MÉTHODE DE TEST - à supprimer en production
  testLoadUsers(): void {
    console.log('🧪 TEST - Force loading users');
    if (this.vessels.length > 0) {
      this.loadUsersInfo(this.vessels).then(() => {
        console.log('🧪 TEST - Users loaded, applying filters');
        this.applyFilters();
      });
    }
  }

  trackByVesselId(index: number, vessel: VesselDto): number {
    return vessel.id;
  }
}