// src/app/features/terminals/components/terminal-list/terminal-list.component.ts
import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { TerminalService } from '../../services/terminal.service';
import { AuthService } from '../../../../auth/services/auth.service';
import { UserProfile } from '../../../../auth/models/user-profile.model';
import { 
  TerminalDto, 
  TerminalStatus,
  TerminalSearchCriteria,
  CargoTypeDto,
  PortOption // 🔥 AJOUT: Import PortOption
} from '../../models/terminal.model';

@Component({
  selector: 'app-terminal-list',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './terminal-list.component.html',
  styleUrls: ['./terminal-list.component.scss']
})
export class TerminalListComponent implements OnInit, OnDestroy {
  terminals: TerminalDto[] = [];
  filteredTerminals: TerminalDto[] = [];
  loading = false;
  error: string | null = null;

  // User data
  currentUser: UserProfile | null = null;
  isLoggedIn = false;

  // Permissions - Propriétés publiques pour le template
  canCreate = false;
  canEdit = false;
  canDelete = false;

  // Filtres
  searchTerm = '';
  selectedPort: number | null = null;
  selectedCargoType: string | null = null; // 🔥 Maintenant string
  selectedStatus: TerminalStatus | null = null;

  // Pagination
  currentPage = 1;
  itemsPerPage = 10;
  totalPages = 1;

  // Tri
  sortField: keyof TerminalDto = 'designation';
  sortDirection: 'asc' | 'desc' = 'asc';

  // 🔥 Types de cargo dynamiques
  cargoTypes: CargoTypeDto[] = [];
  terminalStatuses = Object.values(TerminalStatus);
  loadingCargoTypes = false;

  private subscriptions = new Subscription();

  constructor(
    public terminalService: TerminalService, // 🔥 PUBLIC pour le template
    public authService: AuthService, // Public pour le template
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadTerminals();
    this.loadCargoTypes(); // 🔥 Charger les types de cargo
    this.setupSubscriptions();
    this.checkUserPermissions();
    this.debugPermissions();
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  // === CHARGEMENT DES DONNÉES ===

  // 🔥 NOUVELLE MÉTHODE pour charger les types de cargo
  private loadCargoTypes(): void {
    this.loadingCargoTypes = true;

    const cargoTypesSubscription = this.terminalService.getAvailableCargoTypes().subscribe({
      next: (cargoTypes) => {
        this.cargoTypes = cargoTypes;
        console.log('✅ Types de cargo chargés:', this.cargoTypes.length);
        this.loadingCargoTypes = false;
      },
      error: (error) => {
        console.error('❌ Erreur lors du chargement des types de cargo:', error);
        this.loadingCargoTypes = false;
        
        // Fallback: types par défaut
        this.cargoTypes = [
          { code: 'CONTENEUR', designation: 'Conteneurs', icon: '📦' },
          { code: 'VRAC_SOLIDE', designation: 'Vrac Solide', icon: '🏗️' },
          { code: 'VRAC_LIQUIDE', designation: 'Vrac Liquide', icon: '🛢️' },
          { code: 'COLIS', designation: 'Colis', icon: '📋' },
          { code: 'AUTOMOBILE', designation: 'Automobile', icon: '🚗' },
          { code: 'PASSAGERS', designation: 'Passagers', icon: '👥' }
        ];
      }
    });

    this.subscriptions.add(cargoTypesSubscription);
  }

  // === PERMISSIONS (VERSION RÉACTIVE) ===

  private checkUserPermissions(): void {
  console.log('🔍 === VÉRIFICATION PERMISSIONS TERMINALS ===');
  
  const userSubscription = this.authService.currentUser$.subscribe(user => {
    console.log('🔄 Changement utilisateur détecté:', user);
    this.currentUser = user;
    this.isLoggedIn = !!user;
    this.updatePermissions(user);
    this.cdr.detectChanges();
  });
  
  this.subscriptions.add(userSubscription);
}

 private updatePermissions(user: UserProfile | null): void {
  console.log('🔧 Mise à jour des permissions pour:', user?.username || 'utilisateur inconnu');
  
  // Initialiser à false par défaut (sécurité)
  this.canCreate = false;
  this.canEdit = false;
  this.canDelete = false;
  
  if (user) {
    try {
      let userRole: string | null = null;
      let hasAdminRole = false;
      let hasOperatorRole = false;
      
      // Méthode 1: Vérifier la propriété 'role' (string unique)
      if ((user as any).role && typeof (user as any).role === 'string') {
        userRole = (user as any).role;
        console.log('Single role found:', userRole);
        hasAdminRole = userRole === 'ADMINISTRATOR';
        hasOperatorRole = userRole === 'OPERATOR';
      }
      
      // Méthode 2: Vérifier la propriété 'roles' (array)
      if (user.roles && Array.isArray(user.roles) && user.roles.length > 0) {
        console.log('Roles array found:', user.roles);
        hasAdminRole = user.roles.includes('ADMINISTRATOR');
        hasOperatorRole = user.roles.includes('OPERATOR');
        userRole = user.roles[0]; // Pour le log
      }
      
      // Méthode 3: Utiliser les méthodes du service d'authentification
      if (this.authService.isAdministrator()) {
        hasAdminRole = true;
        console.log('Service confirms: user is ADMINISTRATOR');
      }
      
      if (this.authService.isOperator()) {
        hasOperatorRole = true;
        console.log('Service confirms: user is OPERATOR');
      }
      
      console.log('Final role analysis:', {
        userRole,
        hasAdminRole,
        hasOperatorRole,
        serviceIsAdmin: this.authService.isAdministrator(),
        serviceIsOperator: this.authService.isOperator()
      });
      
      // Appliquer les permissions selon le rôle
      if (hasAdminRole) {
        console.log('✅ User is ADMINISTRATOR - full permissions');
        this.canCreate = false;
        this.canEdit = false;
        this.canDelete = false;
      } else if (hasOperatorRole) {
        console.log('✅ User is OPERATOR - limited permissions');
        this.canCreate = true;  // OPERATOR peut créer
        this.canEdit = true;    // OPERATOR peut éditer
        this.canDelete = true; // OPERATOR ne peut pas supprimer
      } else {
        console.log('❌ User has unknown role or no role - default permissions');
        // Par défaut, donner quelques permissions pour éviter le blocage complet
        this.canCreate = false;
        this.canEdit = false;
        this.canDelete = false;
      }
      
    } catch (error) {
      console.error('🔧 Erreur lors de l\'analyse des rôles:', error);
      this.setDefaultPermissions();
    }
  } else {
    console.log('⚠️ Pas d\'utilisateur - permissions par défaut');
    this.setDefaultPermissions();
  }
  
  console.log('📋 Permissions finales Terminals:', {
    canCreate: this.canCreate,
    canEdit: this.canEdit,
    canDelete: this.canDelete,
    user: user?.username || 'anonymous'
  });
}

 private setDefaultPermissions(): void {
  // En cas d'erreur ou d'absence d'utilisateur, aucune permission
  this.canCreate = false;
  this.canEdit = false;
  this.canDelete = false;
}

  /**
   * Méthodes publiques pour les permissions (utilisées dans le template)
   */
  canCreateTerminal(): boolean {
  const result = this.canCreate;
  console.log('🔍 canCreateTerminal() appelée, résultat:', result);
  return result;
}

canEditTerminal(): boolean {
  const result = this.canEdit;
  console.log('🔍 canEditTerminal() appelée, résultat:', result);
  return result;
}

canDeleteTerminal(): boolean {
  const result = this.canDelete;
  console.log('🔍 canDeleteTerminal() appelée, résultat:', result);
  return result;
}

canViewTerminal(): boolean {
  // Tout le monde peut voir les détails (lecture seule)
  return true;
}
hasAnyActionPermission(): boolean {
  return this.canCreate || this.canEdit || this.canDelete || this.canViewTerminal();
}
isReadOnlyMode(): boolean {
  return !this.canCreate && !this.canEdit && !this.canDelete;
}

  isOperatorOnly(): boolean {
    return !this.canCreate && this.canViewTerminal();
  }

  // 🔥 DEBUG: Méthode de diagnostic des permissions
  private debugPermissions(): void {
    setTimeout(() => {
      console.log('🔍 === DEBUG PERMISSIONS TERMINAUX ===');
      
      const isLoggedIn = this.authService.isLoggedIn();
      console.log('✅ Utilisateur connecté:', isLoggedIn);
      
      const currentUser = this.authService.getCurrentUser();
      console.log('👤 Utilisateur actuel:', currentUser);
      console.log('👤 User role (single):', (currentUser as any)?.role);
      console.log('👤 User roles (array):', currentUser?.roles);
      
      const userRoles = this.authService.getCurrentUserRoles();
      console.log('🎭 Rôles utilisateur (service):', userRoles);
      
      const hasAdmin = this.authService.hasRole('ADMINISTRATOR');
      const hasOperator = this.authService.hasRole('OPERATOR');
      console.log('🔑 hasRole(ADMINISTRATOR):', hasAdmin);
      console.log('🔑 hasRole(OPERATOR):', hasOperator);
      
      const isAdmin = this.authService.isAdministrator();
      const isOp = this.authService.isOperator();
      console.log('🔑 isAdministrator():', isAdmin);
      console.log('🔑 isOperator():', isOp);
      
      console.log('➕ canCreateTerminal():', this.canCreateTerminal());
      console.log('✏️ canEditTerminal():', this.canEditTerminal());
      console.log('🗑️ canDeleteTerminal():', this.canDeleteTerminal());
      
      console.log('🔍 === FIN DEBUG PERMISSIONS ===');
    }, 100);
  }

  forceShowCreateButton(): boolean {
    return true;
  }

  // === SETUP ET SUBSCRIPTIONS ===

  private setupSubscriptions(): void {
    const terminalsSubscription = this.terminalService.terminals$.subscribe(
      terminals => {
        this.terminals = terminals;
        this.applyFilters();
      }
    );
    this.subscriptions.add(terminalsSubscription);
  }

  loadTerminals(): void {
    this.loading = true;
    this.error = null;

    this.terminalService.getAllTerminals().subscribe({
      next: (terminals) => {
        this.terminals = terminals;
        
        // 🔥 DEBUG: Log pour diagnostiquer le problème
        console.log('🔍 === DEBUG TERMINALS CHARGÉS ===');
        terminals.forEach((terminal, index) => {
          console.log(`Terminal ${index + 1}:`, {
            id: terminal.id,
            code: terminal.code,
            designation: terminal.designation,
            portId: terminal.portId,
            portCode: terminal.portCode,
            portDesignation: terminal.portDesignation,
            port: terminal.port,
            cargoTypeCode: terminal.cargoTypeCode,
            cargoTypeDesignation: terminal.cargoTypeDesignation,
            cargoType: terminal.cargoType
          });
        });
        console.log('🔍 === FIN DEBUG TERMINALS ===');
        
        this.applyFilters();
        this.loading = false;
      },
      error: (error) => {
        console.error('Erreur lors du chargement des terminaux:', error);
        this.error = 'Impossible de charger les terminaux';
        this.loading = false;
      }
    });
  }

  // === FILTRAGE ET RECHERCHE ===

  applyFilters(): void {
    let filtered = [...this.terminals];

    if (this.searchTerm.trim()) {
      const term = this.searchTerm.toLowerCase().trim();
      filtered = filtered.filter(terminal =>
        terminal.designation.toLowerCase().includes(term) ||
        terminal.code.toLowerCase().includes(term) ||
        terminal.description?.toLowerCase().includes(term) ||
        terminal.portDesignation?.toLowerCase().includes(term)
      );
    }

    if (this.selectedPort) {
      filtered = filtered.filter(terminal => terminal.portId === this.selectedPort);
    }

    // 🔥 FILTRAGE PAR TYPE DE CARGO (maintenant string)
    if (this.selectedCargoType) {
      filtered = filtered.filter(terminal => terminal.cargoTypeCode === this.selectedCargoType);
    }

    if (this.selectedStatus) {
      filtered = filtered.filter(terminal => terminal.statut === this.selectedStatus);
    }

    this.sortTerminals(filtered);
    this.filteredTerminals = filtered;
    this.updatePagination();
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.selectedPort = null;
    this.selectedCargoType = null;
    this.selectedStatus = null;
    this.applyFilters();
  }

  // === TRI ===

  sortTerminals(terminals: TerminalDto[]): void {
    terminals.sort((a, b) => {
      const aValue = a[this.sortField];
      const bValue = b[this.sortField];

      if (aValue == null && bValue == null) return 0;
      if (aValue == null) return 1;
      if (bValue == null) return -1;

      const comparison = aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      return this.sortDirection === 'asc' ? comparison : -comparison;
    });
  }

  setSortField(field: keyof TerminalDto): void {
    if (this.sortField === field) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortField = field;
      this.sortDirection = 'asc';
    }
    this.applyFilters();
  }

  getSortIcon(field: keyof TerminalDto): string {
    if (this.sortField !== field) return '↕️';
    return this.sortDirection === 'asc' ? '↑' : '↓';
  }

  // === PAGINATION ===

  updatePagination(): void {
    this.totalPages = Math.ceil(this.filteredTerminals.length / this.itemsPerPage);
    if (this.currentPage > this.totalPages) {
      this.currentPage = 1;
    }
  }

  getPaginatedTerminals(): TerminalDto[] {
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    const endIndex = startIndex + this.itemsPerPage;
    return this.filteredTerminals.slice(startIndex, endIndex);
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
    }
  }

  get pageNumbers(): number[] {
    const pages: number[] = [];
    const start = Math.max(1, this.currentPage - 2);
    const end = Math.min(this.totalPages, this.currentPage + 2);

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  }

  // === NAVIGATION ===

  viewTerminal(id: number): void {
    this.router.navigate(['/terminals', id]);
  }



 createNewTerminal(): void {
  if (!this.canCreateTerminal()) {
    console.warn('❌ Tentative de création sans permission');
    alert('Vous n\'avez pas les permissions nécessaires pour créer un terminal.');
    return;
  }

  console.log('✅ Navigation vers création de terminal');
  this.router.navigate(['/terminals/new']);
}

editTerminal(id: number): void {
  if (!this.canEditTerminal()) {
    console.warn('❌ Tentative de modification sans permission');
    alert('Vous n\'avez pas les permissions nécessaires pour modifier ce terminal.');
    return;
  }

  console.log('✅ Navigation vers édition terminal:', id);
  this.router.navigate(['/terminals', id, 'edit']);
}

deleteTerminal(terminal: TerminalDto): void {
  if (!this.canDeleteTerminal()) {
    console.warn('❌ Tentative de suppression sans permission');
    alert('Vous n\'avez pas les permissions nécessaires pour supprimer ce terminal.');
    return;
  }

  const confirmMessage = `Êtes-vous sûr de vouloir supprimer le terminal "${terminal.designation}" ?\n\nCette action est irréversible.`;
  
  if (confirm(confirmMessage)) {
    console.log('✅ Suppression terminal confirmée:', terminal.id);
    
    this.terminalService.deleteTerminal(terminal.id).subscribe({
      next: () => {
        console.log('✅ Terminal supprimé avec succès');
        this.loadTerminals();
        alert(`Terminal "${terminal.designation}" supprimé avec succès.`);
      },
      error: (error) => {
        console.error('❌ Erreur lors de la suppression:', error);
        
        // Gestion spécifique des erreurs
        if (error.status === 403) {
          alert('❌ Accès refusé\n\nVous n\'avez pas les permissions pour supprimer ce terminal.');
        } else if (error.status === 404) {
          alert('❌ Terminal introuvable\n\nLe terminal a peut-être déjà été supprimé.');
          this.loadTerminals(); // Refresh pour voir l'état actuel
        } else if (error.status === 409) {
          const errorMessage = error.error?.message || 'Le terminal est utilisé et ne peut pas être supprimé';
          alert(`❌ Suppression refusée\n\n${errorMessage}\n\nVeuillez vérifier les dépendances du terminal.`);
        } else {
          alert(`❌ Erreur lors de la suppression\n\nErreur technique: ${error.status}\n\nVeuillez réessayer ou contacter l'administrateur.`);
        }
        
        this.error = 'Impossible de supprimer le terminal';
      }
    });
  }
}

  // === MÉTHODES UTILITAIRES ===

  // 🔥 NOUVELLES MÉTHODES pour les types de cargo
  getCargoTypeDisplayName(code: string): string {
    return this.terminalService.getCargoTypeDisplayName(code);
  }

  getCargoTypeIcon(code: string): string {
    return this.terminalService.getCargoTypeIcon(code);
  }

    // 🔥 PROPRIÉTÉS MANQUANTES
  ports: PortOption[] = []; // 🔥 Ajouter la propriété ports qui manquait

  // 🔥 NOUVELLE MÉTHODE pour l'affichage du port - CORRIGÉE
  getPortDisplayName(terminal: TerminalDto): string {
    // 1. Priorité : portDesignation enrichi depuis le backend
    if (terminal.portDesignation && terminal.portDesignation.trim()) {
      return terminal.portDesignation;
    }
    
    // 2. Fallback : objet port complet depuis le backend
    if (terminal.port && terminal.port.name) {
      return terminal.port.name;
    }
    
    // 3. Fallback : recherche dans le cache local par code
    if (terminal.portCode) {
      const port = this.ports.find((p: PortOption) => p.code === terminal.portCode);
      if (port) {
        return port.designation;
      }
      return `Port ${terminal.portCode}`;
    }
    
    // 4. Fallback : recherche dans le cache local par ID
    if (terminal.portId) {
      const port = this.ports.find((p: PortOption) => p.id === terminal.portId);
      if (port) {
        return port.designation;
      }
      
      // Mapping par défaut des ports marocains
      const portMapping: { [key: number]: string } = {
        1: 'Port de Casablanca',
        2: 'Port de Tanger Med',
        3: 'Port d\'Agadir',
        4: 'Port d\'Essaouira',
        5: 'Port de Nador',
        6: 'Port de Jorf Lasfar'
      };
      
      return portMapping[terminal.portId] || `Port ID: ${terminal.portId}`;
    }
    
    // 5. Dernière option
    return 'Port non défini';
  }

  getStatusDisplayName(status: TerminalStatus): string {
    return this.terminalService.getStatusDisplayName(status);
  }

  getStatusColor(status: TerminalStatus): string {
    return this.terminalService.getStatusColor(status);
  }

  formatCapacity(capacity: number): string {
    if (!capacity) return 'Non définie';
    if (capacity >= 1000000) {
      return `${(capacity / 1000000).toFixed(1)}M tonnes`;
    } else if (capacity >= 1000) {
      return `${(capacity / 1000).toFixed(1)}K tonnes`;
    }
    return `${capacity} tonnes`;
  }

  formatDimensions(terminal: TerminalDto): string {
    if (!terminal.longueur || !terminal.largeur || !terminal.profondeur) {
      return 'Non définies';
    }
    return `${terminal.longueur}m × ${terminal.largeur}m × ${terminal.profondeur}m`;
  }

  // === ACTUALISATION ===

  refreshTerminals(): void {
    this.terminalService.refreshTerminals();
  }

  // === EXPORT / RECHERCHE AVANCÉE ===

  exportToCSV(): void {
    const csvData = this.filteredTerminals.map(terminal => ({
      Code: terminal.code,
      Designation: terminal.designation,
      Port: terminal.portDesignation || 'Non défini',
      TypeCargo: terminal.cargoTypeCode,
      Statut: this.getStatusDisplayName(terminal.statut),
      Capacite: terminal.capaciteMaximale || 0,
      Dimensions: this.formatDimensions(terminal)
    }));

    console.log('Export CSV:', csvData);
  }

  openAdvancedSearch(): void {
    this.router.navigate(['/terminals/search']);
  }

  // === DEBUG APPROFONDI ===

  debugCurrentUserState(): void {
    console.log('🔧 === DEBUG ÉTAT UTILISATEUR COMPLET ===');
    
    console.log('AuthService instance:', this.authService);
    console.log('isLoggedIn():', this.authService.isLoggedIn());
    
    const currentUser = this.authService.getCurrentUser();
    console.log('getCurrentUser() result:', currentUser);
    console.log('getCurrentUser() type:', typeof currentUser);
    
    if (currentUser) {
      console.log('User object keys:', Object.keys(currentUser));
      console.log('User.username:', currentUser.username);
      console.log('User.email:', currentUser.email);
      console.log('User.roles:', currentUser.roles);
      console.log('User.role (single):', (currentUser as any).role);
      
      if (currentUser.roles) {
        currentUser.roles.forEach((role, index) => {
          console.log(`Role[${index}]: "${role}" (type: ${typeof role}, length: ${role.length})`);
          console.log(`Role[${index}] === 'ADMINISTRATOR':`, role === 'ADMINISTRATOR');
          console.log(`Role[${index}] === 'OPERATOR':`, role === 'OPERATOR');
        });
      }
    }
    
    const userRoles = this.authService.getCurrentUserRoles();
    console.log('getCurrentUserRoles():', userRoles);
    console.log('hasRole(ADMINISTRATOR):', this.authService.hasRole('ADMINISTRATOR'));
    console.log('hasRole(OPERATOR):', this.authService.hasRole('OPERATOR'));
    console.log('isAdministrator():', this.authService.isAdministrator());
    console.log('isOperator():', this.authService.isOperator());
    
    console.log('Component permissions:', {
      canCreate: this.canCreate,
      canEdit: this.canEdit,
      canDelete: this.canDelete
    });
    
    console.log('currentUser$ observable:', this.authService.currentUser$);
    this.authService.currentUser$.subscribe({
      next: (user) => console.log('currentUser$ emission:', user),
      error: (err) => console.error('currentUser$ error:', err)
    });
    
    console.log('🔧 === FIN DEBUG ÉTAT UTILISATEUR ===');
  }

  forceUpdatePermissions(): void {
    console.log('🔧 Force update permissions...');
    const currentUser = this.authService.getCurrentUser();
    this.updatePermissions(currentUser);
    console.log('Permissions après force update:', {
      canCreate: this.canCreate,
      canEdit: this.canEdit,
      canDelete: this.canDelete
    });
  }
}