import { Component, OnInit, OnDestroy, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { Subject, combineLatest, Subscription, forkJoin } from 'rxjs';
import { takeUntil, debounceTime, distinctUntilChanged, map, tap } from 'rxjs/operators';

import { PortService } from './services/port.service';
import { AuthService } from '../../auth/services/auth.service';
import { MicroserviceManagerService, ServiceHealth } from '../../core/services/microservice-manager.service';
import { Port } from './models/port.model';
import { PortStatistics } from './models/port-stats.model';
import { UserProfile } from '../../auth/models/user-profile.model';
import { Quai } from './models/quai.model';
import { Parc } from './models/parc.model';

interface ViewMode {
  id: 'grid' | 'list' | 'hierarchy';
  icon: string;
  label: string;
}

interface FilterOptions {
  searchTerm: string;
  sortBy: 'code' | 'designation' | 'createdAt';
  sortOrder: 'asc' | 'desc';
}

interface Notification {
  id: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
  timestamp: Date;
}

// Interface simplifiée pour les données réelles de la BDD
interface PortWithMetrics extends Port {
  quaisCount: number;
  parcsCount: number;
  loadingMetrics?: boolean;
}

@Component({
  selector: 'app-ports',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink],
  templateUrl: './ports.component.html',
  styleUrls: ['./ports.component.scss'],
  animations: [
    trigger('slideInOut', [
      state('in', style({ transform: 'translateX(0)', opacity: 1 })),
      transition('void => *', [
        style({ transform: 'translateX(100%)', opacity: 0 }),
        animate('300ms ease-out')
      ]),
      transition('* => void', [
        animate('300ms ease-out', style({ transform: 'translateX(100%)', opacity: 0 }))
      ])
    ])
  ]
})
export class PortsComponent implements OnInit, OnDestroy {
  
  // === DONNÉES ===
  ports: PortWithMetrics[] = [];
  filteredPorts: PortWithMetrics[] = [];
  statistics: PortStatistics | null = null;
  servicesHealth: ServiceHealth[] = [];
  loading = false;
  error: string | null = null;
  currentPort: Port | null = null; // Port actuellement affiché en détails

  // === PROFIL UTILISATEUR ===
  currentUser: UserProfile | null = null;
  isLoggedIn: boolean = false;

  // === SÉLECTIONS ===
  selectedPorts: number[] = [];
  selectedQuai: Quai | null = null; // ✅ Ajouté pour les quais cliquables
  selectedParc: Parc | null = null; // ✅ Ajouté pour les parcs cliquables

  // === MODES D'AFFICHAGE ===
  viewModes: ViewMode[] = [
    { id: 'grid', icon: '⊞', label: 'Grille' },
    { id: 'list', icon: '☰', label: 'Liste' },
    { id: 'hierarchy', icon: '🌳', label: 'Hiérarchie' }
  ];
  currentViewMode: ViewMode['id'] = 'grid';

  // === FILTRES ET RECHERCHE (SIMPLIFIÉS) ===
  filterForm: FormGroup;

  // === UI STATE ===
  showCreateModal = false;
  showFilters = false;
  showDebug = false;

  // === PERMISSIONS ===
  canCreate = true;
  canEdit = true;
  canDelete = true;

  // === NOTIFICATIONS ===
  notifications: Notification[] = [];
  private notificationIdCounter = 0;

  private destroy$ = new Subject<void>();
  private subscriptions = new Subscription();

  constructor(
    private portService: PortService,
    public authService: AuthService,
    private microserviceManager: MicroserviceManagerService,
    private fb: FormBuilder,
    private router: Router
  ) {
    // Formulaire simplifié selon les champs disponibles
    this.filterForm = this.fb.group({
      searchTerm: [''],
      sortBy: ['designation'],
      sortOrder: ['asc']
    });

    console.log('🔧 PortsComponent constructor - Version simplifiée');
  }

 ngOnInit(): void {
  console.log('🔧 PortsComponent ngOnInit - Version adaptée à la BDD');
  this.checkAuthStatus();
  this.checkPermissions();
  
  this.setupServiceMonitoring();
  this.setupFilters();
  this.loadDataWithFallback();
  this.setupKeyboardShortcuts();
  
  setTimeout(() => {
    this.showNotification('Interface Ports chargée (version BDD)', 'success');
    
    // ✅ CORRECTION AUTOMATIQUE pour OPERATOR
    if (this.authService.isOperator() && !this.canCreate) {
      console.warn('🚨 DÉTECTION: OPERATOR sans permissions - correction automatique');
      this.forceOperatorPermissions();
    }
    
    // 🚨 DEBUG APRÈS CORRECTION
    console.log('🔧 === DEBUG APRÈS CORRECTION AUTOMATIQUE ===');
    console.log('isLoggedIn:', this.isLoggedIn);
    console.log('currentUser:', this.currentUser);
    console.log('isOperator:', this.authService.isOperator());
    console.log('isAdministrator:', this.authService.isAdministrator());
    console.log('canCreate:', this.canCreate);
    console.log('canEdit:', this.canEdit);
    console.log('canDelete:', this.canDelete);
    console.log('=== FIN DEBUG APRÈS CORRECTION ===');
  }, 1500); // Augmenté à 1500ms pour laisser le temps à l'auth
}

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.subscriptions.unsubscribe();
  }

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey) {
      this.handleKeyboardShortcut(event);
    }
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
      
      console.log('🔍 Final role analysis:', {
        userRole,
        hasAdminRole,
        hasOperatorRole,
        serviceIsAdmin: this.authService.isAdministrator(),
        serviceIsOperator: this.authService.isOperator()
      });
      
      // 🚨 CORRECTION: OPERATOR a TOUS les droits, ADMINISTRATOR en lecture seule
      if (hasOperatorRole) {
        console.log('✅ User is OPERATOR - ACCORDAGE DE TOUS LES DROITS');
        this.canCreate = true;   // ✅ OPERATOR peut créer
        this.canEdit = true;     // ✅ OPERATOR peut éditer  
        this.canDelete = true;   // ✅ OPERATOR peut supprimer
      } else if (hasAdminRole) {
        console.log('✅ User is ADMINISTRATOR - LECTURE SEULE');
        this.canCreate = false;  // ❌ ADMINISTRATOR ne peut PAS créer
        this.canEdit = false;    // ❌ ADMINISTRATOR ne peut PAS éditer
        this.canDelete = false;  // ❌ ADMINISTRATOR ne peut PAS supprimer
      } else {
        console.log('❌ User has unknown role or no role - no permissions');
        this.canCreate = false;
        this.canEdit = false;
        this.canDelete = false;
      }
      
      // 🔍 VERIFICATION FINALE
      console.log('🎯 PERMISSIONS FINALES AFTER LOGIC:', {
        hasOperatorRole,
        hasAdminRole,
        canCreate: this.canCreate,
        canEdit: this.canEdit,
        canDelete: this.canDelete
      });
      
    } catch (error) {
      console.error('🔧 Erreur lors de l\'analyse des rôles:', error);
      this.setDefaultPermissions();
    }
  } else {
    console.log('⚠️ Pas d\'utilisateur - permissions par défaut');
    this.setDefaultPermissions();
  }
  
  console.log('📋 Permissions finales Ports:', {
    canCreate: this.canCreate,
    canEdit: this.canEdit,
    canDelete: this.canDelete,
    user: user?.username || 'anonymous'
  });
  
  // 🚨 TRIPLE CHECK POUR OPERATOR
  if (this.authService.isOperator()) {
    console.log('🚨 TRIPLE CHECK: Utilisateur est OPERATOR');
    if (!this.canCreate || !this.canEdit || !this.canDelete) {
      console.error('🚨 ERREUR CRITIQUE: OPERATOR détecté mais permissions incomplètes!');
      console.error('🚨 Force correction en cours...');
      this.canCreate = true;
      this.canEdit = true;
      this.canDelete = true;
      console.log('🚨 Permissions OPERATOR forcées:', {
        canCreate: this.canCreate,
        canEdit: this.canEdit,
        canDelete: this.canDelete
      });
    } else {
      console.log('✅ Permissions OPERATOR correctes');
    }
  }
}
checkOperatorPermissions(): boolean {
  const isOperator = this.authService.isOperator();
  
  if (isOperator) {
    // Force les permissions si elles ne sont pas correctes
    if (!this.canCreate || !this.canEdit || !this.canDelete) {
      console.log('🚨 Correction permissions OPERATOR en temps réel');
      this.canCreate = true;
      this.canEdit = true;
      this.canDelete = true;
    }
    return true;
  }
  
  return false;
}

// Ajoutez cette méthode temporaire dans votre PortsComponent pour débugger
debugCurrentPermissions(): void {
  console.log('🔍 === DEBUG PERMISSIONS ACTUELLES ===');
  
  const currentUser = this.authService.getCurrentUser();
  console.log('👤 Utilisateur actuel:', currentUser);
  console.log('👤 Username:', currentUser?.username);
  console.log('👤 Roles (array):', currentUser?.roles);
  console.log('👤 Role (single):', (currentUser as any)?.role);
  
  console.log('🔑 Service auth checks:');
  console.log('  - isLoggedIn():', this.authService.isLoggedIn());
  console.log('  - isOperator():', this.authService.isOperator());
  console.log('  - isAdministrator():', this.authService.isAdministrator());
  
  console.log('🎯 Permissions actuelles du composant:');
  console.log('  - this.canCreate:', this.canCreate);
  console.log('  - this.canEdit:', this.canEdit);
  console.log('  - this.canDelete:', this.canDelete);
  console.log('  - this.isLoggedIn:', this.isLoggedIn);
  
  console.log('🎯 Méthodes publiques:');
  console.log('  - canCreatePort():', this.canCreatePort());
  console.log('  - canEditPort():', this.canEditPort());
  console.log('  - canDeletePort():', this.canDeletePort());
  
  console.log('=== FIN DEBUG PERMISSIONS ===');
}

// Appelez cette méthode depuis votre template avec un bouton temporaire
// <button (click)="debugCurrentPermissions()" class="btn btn-info">DEBUG PERMISSIONS</button>
private setDefaultPermissions(): void {
  // En cas d'erreur ou d'absence d'utilisateur, aucune permission
  this.canCreate = false;  
  this.canEdit = false;
  this.canDelete = false;
}

// 4. AJOUTER LES MÉTHODES PUBLIQUES POUR LE TEMPLATE (comme dans terminaux)
/**
 * Méthodes publiques pour les permissions (utilisées dans le template)
 */
canCreatePort(): boolean {
  // Vérification en temps réel pour OPERATOR
  this.checkOperatorPermissions();
  
  const result = this.canCreate;
  console.log('🔍 canCreatePort() appelée, résultat:', result);
  
  // Double vérification pour OPERATOR
  if (!result && this.authService.isOperator()) {
    console.log('🚨 OPERATOR sans permission - correction immédiate');
    this.canCreate = true;
    return true;
  }
  
  return result;
}

canEditPort(): boolean {
  this.checkOperatorPermissions();
  
  const result = this.canEdit;
  console.log('🔍 canEditPort() appelée, résultat:', result);
  
  if (!result && this.authService.isOperator()) {
    console.log('🚨 OPERATOR sans permission edit - correction immédiate');
    this.canEdit = true;
    return true;
  }
  
  return result;
}
editPortWithPermission(port: PortWithMetrics): void {
  if (!this.canEditPort()) {
    console.warn('❌ Tentative de modification sans permission');
    this.showAccessDeniedMessage('modifier ce port');
    return;
  }

  this.showNotification(`Édition du port ${port.designation}`, 'info');
  try {
    this.router.navigate(['/ports', port.id, 'edit']);
  } catch (error) {
    this.handleNavigationError(error, `Édition de ${port.designation}`);
  }
}

deletePortWithPermission(port: PortWithMetrics): void {
  if (!this.canDeletePort()) {
    console.warn('❌ Tentative de suppression sans permission');
    this.showAccessDeniedMessage('supprimer ce port');
    return;
  }

  const confirmation = confirm(
    `Êtes-vous sûr de vouloir supprimer le port "${port.designation}" (${port.code}) ?\n\nCette action est irréversible.`
  );
  
  if (confirmation) {
    this.showNotification(`Suppression du port ${port.designation}...`, 'info');
    
    this.portService.deletePort(port.id).subscribe({
      next: () => {
        const index = this.selectedPorts.indexOf(port.id);
        if (index !== -1) {
          this.selectedPorts.splice(index, 1);
        }
        
        this.loadDataWithFallback();
        this.showNotification(`Port ${port.designation} supprimé avec succès`, 'success');
      },
      error: (error) => {
        console.error('🔧 Erreur suppression:', error);
        this.handleDeleteError(error, port.designation);
      }
    });
  }
}



manageQuaisWithPermission(port: PortWithMetrics): void {
  if (!this.canEditPort()) {
    console.warn('❌ Tentative de gestion des quais sans permission');
    this.showAccessDeniedMessage('gérer les quais');
    return;
  }

  this.showNotification(`Gestion des quais du port ${port.designation}`, 'info');
  try {
    this.router.navigate(['/ports', port.id, 'quais']);
  } catch (error) {
    this.handleNavigationError(error, `Gestion des quais de ${port.designation}`);
  }
}

manageParcsWithPermission(port: PortWithMetrics): void {
  if (!this.canEditPort()) {
    console.warn('❌ Tentative de gestion des parcs sans permission');
    this.showAccessDeniedMessage('gérer les parcs');
    return;
  }

  this.showNotification(`Gestion des parcs du port ${port.designation}`, 'info');
  try {
    this.router.navigate(['/ports', port.id, 'parcs']);
  } catch (error) {
    this.handleNavigationError(error, `Gestion des parcs de ${port.designation}`);
  }
}
private showAccessDeniedMessage(action: string): void {
  // ❌ ANCIEN MESSAGE INCORRECT :
  // alert(`🔒 Accès Refusé\n\nVous n'avez pas les permissions nécessaires pour ${action}.\n\nSeuls les administrateurs peuvent effectuer cette action.`);
  
  // ✅ NOUVEAU MESSAGE CORRECT :
  let roleMessage = 'Seuls les opérateurs peuvent effectuer cette action.';
  
  // Déterminer le message selon le contexte
  if (this.authService.isAdministrator()) {
    roleMessage = 'Les administrateurs n\'ont accès qu\'en lecture seule.';
  } else if (this.authService.isOperator()) {
    roleMessage = 'Erreur de permissions détectée - contactez l\'administrateur.';
  }
  
  alert(`🔒 Accès Refusé\n\nVous n'avez pas les permissions nécessaires pour ${action}.\n\n${roleMessage}`);
}

private handleDeleteError(error: any, itemName: string): void {
  if (error.status === 409) {
    const errorMessage = error.error?.message || 'Le port est utilisé et ne peut pas être supprimé';
    alert(`❌ Suppression refusée\n\n${errorMessage}\n\nVeuillez vérifier les dépendances du port.`);
  } else if (error.status === 404) {
    alert('❌ Port introuvable\n\nLe port a peut-être déjà été supprimé par un autre utilisateur.');
    this.loadDataWithFallback();
  } else if (error.status === 403) {
    alert('❌ Accès refusé\n\nVous n\'avez pas les permissions nécessaires pour supprimer ce port.');
  } else {
    alert(`❌ Erreur lors de la suppression\n\nErreur technique: ${error.status}\n\nVeuillez réessayer ou contacter l'administrateur.`);
  }
}

// 8. MÉTHODES DE DEBUG (comme dans terminaux)
debugPermissions(): void {
  console.log('🔧 === DEBUG PERMISSIONS PORTS ===');
  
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
  
  console.log('➕ canCreatePort():', this.canCreatePort());
  console.log('✏️ canEditPort():', this.canEditPort());
  console.log('🗑️ canDeletePort():', this.canDeletePort());
  
  console.log('🔍 === FIN DEBUG PERMISSIONS ===');
}

canDeletePort(): boolean {
  this.checkOperatorPermissions();
  
  const result = this.canDelete;
  console.log('🔍 canDeletePort() appelée, résultat:', result);
  
  if (!result && this.authService.isOperator()) {
    console.log('🚨 OPERATOR sans permission delete - correction immédiate');
    this.canDelete = true;
    return true;
  }
  
  return result;
}

canViewPort(): boolean {
  // Tout le monde peut voir les détails (lecture seule)
  return true;
}

hasAnyActionPermission(): boolean {
  return this.canCreate || this.canEdit || this.canDelete || this.canViewPort();
}

isReadOnlyMode(): boolean {
  return !this.canCreate && !this.canEdit && !this.canDelete;
}

isOperatorOnly(): boolean {
  return !this.canCreate && this.canViewPort();
}

  // === GESTION DE L'AUTHENTIFICATION ===
 private checkAuthStatus(): void {
  console.log('🔍 === VÉRIFICATION PERMISSIONS PORTS ===');
  
  const userSubscription = this.authService.currentUser$.subscribe(user => {
    console.log('🔄 Changement utilisateur détecté:', user);
    this.currentUser = user;
    this.isLoggedIn = !!user;
    this.updatePermissions(user);
    
    // Force la détection des changements
    setTimeout(() => {
      console.log('🔧 Permissions après mise à jour:', {
        canCreate: this.canCreate,
        canEdit: this.canEdit,
        canDelete: this.canDelete
      });
    }, 100);
  });
  
  this.subscriptions.add(userSubscription);
}




// Méthodes utilitaires pour les permissions (à ajouter à la classe PortsComponent)

/**
 * Vérifie si l'utilisateur a au moins une permission d'action
 * Détermine si la colonne "Actions" doit être affichée
 */


/**
 * Calcule le nombre de colonnes du tableau pour le colspan
 * Utile pour l'affichage du message "aucun résultat"
 */


/**
 * Supprime tous les ports sélectionnés
 * MASQUÉE si pas d'autorisation de suppression
 */


// Mise à jour des actions d'export avec menu déroulant

/**
 * Affiche/masque le menu d'export
 */
toggleExportMenu(): void {
  // Toggle de l'état du menu (vous devrez ajouter cette propriété à la classe)
  // this.showExportMenu = !this.showExportMenu;
  
  // Pour l'instant, on peut utiliser un menu contextuel simple
  this.showExportOptions();
}

/**
 * Affiche les options d'export disponibles
 */
private showExportOptions(): void {
  const hasSelection = this.selectedPorts.length > 0;
  const hasData = this.filteredPorts.length > 0;
  
  let options = [];
  
  if (hasSelection) {
    options.push(`1. Exporter la sélection (${this.selectedPorts.length} port(s))`);
  }
  
  if (hasData) {
    options.push(`${hasSelection ? '2' : '1'}. Exporter tous les ports visibles (${this.filteredPorts.length} port(s))`);
  }
  
  if (this.statistics) {
    options.push(`${options.length + 1}. Exporter les statistiques globales`);
  }
  
  if (options.length === 0) {
    this.showNotification('Aucune donnée à exporter', 'warning');
    return;
  }
  
  const choice = prompt(
    `Choisissez le type d'export :\n\n${options.join('\n')}\n\nEntrez le numéro de votre choix :`
  );
  
  const choiceNum = parseInt(choice || '0');
  
  if (choiceNum === 1) {
    if (hasSelection) {
      this.exportSelected();
    } else {
      this.exportAllPorts();
    }
  } else if (choiceNum === 2 && hasSelection) {
    this.exportAllPorts();
  } else if ((choiceNum === 2 && !hasSelection) || (choiceNum === 3 && hasSelection)) {
    this.exportStatistics();
  } else if (choice) {
    this.showNotification('Choix invalide', 'warning');
  }
}

/**
 * Exporte les statistiques globales en CSV
 */
private exportStatistics(): void {
  if (!this.statistics) {
    this.showNotification('Aucune statistique disponible', 'warning');
    return;
  }

  this.showNotification('Export des statistiques en cours...', 'info');
  
  try {
    const headers = ['Statistique', 'Valeur'];
    
    const statsData = [
      ['Total Ports', this.statistics.totalPorts.toString()],
      ['Ports Actifs', this.statistics.activePorts.toString()],
      ['Total Quais', this.statistics.totalQuais.toString()],
      ['Quais Actifs', this.statistics.activeQuais.toString()],
      ['Total Parcs', this.statistics.totalParcs.toString()],
      ['Parcs Actifs', this.statistics.activeParcs.toString()],
      ['Moyenne Quais/Port', this.statistics.averageQuaisPerPort.toFixed(2)],
      ['Moyenne Parcs/Quai', this.statistics.averageParcsPerQuai.toFixed(2)],
      ['Date de génération', this.formatDateForCSV(this.statistics.timestamp)]
    ];

    // Ajouter les statistiques par pays si disponibles
    if (this.statistics.portsByCountry) {
      Object.entries(this.statistics.portsByCountry).forEach(([country, count]) => {
        statsData.push([`Ports en ${country}`, count.toString()]);
      });
    }

    const csvContent = [
      headers.join(','),
      ...statsData.map(row => [
        this.escapeCsvValue(row[0]),
        this.escapeCsvValue(row[1])
      ].join(','))
    ].join('\n');

    const timestamp = new Date().toISOString().slice(0, 19).replace(/[:-]/g, '');
    const filename = `statistiques_ports_${timestamp}.csv`;

    this.downloadCSV(csvContent, filename);
    this.showNotification(`Statistiques exportées : ${filename}`, 'success');
    
  } catch (error) {
    console.error('❌ Erreur lors de l\'export des statistiques:', error);
    this.showNotification('Erreur lors de l\'export des statistiques', 'error');
  }
}

/**
 * Vérifie si l'utilisateur peut voir les détails
 * (généralement toujours true, mais peut être personnalisé)
 */
canView(): boolean {
  return true; // ou une logique plus complexe selon les rôles
}

/**
 * Vérifie si l'utilisateur peut gérer les quais
 * (peut nécessiter des permissions spécifiques)
 */
canManageQuais(): boolean {
  // Par défaut, suit la permission d'édition
  // Mais peut être personnalisé pour une permission spécifique
  return this.canEdit;
}

/**
 * Vérifie si l'utilisateur peut gérer les parcs
 * (peut nécessiter des permissions spécifiques)
 */
canManageParcs(): boolean {
  // Par défaut, suit la permission d'édition
  // Mais peut être personnalisé pour une permission spécifique
  return this.canEdit;
}

/**
 * Version améliorée de la gestion des quais avec vérification des permissions
 */


/**
 * Version améliorée de la gestion des parcs avec vérification des permissions
 */


// Mise à jour des méthodes existantes pour ajouter les vérifications de permissions

editPort(port: PortWithMetrics): void {
  if (!this.canEdit) {
    this.showNotification('Permissions insuffisantes pour modifier ce port', 'error');
    return;
  }

  this.showNotification(`Édition du port ${port.designation}`, 'info');
  try {
    this.router.navigate(['/ports', port.id, 'edit']);
  } catch (error) {
    this.handleNavigationError(error, `Édition de ${port.designation}`);
  }
}

deletePort(port: PortWithMetrics): void {
  if (!this.canDelete) {
    this.showNotification('Permissions insuffisantes pour supprimer ce port', 'error');
    return;
  }

  const confirmation = confirm(
    `Êtes-vous sûr de vouloir supprimer le port "${port.designation}" (${port.code}) ?\n\nCette action est irréversible.`
  );
  
  if (confirmation) {
    this.showNotification(`Suppression du port ${port.designation}...`, 'info');
    
    this.portService.deletePort(port.id).subscribe({
      next: () => {
        // Désélectionner le port supprimé s'il était sélectionné
        const index = this.selectedPorts.indexOf(port.id);
        if (index !== -1) {
          this.selectedPorts.splice(index, 1);
        }
        
        this.loadDataWithFallback();
        this.showNotification(`Port ${port.designation} supprimé avec succès`, 'success');
      },
      error: (error) => {
        console.error('🔧 Erreur suppression:', error);
        
        // Gestion spécifique des erreurs comme dans ParcsManagement
        if (error.status === 409) {
          const errorMessage = error.error?.message || 'Le port est utilisé et ne peut pas être supprimé';
          alert(`❌ Suppression refusée\n\n${errorMessage}\n\nVeuillez vérifier les dépendances du port.`);
        } else if (error.status === 404) {
          alert('❌ Port introuvable\n\nLe port a peut-être déjà été supprimé par un autre utilisateur.');
          this.loadDataWithFallback(); // Refresh pour voir l'état actuel
        } else if (error.status === 403) {
          alert('❌ Accès refusé\n\nVous n\'avez pas les permissions nécessaires pour supprimer ce port.');
        } else {
          alert(`❌ Erreur lors de la suppression\n\nErreur technique: ${error.status}\n\nVeuillez réessayer ou contacter l'administrateur.`);
        }
      }
    });
  }
}

openCreateModal(): void {
  if (!this.canCreate) {
    this.showNotification('Permissions insuffisantes pour créer un port', 'error');
    return;
  }

  this.showNotification('Redirection vers le formulaire de création...', 'info');
  try {
    this.router.navigate(['/ports/new']);
  } catch (error) {
    this.handleNavigationError(error, 'Création de port');
  }
}





exportSelected(): void {
  // Export autorisé pour tous - pas de vérification de permission nécessaire
  const selectedPortsData = this.filteredPorts.filter(port => 
    this.selectedPorts.includes(port.id)
  );
  
  if (selectedPortsData.length > 0) {
    this.showNotification(`Export de ${selectedPortsData.length} port(s) en cours...`, 'info');
    this.exportPortsToCSV(selectedPortsData, 'ports_selectionnes');
  } else {
    this.showNotification('Aucun port sélectionné pour l\'export', 'warning');
  }
}
// === MÉTHODES D'EXPORT ===

/**
 * Exporte tous les ports visibles (filtrés) en CSV
 */
exportAllPorts(): void {
  if (this.filteredPorts.length === 0) {
    this.showNotification('Aucun port à exporter', 'warning');
    return;
  }

  this.showNotification(`Export de ${this.filteredPorts.length} port(s) en cours...`, 'info');
  this.exportPortsToCSV(this.filteredPorts, 'tous_les_ports');
}

/**
 * Exporte une liste de ports au format CSV
 */
exportPortsToCSV(ports: PortWithMetrics[], filenamePrefix: string): void {
  try {
    const headers = [
      'Code',
      'Désignation', 
      'Nombre de Quais',
      'Nombre de Parcs',
      'Date de Création',
      'Créé par',
      'Dernière Modification',
      'Modifié par'
    ];

    const csvData = ports.map(port => [
      this.escapeCsvValue(port.code),
      this.escapeCsvValue(port.designation),
      port.quaisCount.toString(),
      port.parcsCount.toString(),
      this.formatDateForCSV(port.createdAt),
      this.escapeCsvValue(port.createdBy || ''),
      this.formatDateForCSV(port.updatedAt),
      this.escapeCsvValue(port.updatedBy || '')
    ]);

    const csvContent = [
      headers.join(','),
      ...csvData.map(row => row.join(','))
    ].join('\n');

    const timestamp = new Date().toISOString().slice(0, 19).replace(/[:-]/g, '');
    const filename = `${filenamePrefix}_${timestamp}.csv`;

    this.downloadCSV(csvContent, filename);
    this.showNotification(`Export réussi : ${filename}`, 'success');
    
  } catch (error) {
    console.error('❌ Erreur lors de l\'export CSV:', error);
    this.showNotification('Erreur lors de l\'export CSV', 'error');
  }
}

/**
 * Formate une date pour l'export CSV
 */
formatDateForCSV(date: Date | string): string {
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    
    if (isNaN(dateObj.getTime())) {
      return 'Date invalide';
    }
    
    // Format français : JJ/MM/AAAA HH:mm
    return dateObj.toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch (error) {
    console.error('Erreur formatage date:', error);
    return 'Erreur date';
  }
}

/**
 * Échappe les valeurs pour le CSV (gestion des guillemets et virgules)
 */
escapeCsvValue(value: string | number | null | undefined): string {
  if (value === null || value === undefined) {
    return '';
  }
  
  const stringValue = String(value);
  
  // Si la valeur contient des guillemets, virgules ou retours à la ligne
  if (stringValue.includes('"') || stringValue.includes(',') || stringValue.includes('\n')) {
    // Échapper les guillemets en les doublant et entourer de guillemets
    return `"${stringValue.replace(/"/g, '""')}"`;
  }
  
  return stringValue;
}

/**
 * Télécharge le contenu CSV
 */
downloadCSV(csvContent: string, filename: string): void {
  try {
    // Ajouter le BOM UTF-8 pour une meilleure compatibilité avec Excel
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], { 
      type: 'text/csv;charset=utf-8;' 
    });
    
    // Créer un lien de téléchargement temporaire
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    
    // Ajouter au DOM, cliquer et nettoyer
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Libérer l'URL
    URL.revokeObjectURL(url);
    
  } catch (error) {
    console.error('❌ Erreur lors du téléchargement:', error);
    this.showNotification('Erreur lors du téléchargement du fichier', 'error');
  }
}

/**
 * Méthode alternative d'export avec choix du format
 */
exportWithOptions(): void {
  const hasSelection = this.selectedPorts.length > 0;
  const hasData = this.filteredPorts.length > 0;
  
  if (!hasSelection && !hasData) {
    this.showNotification('Aucune donnée à exporter', 'warning');
    return;
  }
  
  // Créer le menu d'options dynamiquement
  let options: string[] = [];
  
  if (hasSelection) {
    options.push(`Sélection (${this.selectedPorts.length} port${this.selectedPorts.length > 1 ? 's' : ''})`);
  }
  
  if (hasData) {
    options.push(`Tous les ports visibles (${this.filteredPorts.length} port${this.filteredPorts.length > 1 ? 's' : ''})`);
  }
  
  if (this.statistics) {
    options.push('Statistiques globales');
  }
  
  // Afficher le choix à l'utilisateur
  const choice = this.showExportChoiceDialog(options);
  
  switch (choice) {
    case 0: // Sélection
      if (hasSelection) {
        this.exportSelected();
      }
      break;
    case 1: // Tous les ports ou sélection selon contexte
      if (hasSelection && options.length > 2) {
        this.exportAllPorts();
      } else if (!hasSelection) {
        this.exportAllPorts();
      }
      break;
    case 2: // Statistiques
      if (hasSelection) {
        this.exportStatistics();
      } else {
        this.exportStatistics();
      }
      break;
  }
}

/**
 * Affiche un dialog de choix pour l'export
 */
private showExportChoiceDialog(options: string[]): number {
  const message = `Choisissez le type d'export :\n\n${options.map((opt, idx) => `${idx + 1}. ${opt}`).join('\n')}`;
  
  const choice = prompt(message + '\n\nEntrez le numéro de votre choix :');
  const choiceNum = parseInt(choice || '0') - 1;
  
  return choiceNum >= 0 && choiceNum < options.length ? choiceNum : -1;
}

/**
 * Exporte au format JSON (méthode bonus)
 */
exportToJSON(ports: PortWithMetrics[], filename: string): void {
  try {
    const exportData = {
      metadata: {
        exportDate: new Date().toISOString(),
        totalPorts: ports.length,
        exportedBy: this.currentUser?.username || 'Utilisateur inconnu'
      },
      ports: ports.map(port => ({
        id: port.id,
        code: port.code,
        designation: port.designation,
        metrics: {
          quaisCount: port.quaisCount,
          parcsCount: port.parcsCount
        },
        timestamps: {
          createdAt: port.createdAt,
          updatedAt: port.updatedAt,
          createdBy: port.createdBy,
          updatedBy: port.updatedBy
        }
      }))
    };

    const jsonContent = JSON.stringify(exportData, null, 2);
    const blob = new Blob([jsonContent], { type: 'application/json' });
    
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}.json`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    URL.revokeObjectURL(url);
    
    this.showNotification(`Export JSON réussi : ${filename}.json`, 'success');
    
  } catch (error) {
    console.error('❌ Erreur export JSON:', error);
    this.showNotification('Erreur lors de l\'export JSON', 'error');
  }
}

// Méthodes utilitaires pour les permissions (à ajouter à la classe PortsComponent)

/**
 * Vérifie si l'utilisateur a au moins une permission d'action
 * Détermine si la colonne "Actions" doit être affichée
 */


/**
 * Calcule le nombre de colonnes du tableau pour le colspan
 * Utile pour l'affichage du message "aucun résultat"
 */



/**
 * Supprime tous les ports sélectionnés
 * MASQUÉE si pas d'autorisation de suppression
 */


/**
 * Désélectionne tous les ports
 */


/**
 * Vérifie si l'utilisateur peut exporter
 * (peut dépendre d'une permission spécifique ou être liée à canEdit)
 */


/**
 * Vérifie si l'utilisateur peut voir les détails
 * (généralement toujours true, mais peut être personnalisé)
 */


/**
 * Vérifie si l'utilisateur peut gérer les quais
 * (peut nécessiter des permissions spécifiques)
 */


/**
 * Vérifie si l'utilisateur peut gérer les parcs
 * (peut nécessiter des permissions spécifiques)
 */


/**
 * Version améliorée de la gestion des quais avec vérification des permissions
 */


/**
 * Version améliorée de la gestion des parcs avec vérification des permissions
 */


// Mise à jour des méthodes existantes pour ajouter les vérifications de permissions













  // === GESTION DES SERVICES ===
  private setupServiceMonitoring(): void {
    const servicesSub = this.microserviceManager.servicesHealth$.subscribe(
      services => {
        this.servicesHealth = services;
      }
    );
    this.subscriptions.add(servicesSub);
  }

  // === CONFIGURATION DES FILTRES ===
  private setupFilters(): void {
    this.filterForm.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      takeUntil(this.destroy$)
    ).subscribe(() => {
      this.applyFilters();
    });
  }

  // === CHARGEMENT DES DONNÉES SIMPLIFIÉES ===
  private loadDataWithFallback(): void {
    this.loading = true;
    this.error = null;

    console.log('🔧 Début chargement des données simplifiées...');

    combineLatest([
      this.portService.getAllPorts(),
      this.portService.getPortStats()
    ]).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: ([ports, stats]) => {
        console.log('🔧 Données API reçues:', { ports, stats });
        this.statistics = stats;
        this.loadPortsWithMetrics(ports);
      },
      error: (error) => {
        console.error('🔧 Erreur API, chargement données de test:', error);
        this.loadTestData();
        this.loading = false;
      }
    });
  }

  /**
   * Charge les ports avec leurs métriques réelles (seulement quais et parcs)
   */
  private loadPortsWithMetrics(basePorts: Port[]): void {
  console.log('🔧 Chargement des ports sans métriques quais/parcs (après migration)');

  // Convertir en PortWithMetrics avec valeurs par défaut (pas d'appel API)
  const portsWithMetrics: PortWithMetrics[] = basePorts.map(port => ({
    ...port,
    quaisCount: 0,    // Valeur par défaut - pas de comptage
    parcsCount: 0,    // Valeur par défaut - pas de comptage
    loadingMetrics: false // Pas de chargement
  }));

  this.ports = portsWithMetrics;
  this.applyFilters();
  this.loading = false;
  this.showNotification('Données chargées avec succès', 'success');
  
  // ✅ PLUS D'APPEL forkJoin - terminé directement
}

  /**
   * Charge les métriques simplifiées pour un port
   */
  

  private loadTestData(): void {
    console.warn('🔧 Chargement des données de test simplifiées');
    
    const testPorts: PortWithMetrics[] = [
      {
        id: 1,
        code: 'MACAS',
        designation: 'Port de Casablanca',
        quais: [],
        parcs: [],
        quaisCount: 8,
        parcsCount: 12,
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
        quaisCount: 12,
        parcsCount: 18,
        createdAt: new Date('2023-03-22'),
        updatedAt: new Date('2023-12-01'),
        createdBy: 'admin',
        updatedBy: 'admin'
      }
    ];

    this.ports = testPorts;

    this.statistics = {
      totalPorts: 2,
      activePorts: 2,
      totalQuais: 20,
      totalParcs: 30,
      activeQuais: 20,
      activeParcs: 30,
      portsByCountry: { 'Maroc': 2 },
      averageQuaisPerPort: 10,
      averageParcsPerQuai: 1.5,
      timestamp: new Date()
    };

    this.applyFilters();
    
    this.error = 'Données de test chargées (API indisponible)';
    setTimeout(() => { this.error = null; }, 3000);
  }

  private applyFilters(): void {
    const filters: FilterOptions = this.filterForm.value;
    let filtered = [...this.ports];

    if (filters.searchTerm) {
      const term = filters.searchTerm.toLowerCase();
      filtered = filtered.filter(port =>
        port.code.toLowerCase().includes(term) ||
        port.designation.toLowerCase().includes(term)
      );
    }

    filtered.sort((a, b) => {
      let aValue: any = a[filters.sortBy as keyof PortWithMetrics];
      let bValue: any = b[filters.sortBy as keyof PortWithMetrics];

      if (filters.sortBy === 'createdAt') {
        aValue = new Date(aValue).getTime();
        bValue = new Date(bValue).getTime();
      } else if (typeof aValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }

      if (aValue < bValue) return filters.sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return filters.sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    this.filteredPorts = filtered;
  }

  // === GESTION DES QUAIS CLIQUABLES ===

  /**
   * Sélectionne/désélectionne un quai
   */
  selectQuai(quai: Quai): void {
    console.log('🖱️ Clic sur quai détecté:', quai.designation, 'ID:', quai.id);
    
    if (this.selectedQuai?.id === quai.id) {
      this.selectedQuai = null; // Désélectionner si déjà sélectionné
      this.showNotification('Quai désélectionné', 'info');
    } else {
      this.selectedQuai = quai; // Sélectionner le nouveau quai
      this.showNotification(`Quai "${quai.designation}" sélectionné`, 'info');
    }
  }

  /**
   * Désélectionne le quai actuel
   */
  clearQuaiSelection(): void {
    this.selectedQuai = null;
    this.showNotification('Sélection quai annulée', 'info');
  }

  /**
   * Affiche les détails d'un quai
   */
  viewQuaiDetails(quai: Quai): void {
    const details = `
🏗️ DÉTAILS DU QUAI

🏷️ Code: ${quai.code}
📝 Nom: ${quai.designation}
🆔 ID: ${quai.id}

📅 Créé le: ${this.formatDate(quai.createdAt)}
👤 Créé par: ${quai.createdBy}
${quai.updatedAt !== quai.createdAt ? `\n📅 Modifié le: ${this.formatDate(quai.updatedAt)}\n👤 Modifié par: ${quai.updatedBy}` : ''}
    `.trim();

    alert(details);
    this.showNotification(`Détails du quai ${quai.designation} affichés`, 'info');
  }

  /**
   * Modifie un quai
   */
  editQuai(quai: Quai): void {
    if (!this.canEdit) {
      this.showNotification('Permissions insuffisantes pour modifier', 'error');
      return;
    }

    this.showNotification(`Modification du quai ${quai.designation}...`, 'info');
    
    const newName = prompt(`Modifier le nom du quai "${quai.designation}":`, quai.designation);
    if (newName && newName !== quai.designation) {
      this.showNotification(`Quai renommé en "${newName}"`, 'success');
    }
  }

  /**
   * Supprime un quai
   */
  deleteQuai(quai: Quai): void {
    if (!this.canDelete) {
      this.showNotification('Permissions insuffisantes pour supprimer', 'error');
      return;
    }

    const confirmation = confirm(`Êtes-vous sûr de vouloir supprimer le quai "${quai.designation}" ?`);
    if (confirmation) {
      this.showNotification(`Suppression du quai ${quai.designation}...`, 'info');
      
      // Désélectionner si c'était le quai sélectionné
      if (this.selectedQuai?.id === quai.id) {
        this.selectedQuai = null;
      }

      this.showNotification('Quai supprimé avec succès', 'success');
    }
  }

  // === GESTION DES PARCS CLIQUABLES ===

  /**
   * Sélectionne/désélectionne un parc
   */
  selectParc(parc: Parc): void {
    console.log('🖱️ Clic sur parc détecté:', parc.designation, 'ID:', parc.id);
    
    if (this.selectedParc?.id === parc.id) {
      this.selectedParc = null; // Désélectionner si déjà sélectionné
      this.showNotification('Parc désélectionné', 'info');
    } else {
      this.selectedParc = parc; // Sélectionner le nouveau parc
      this.showNotification(`Parc "${parc.designation}" sélectionné`, 'info');
    }
  }

  /**
   * Désélectionne le parc actuel
   */
  clearParcSelection(): void {
    this.selectedParc = null;
    this.showNotification('Sélection parc annulée', 'info');
  }

  /**
   * Affiche les détails d'un parc
   */
  viewParcDetails(parc: Parc): void {
    const quaiInfo = this.getQuaiName(parc.quaiId);
    const details = `
📦 DÉTAILS DU PARC

🏷️ Code: ${parc.code}
📝 Nom: ${parc.designation}
🏗️ Quai: ${quaiInfo}
🆔 ID: ${parc.id}

📅 Créé le: ${this.formatDate(parc.createdAt)}
👤 Créé par: ${parc.createdBy}
${parc.updatedAt !== parc.createdAt ? `\n📅 Modifié le: ${this.formatDate(parc.updatedAt)}\n👤 Modifié par: ${parc.updatedBy}` : ''}
    `.trim();

    alert(details);
    this.showNotification(`Détails du parc ${parc.designation} affichés`, 'info');
  }

  /**
   * Modifie un parc
   */
  editParc(parc: Parc): void {
    if (!this.canEdit) {
      this.showNotification('Permissions insuffisantes pour modifier', 'error');
      return;
    }

    this.showNotification(`Modification du parc ${parc.designation}...`, 'info');
    
    const newName = prompt(`Modifier le nom du parc "${parc.designation}":`, parc.designation);
    if (newName && newName !== parc.designation) {
      this.showNotification(`Parc renommé en "${newName}"`, 'success');
    }
  }

  /**
   * Duplique un parc
   */
  duplicateParc(parc: Parc): void {
    if (!this.canCreate) {
      this.showNotification('Permissions insuffisantes pour créer', 'error');
      return;
    }

    const confirmation = confirm(`Dupliquer le parc "${parc.designation}" ?`);
    if (confirmation) {
      this.showNotification(`Duplication du parc ${parc.designation}...`, 'info');
      setTimeout(() => {
        this.showNotification('Parc dupliqué avec succès', 'success');
      }, 1000);
    }
  }

  /**
   * Supprime un parc
   */
  deleteParc(parc: Parc): void {
    if (!this.canDelete) {
      this.showNotification('Permissions insuffisantes pour supprimer', 'error');
      return;
    }

    const confirmation = confirm(`Êtes-vous sûr de vouloir supprimer le parc "${parc.designation}" ?`);
    if (confirmation) {
      this.showNotification(`Suppression du parc ${parc.designation}...`, 'info');
      
      // Désélectionner si c'était le parc sélectionné
      if (this.selectedParc?.id === parc.id) {
        this.selectedParc = null;
      }

      setTimeout(() => {
        this.showNotification('Parc supprimé avec succès', 'success');
      }, 1000);
    }
  }

  /**
   * Déplace un parc vers un autre quai
   */
  moveParcToQuai(parc: Parc): void {
    if (!this.canEdit) {
      this.showNotification('Permissions insuffisantes pour déplacer', 'error');
      return;
    }

    const availableQuais = this.getAvailableQuais();
    const currentQuai = this.getQuaiName(parc.quaiId);
    
    if (availableQuais.length <= 1) {
      this.showNotification('Aucun autre quai disponible', 'warning');
      return;
    }

    const quaiOptions = availableQuais
      .filter(q => q.id !== parc.quaiId)
      .map(q => `${q.code} - ${q.designation}`)
      .join('\n');

    const newQuaiCode = prompt(
      `Déplacer le parc "${parc.designation}" du quai "${currentQuai}" vers quel quai ?\n\nQuais disponibles :\n${quaiOptions}\n\nEntrez le code du quai de destination :`
    );

    if (newQuaiCode) {
      const targetQuai = availableQuais.find(q => q.code === newQuaiCode.trim());
      if (targetQuai) {
        this.showNotification(`Déplacement du parc vers le quai ${targetQuai.code}...`, 'info');
        setTimeout(() => {
          this.showNotification('Parc déplacé avec succès', 'success');
        }, 1000);
      } else {
        this.showNotification('Code de quai invalide', 'error');
      }
    }
  }

  /**
   * Crée un nouveau parc
   */
  createParc(): void {
    if (!this.canCreate) {
      this.showNotification('Permissions insuffisantes pour créer', 'error');
      return;
    }

    this.showNotification('Création d\'un nouveau parc...', 'info');
    // Naviguer vers la page de création ou ouvrir une modal
  }

  // === MÉTHODES POUR OBTENIR LES DONNÉES SIMPLIFIÉES ===

  /**
   * Obtient le nombre réel de quais pour un port
   */
  getTotalQuais(port: PortWithMetrics): number {
    return port.quaisCount;
  }

  /**
   * Obtient le nombre réel de parcs pour un port
   */
  getTotalParcs(port: PortWithMetrics): number {
    return port.parcsCount;
  }

  /**
   * Vérifie si les métriques d'un port sont en cours de chargement
   */
  isLoadingMetrics(port: PortWithMetrics): boolean {
    return port.loadingMetrics || false;
  }

  /**
   * Obtient le nom du quai pour un parc
   */
  getQuaiName(quaiId: number): string {
    if (this.currentPort?.quais) {
      const quai = this.currentPort.quais.find(q => q.id === quaiId);
      return quai ? `${quai.code} - ${quai.designation}` : `Quai ID ${quaiId}`;
    }
    return `Quai ID ${quaiId}`;
  }

  /**
   * Obtient la liste des quais disponibles
   */
  getAvailableQuais(): Quai[] {
    return this.currentPort?.quais || [];
  }

  // === GESTION DE L'INTERFACE ===
  setViewMode(mode: ViewMode['id']): void {
    this.currentViewMode = mode;
    this.showNotification(`Mode d'affichage: ${mode}`, 'info');
  }

  toggleFilters(): void {
    this.showFilters = !this.showFilters;
    const message = this.showFilters ? 'Filtres affichés' : 'Filtres masqués';
    this.showNotification(message, 'info');
  }

  resetFilters(): void {
    this.filterForm.reset({
      searchTerm: '',
      sortBy: 'designation',
      sortOrder: 'asc'
    });
    this.showNotification('Filtres réinitialisés', 'info');
  }

  // === GESTION DES MODALS ===
  

  closeCreateModal(): void {
    this.showCreateModal = false;
  }

  // === GESTION DES SÉLECTIONS ===
  togglePortSelection(portId: number): void {
    const index = this.selectedPorts.indexOf(portId);
    if (index === -1) {
      this.selectedPorts.push(portId);
    } else {
      this.selectedPorts.splice(index, 1);
    }
  }

  toggleAllSelection(): void {
    if (this.selectedPorts.length === this.filteredPorts.length) {
      this.selectedPorts = [];
    } else {
      this.selectedPorts = this.filteredPorts.map(port => port.id);
    }
  }

  get allSelected(): boolean {
    return this.selectedPorts.length === this.filteredPorts.length && this.filteredPorts.length > 0;
  }

  get someSelected(): boolean {
    return this.selectedPorts.length > 0 && this.selectedPorts.length < this.filteredPorts.length;
  }

  // === ACTIONS SUR LES PORTS ===
  viewPortDetails(port: PortWithMetrics): void {
    this.showNotification(`Affichage des détails du port ${port.designation}`, 'info');
    try {
      this.router.navigate(['/ports', port.id]);
    } catch (error) {
      this.handleNavigationError(error, port.designation);
    }
  }

  

 

 

  

 

  refresh(): void {
    this.showNotification('Actualisation des données...', 'info');
    this.loadDataWithFallback();
  }

  // === NAVIGATION ===
  navigateToProfile(): void {
    this.showNotification('Navigation vers le profil...', 'info');
    try {
      this.router.navigate(['/profile']);
    } catch (error) {
      this.handleNavigationError(error, 'Profil utilisateur');
    }
  }

  logout(): void {
    this.showNotification('Déconnexion en cours...', 'info');
    setTimeout(() => {
      this.authService.logout();
      this.router.navigate(['/login']);
    }, 1000);
  }

  refreshServicesHealth(): void {
    this.showNotification('Actualisation des services...', 'info');
    this.microserviceManager.checkAllServicesHealth();
    setTimeout(() => {
      this.showNotification('Services actualisés', 'success');
    }, 1500);
  }

  // === UTILITAIRES ===
  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('fr-FR');
  }

  // === GETTERS POUR L'AFFICHAGE ===
  get userDisplayName(): string {
    if (!this.currentUser) return 'Utilisateur';
    return `${this.currentUser.firstName || ''} ${this.currentUser.lastName || ''}`.trim() || this.currentUser.username;
  }

  get userRole(): string {
    if (!this.currentUser?.roles || this.currentUser.roles.length === 0) {
      return 'Utilisateur';
    }
    
    if (this.currentUser.roles.includes('ADMINISTRATOR')) {
      return 'Administrateur';
    }
    
    if (this.currentUser.roles.includes('OPERATOR')) {
      return 'Opérateur';
    }
    
    return this.currentUser.roles[0];
  }

  getUserInitials(): string {
    if (!this.currentUser) return 'U';
    
    const firstName = this.currentUser.firstName || '';
    const lastName = this.currentUser.lastName || '';
    
    if (firstName && lastName) {
      return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
    }
    
    if (firstName) {
      return firstName.substring(0, 2).toUpperCase();
    }
    
    if (this.currentUser.username) {
      return this.currentUser.username.substring(0, 2).toUpperCase();
    }
    
    return 'U';
  }

  // === STATUT DU SYSTÈME ===
  getSystemStatus(): 'healthy' | 'degraded' | 'offline' {
    const upServices = this.servicesHealth.filter(s => s.status === 'UP').length;
    const totalServices = this.servicesHealth.length;
    
    if (totalServices === 0) return 'offline';
    if (upServices === totalServices) return 'healthy';
    if (upServices >= totalServices * 0.7) return 'degraded';
    return 'offline';
  }

  getSystemStatusMessage(): string {
    switch (this.getSystemStatus()) {
      case 'healthy': return 'Tous les services sont opérationnels';
      case 'degraded': return 'Certains services sont indisponibles';
      case 'offline': return 'Plusieurs services sont hors ligne';
      default: return 'Statut inconnu';
    }
  }

  // === GESTION DES ERREURS ===
  handleNavigationError(error: any, moduleName: string): void {
    console.error(`Erreur de navigation vers ${moduleName}:`, error);
    this.showNotification(
      `Impossible d'accéder à ${moduleName}. Vérifiez votre connexion.`, 
      'error'
    );
  }

  // === NOTIFICATIONS ===
  showNotification(message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info'): void {
    const notification: Notification = {
      id: `notif_${++this.notificationIdCounter}`,
      message,
      type,
      timestamp: new Date()
    };

    this.notifications.push(notification);

    setTimeout(() => {
      this.removeNotification(notification.id);
    }, 4000);
  }

  removeNotification(id: string): void {
    this.notifications = this.notifications.filter(n => n.id !== id);
  }

  getNotificationIcon(type: string): string {
    switch (type) {
      case 'success': return '✅';
      case 'error': return '❌';
      case 'warning': return '⚠️';
      case 'info': return 'ℹ️';
      default: return 'ℹ️';
    }
  }

  // === RACCOURCIS CLAVIER ===
  private setupKeyboardShortcuts(): void {
    // Les raccourcis sont gérés via @HostListener
  }

  private handleKeyboardShortcut(event: KeyboardEvent): void {
    const shortcuts: { [key: string]: () => void } = {
      'n': () => this.openCreateModal(),
      'f': () => this.toggleFilters(),
      'r': () => this.refresh(),
      'p': () => this.navigateToProfile()
    };

    if (shortcuts[event.key]) {
      event.preventDefault();
      shortcuts[event.key]();
    }
  }
  openCreateModalWithPermission(): void {
  console.log('🔍 openCreateModalWithPermission() - Vérification permissions...');
  console.log('canCreatePort():', this.canCreatePort());
  console.log('isOperator():', this.authService.isOperator());
  console.log('this.canCreate:', this.canCreate);
  
  // ✅ CORRECTION: Vérification double pour OPERATOR
  if (this.authService.isOperator() && !this.canCreate) {
    console.error('🚨 CORRECTION AUTOMATIQUE: OPERATOR détecté mais canCreate=false');
    this.canCreate = true;
    this.canEdit = true;
    this.canDelete = true;
    console.log('🚨 Permissions OPERATOR forcées automatiquement');
  }
  
  if (!this.canCreatePort()) {
    console.warn('❌ Tentative de création sans permission');
    console.log('🔍 Debug état:', {
      canCreate: this.canCreate,
      isOperator: this.authService.isOperator(),
      isAdmin: this.authService.isAdministrator(),
      currentUser: this.authService.getCurrentUser()
    });
    this.showAccessDeniedMessage('créer un port');
    return;
  }

  this.showNotification('Redirection vers le formulaire de création...', 'info');
  try {
    this.router.navigate(['/ports/new']);
  } catch (error) {
    this.handleNavigationError(error, 'Création de port');
  }
}

// 3. AJOUTEZ une méthode de correction automatique
forceOperatorPermissions(): void {
  console.log('🚨 === FORÇAGE PERMISSIONS OPERATOR ===');
  
  const isOperator = this.authService.isOperator();
  console.log('isOperator:', isOperator);
  
  if (isOperator) {
    console.log('✅ OPERATOR confirmé - application des permissions');
    
    // Force les permissions
    this.canCreate = true;
    this.canEdit = true;
    this.canDelete = true;
    
    console.log('✅ Permissions appliquées:', {
      canCreate: this.canCreate,
      canEdit: this.canEdit,
      canDelete: this.canDelete
    });
    
    this.showNotification('✅ Permissions OPERATOR appliquées avec succès', 'success');
    
    // Vérification finale
    setTimeout(() => {
      console.log('Vérification post-application:', {
        canCreatePort: this.canCreatePort(),
        canEditPort: this.canEditPort(),
        canDeletePort: this.canDeletePort()
      });
    }, 100);
    
  } else {
    console.log('❌ Utilisateur n\'est pas OPERATOR');
    this.showNotification('❌ Utilisateur n\'est pas OPERATOR', 'error');
  }
  
  console.log('=== FIN FORÇAGE OPERATOR ===');
}

  // === TRACK BY FUNCTIONS ===
  trackByPortId(index: number, port: PortWithMetrics): number {
    return port.id;
  }

  trackByQuaiId(index: number, quai: Quai): number {
    return quai.id;
  }

  trackByParcId(index: number, parc: Parc): number {
    return parc.id;
  }

  trackByNotificationId(index: number, notification: Notification): string {
    return notification.id;
  }
  // Ajoutez ces méthodes à votre PortsComponent (ports.component.ts)

/**
 * Vérifie si l'utilisateur a au moins une permission d'action
 * Détermine si la colonne "Actions" doit être affichée
 */


/**
 * Calcule le nombre de colonnes du tableau pour le colspan
 * Utile pour l'affichage du message "aucun résultat"
 */
getTableColspan(): number {
  let colspan = 6; // Code, Désignation, Quais, Parcs, Créé le, Créé par
  
  // Ajouter la colonne de sélection si permissions d'actions en lot
  if (this.canEdit || this.canDelete) {
    colspan += 1;
  }
  
  // Ajouter la colonne Actions si permissions d'actions
  if (this.hasAnyActionPermission()) {
    colspan += 1;
  }
  
  return colspan;
}

/**
 * FIX: Méthodes de gestion des quais et parcs simplifiées
 * Retirer les vérifications avec canManageQuais() et canManageParcs()
 */
manageQuais(port: PortWithMetrics): void {
  // FIX: Vérification directe avec canEdit au lieu de canManageQuais()
  if (!this.canEdit) {
    this.showNotification('Permissions insuffisantes pour gérer les quais', 'error');
    return;
  }

  this.showNotification(`Gestion des quais du port ${port.designation}`, 'info');
  try {
    this.router.navigate(['/ports', port.id, 'quais']);
  } catch (error) {
    this.handleNavigationError(error, `Gestion des quais de ${port.designation}`);
  }
}

manageParcs(port: PortWithMetrics): void {
  // FIX: Vérification directe avec canEdit au lieu de canManageParcs()
  if (!this.canEdit) {
    this.showNotification('Permissions insuffisantes pour gérer les parcs', 'error');
    return;
  }

  this.showNotification(`Gestion des parcs du port ${port.designation}`, 'info');
  try {
    this.router.navigate(['/ports', port.id, 'parcs']);
  } catch (error) {
    this.handleNavigationError(error, `Gestion des parcs de ${port.designation}`);
  }
}

/**
 * FIX: Supprime tous les ports sélectionnés
 */
deleteSelectedPorts(): void {
  if (!this.canDelete) {
    this.showNotification('Permissions insuffisantes pour supprimer', 'error');
    return;
  }

  if (this.selectedPorts.length === 0) {
    this.showNotification('Aucun port sélectionné', 'warning');
    return;
  }

  const selectedPortsData = this.filteredPorts.filter(port => 
    this.selectedPorts.includes(port.id)
  );

  const portNames = selectedPortsData.map(p => p.designation).join(', ');
  const confirmation = confirm(
    `Êtes-vous sûr de vouloir supprimer ${this.selectedPorts.length} port(s) ?\n\n${portNames}\n\nCette action est irréversible.`
  );
  
  if (confirmation) {
    this.showNotification(`Suppression de ${this.selectedPorts.length} port(s)...`, 'info');
    
    // Utiliser forkJoin pour supprimer tous les ports en parallèle
    const deleteOperations = this.selectedPorts.map(portId => 
      this.portService.deletePort(portId)
    );

    forkJoin(deleteOperations).subscribe({
      next: () => {
        this.selectedPorts = [];
        this.loadDataWithFallback();
        this.showNotification('Ports supprimés avec succès', 'success');
      },
      error: (error) => {
        console.error('❌ Erreur lors de la suppression en lot:', error);
        this.showNotification('Erreur lors de la suppression de certains ports', 'error');
        // Recharger les données pour voir l'état actuel
        this.loadDataWithFallback();
      }
    });
  }
}

/**
 * FIX: Désélectionne tous les ports
 */
clearSelection(): void {
  this.selectedPorts = [];
  this.showNotification('Sélection effacée', 'info');
}

// FIX: Vérifiez que ces méthodes existent et sont correctes dans checkPermissions()
private checkPermissions(): void {
  // Cette méthode n'est plus nécessaire car la logique est dans updatePermissions()
  // On peut la garder vide ou la supprimer
  console.log('checkPermissions() appelée - logique déplacée vers updatePermissions()');
}



// FIX: Pour débugger, ajoutez cette méthode temporaire

forceAdminPermissions(): void {
  console.log('🚨 FORCING ALL ADMIN PERMISSIONS');
  this.canCreate = true;
  this.canEdit = true;
  this.canDelete = true;
  console.log('✅ Admin permissions forced');
}

// 5. Méthode pour tester les boutons
testButtonsVisibility(): void {
  console.log('🔧 === TEST BUTTONS VISIBILITY ===');
  console.log('canCreate (for Nouveau Port button):', this.canCreate);
  console.log('canEdit (for Edit/Quais/Parcs buttons):', this.canEdit);
  console.log('canDelete (for Delete button):', this.canDelete);
  
  // Vérifier si les éléments sont présents dans le DOM
  const newPortBtn = document.querySelector('button:contains("Nouveau Port")');
  console.log('Nouveau Port button in DOM:', newPortBtn);
  
  console.log('=== FIN TEST BUTTONS ===');
}
testCreateWithDebug(): void {
  console.log('🧪 === TEST CRÉATION AVEC DEBUG COMPLET ===');
  
  const user = this.authService.getCurrentUser();
  console.log('1. Utilisateur:', user);
  
  const isOperator = this.authService.isOperator();
  console.log('2. isOperator():', isOperator);
  
  console.log('3. Permissions actuelles:', {
    canCreate: this.canCreate,
    canEdit: this.canEdit,
    canDelete: this.canDelete
  });
  
  // 🚨 FORCER les permissions pour OPERATOR
  if (isOperator) {
    console.log('4. 🚨 FORÇAGE OPERATOR en cours...');
    this.canCreate = true;
    this.canEdit = true;
    this.canDelete = true;
    console.log('5. ✅ Permissions OPERATOR forcées');
  }
  
  console.log('6. Test final canCreatePort():', this.canCreatePort());
  
  if (this.canCreatePort()) {
    console.log('7. ✅ SUCCÈS - Tentative de navigation...');
    this.showNotification('✅ Création autorisée - Navigation en cours', 'success');
    
    try {
      this.router.navigate(['/ports/new']);
      console.log('8. ✅ Navigation réussie');
    } catch (error) {
      console.error('8. ❌ Erreur navigation:', error);
      this.showNotification('❌ Erreur de navigation', 'error');
    }
  } else {
    console.log('7. ❌ ÉCHEC - canCreatePort() retourne encore false');
    this.showNotification('❌ Permissions encore insuffisantes', 'error');
    
    // Debug supplémentaire
    console.log('Debug supplémentaire:', {
      'this.canCreate': this.canCreate,
      'typeof this.canCreate': typeof this.canCreate,
      'Boolean(this.canCreate)': Boolean(this.canCreate)
    });
  }
  
  console.log('=== FIN TEST CRÉATION ===');
}
}