import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { AuthService } from '../../../auth/services/auth.service';
import { ProfileService } from '../../../auth/services/profile.service'; // Ajout
import { UserProfile } from '../../../auth/models/user-profile.model';
import { SecureImageDirective } from '../../../shared/directives/secure-image.directive'; // Ajout

interface NavigationItem {
  id: string;
  label: string;
  icon: string;
  route: string;
  isActive?: boolean;
  isVisible?: boolean;
  permissions?: string[];
  description?: string;
  category?: 'public' | 'business' | 'admin';
  children?: NavigationItem[];
  priority?: number;
}

@Component({
  selector: 'app-navigation-bar',
  standalone: true,
  imports: [CommonModule, RouterModule, SecureImageDirective], // Ajout de SecureImageDirective
  templateUrl: './navigation-bar.component.html',
  styleUrls: ['./navigation-bar.component.scss']
})
export class NavigationBarComponent implements OnInit, OnDestroy {
  currentUser: UserProfile | null = null;
  isLoggedIn = false;
  currentRoute = '';
  showVisiteMaritimeSubmenu = false;
  profilePicture: string | null = null; // Ajout pour stocker l'URL de la photo
  imageLoaded = false; // État de chargement de l'image
  imageLoadError = false; // État d'erreur de l'image
  
  private destroy$ = new Subject<void>();

  navigationItems: NavigationItem[] = [
    // ÉLÉMENTS PUBLICS
    {
      id: 'home',
      label: 'Accueil',
      icon: 'nav-icon-home',
      route: '/home',
      category: 'public',
      description: 'Page d\'accueil',
      priority: 1
    },
    // ÉLÉMENTS MÉTIER
    {
      id: 'dashboard',
      label: 'Tableau de Bord',
      icon: 'nav-icon-dashboard',
      route: '/dashboard',
      category: 'business',
      permissions: ['OPERATOR'],
      description: 'Vue d\'ensemble des opérations portuaires',
      priority: 1
    },
    {
      id: 'visite-maritime',
      label: 'Visites',
      icon: 'nav-icon-ship',
      route: '/visite-maritime',
      category: 'business',
      permissions: ['OPERATOR'],
      description: 'Gestion des visites maritimes',
      priority: 2,
      children: [
        {
          id: 'creer-ad',
          label: 'Créer AD',
          icon: 'nav-icon-add',
          route: '/visite-maritime/creer-ad',
          category: 'business',
          permissions: ['OPERATOR'],
          description: 'Créer une Autorisation de Départ'
        },
        {
          id: 'consulter-visites',
          label: 'Consulter',
          icon: 'nav-icon-view',
          route: '/visite-maritime/consulter',
          category: 'business',
          permissions: ['OPERATOR'],
          description: 'Consulter les visites maritimes'
        },
        {
          id: 'declaration-marchandise',
          label: 'Déclarations',
          icon: 'nav-icon-document',
          route: '/visite-maritime/declaration',
          category: 'business',
          permissions: ['OPERATOR'],
          description: 'Déclarations de marchandises'
        }
      ]
    },
    {
      id: 'ports',
      label: 'Ports',
      icon: 'nav-icon-port',
      route: '/ports',
      category: 'business',
      permissions: ['OPERATOR'],
      description: 'Gestion des ports',
      priority: 3
    },
    {
      id: 'terminals',
      label: 'Terminaux',
      icon: 'nav-icon-terminal',
      route: '/terminals',
      category: 'business',
      permissions: ['OPERATOR'],
      description: 'Gestion des terminaux',
      priority: 4
    },
    {
      id: 'navires',
      label: 'Navires',
      icon: 'nav-icon-vessel',
      route: '/vessels',
      category: 'business',
      permissions: ['OPERATOR'],
      description: 'Gestion des navires',
      priority: 5
    },
    {
      id: 'agent-maritime',
      label: 'Agents Maritimes',
      icon: 'nav-icon-agent',
      route: '/agent-maritime',
      category: 'business',
      permissions: ['OPERATOR'],
      description: 'Gestion des agents maritimes',
      priority: 6
    },
    {
      id: 'cargo-types',
      label: 'Cargaisons',
      icon: 'nav-icon-cargo',
      route: '/cargo-types',
      category: 'business',
      permissions: ['OPERATOR'],
      description: 'Types de cargaison',
      priority: 7
    },
    // ÉLÉMENTS ADMIN
    {
      id: 'admin-users',
      label: 'Gérer utilisateurs',
      icon: 'nav-icon-users',
      route: '/admin/users',
      category: 'admin',
      permissions: ['ADMINISTRATOR'],
      description: 'Gestion des utilisateurs',
      priority: 1
    },
    {
      id: 'admin-users-create',
      label: 'Créer utilisateur',
      icon: 'nav-icon-user-add',
      route: '/admin/users/create',
      category: 'admin',
      permissions: ['ADMINISTRATOR'],
      description: 'Créer un nouvel utilisateur',
      priority: 2
    },
    {
      id: 'admin-statistics',
      label: 'Statistiques',
      icon: 'nav-icon-stats',
      route: '/admin/statistics',
      category: 'admin',
      permissions: ['ADMINISTRATOR'],
      description: 'Statistiques avancées',
      priority: 3
    }
  ];

  constructor(
    private authService: AuthService,
    private profileService: ProfileService, // Ajout
    private router: Router,
    private activatedRoute: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.checkAuthStatus();
    this.loadProfilePicture(); // Charger la photo de profil
    this.updateActiveRoute();
    
    this.router.events.pipe(takeUntil(this.destroy$)).subscribe(() => {
      this.updateActiveRoute();
      this.updateSubmenuVisibility();
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private checkAuthStatus(): void {
    this.isLoggedIn = this.authService.isLoggedIn();
    
    if (this.isLoggedIn) {
      this.authService.currentUser$
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (user) => {
            this.currentUser = user;
            this.updateNavigationPermissions();
          },
          error: (error) => {
            console.error('Erreur lors du chargement du profil:', error);
          }
        });
    } else {
      this.currentUser = null;
      this.profilePicture = null; // Réinitialiser la photo si déconnecté
      this.updateNavigationPermissions();
    }
  }

  private loadProfilePicture(): void {
    if (this.isLoggedIn) {
      this.profileService.getProfilePicture().subscribe({
        next: (pictureUrl: string) => {
          this.profilePicture = pictureUrl || null;
          console.log('✅ Photo de profil chargée:', this.profilePicture);
          this.imageLoadError = false;
          this.imageLoaded = !!pictureUrl;
        },
        error: (error: any) => {
          console.log('Aucune photo de profil trouvée:', error);
          this.profilePicture = null;
          this.imageLoadError = true;
          this.imageLoaded = false;
        }
      });
    }
  }

  private updateNavigationPermissions(): void {
    this.navigationItems = this.updateItemVisibility(this.navigationItems);
  }

  private updateItemVisibility(items: NavigationItem[]): NavigationItem[] {
    return items.map(item => {
      const updatedItem = {
        ...item,
        isVisible: this.canAccessRoute(item)
      };
      
      if (item.children) {
        updatedItem.children = this.updateItemVisibility(item.children);
      }
      
      return updatedItem;
    });
  }

  private canAccessRoute(item: NavigationItem): boolean {
    if (item.category === 'public' || !item.permissions || item.permissions.length === 0) {
      return true;
    }

    if (!this.isLoggedIn || !this.currentUser) {
      return false;
    }

    if (this.authService.isAdministrator()) {
      return item.category === 'admin' && item.permissions.includes('ADMINISTRATOR');
    }

    if (this.authService.isOperator()) {
      return item.category === 'business' && item.permissions.includes('OPERATOR');
    }

    return false;
  }

  private updateActiveRoute(): void {
    this.currentRoute = this.router.url;
    this.navigationItems = this.updateActiveState(this.navigationItems);
  }

  private updateActiveState(items: NavigationItem[]): NavigationItem[] {
    return items.map(item => {
      const updatedItem = {
        ...item,
        isActive: this.currentRoute.startsWith(item.route)
      };
      
      if (item.children) {
        updatedItem.children = this.updateActiveState(item.children);
        if (updatedItem.children.some(child => child.isActive)) {
          updatedItem.isActive = true;
        }
      }
      
      return updatedItem;
    });
  }

  private updateSubmenuVisibility(): void {
    const visiteMaritimeItem = this.navigationItems.find(item => item.id === 'visite-maritime');
    this.showVisiteMaritimeSubmenu = visiteMaritimeItem?.isActive || false;
  }

  get publicItems(): NavigationItem[] {
    return this.navigationItems
      .filter(item => item.category === 'public' && item.isVisible)
      .sort((a, b) => (a.priority || 0) - (b.priority || 0));
  }

  get businessItems(): NavigationItem[] {
    return this.navigationItems
      .filter(item => item.category === 'business' && item.isVisible)
      .sort((a, b) => (a.priority || 0) - (b.priority || 0));
  }

  get adminItems(): NavigationItem[] {
    return this.navigationItems
      .filter(item => item.category === 'admin' && item.isVisible)
      .sort((a, b) => (a.priority || 0) - (b.priority || 0));
  }

  get visibleItems(): NavigationItem[] {
    return this.navigationItems.filter(item => item.isVisible);
  }

  navigateTo(route: string): void {
    console.log(`🧭 Navigation vers: ${route}`);
    this.router.navigate([route]);
  }

  navigateToDashboard(): void {
    this.navigateTo('/dashboard');
  }

  toggleVisiteMaritimeSubmenu(): void {
    this.showVisiteMaritimeSubmenu = !this.showVisiteMaritimeSubmenu;
  }

  navigateToProfile(): void {
    this.router.navigate(['/profile']);
  }

  logout(): void {
    this.authService.logout();
  }

  get userDisplayName(): string {
    if (!this.currentUser) return 'Utilisateur';
    return `${this.currentUser.firstName || ''} ${this.currentUser.lastName || ''}`.trim() 
           || this.currentUser.username || 'Utilisateur';
  }

  get userInitials(): string {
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

  get userRole(): string {
    if (this.authService.isAdministrator()) {
      return 'Administrateur';
    }
    
    if (this.authService.isOperator()) {
      return 'Opérateur';
    }
    
    return 'Utilisateur';
  }

  get userRoleColor(): string {
    if (this.authService.isAdministrator()) {
      return '#f59e0b';
    }
    
    if (this.authService.isOperator()) {
      return '#2563eb';
    }
    
    return '#6b7280';
  }

  get isDashboardAvailable(): boolean {
    const dashboardItem = this.navigationItems.find(item => item.id === 'dashboard');
    return dashboardItem?.isVisible || false;
  }

  get isOnDashboard(): boolean {
    return this.currentRoute.startsWith('/dashboard');
  }

  onLogoError(event: any): void {
    const logoImage = event.target;
    const logoFallback = logoImage.parentElement.querySelector('.logo-fallback');
    
    if (logoImage && logoFallback) {
      logoImage.style.display = 'none';
      logoFallback.style.display = 'flex';
    }
  }

  onImageError(event: any, itemId: string): void {
    const imgElement = event.target;
    imgElement.src = '/assets/default-icon.png';
    console.warn(`Image for ${itemId} failed to load, using default icon.`);
  }

  // Gestion des erreurs de chargement de la photo de profil
  onProfileImageError(): void {
    console.log('❌ Erreur de chargement de la photo de profil');
    this.imageLoadError = true;
    this.imageLoaded = false;
  }

  // Gestion du succès du chargement de la photo de profil
  onProfileImageLoad(): void {
    console.log('✅ Photo de profil chargée avec succès');
    this.imageLoadError = false;
    this.imageLoaded = true;
  }

  // Vérifier si la photo de profil est valide
  hasValidProfilePicture(): boolean {
    return !!(this.profilePicture && this.profilePicture.trim() !== '' && !this.imageLoadError);
  }

  isCurrentUserAdmin(): boolean {
    return this.authService.isAdministrator();
  }

  isCurrentUserOperator(): boolean {
    return this.authService.isOperator();
  }

  hasChildren(item: NavigationItem): boolean {
    return !!(item.children && item.children.length > 0);
  }

  getVisibleChildren(item: NavigationItem): NavigationItem[] {
    return item.children?.filter(child => child.isVisible) || [];
  }

  getQuickAccessItems(): NavigationItem[] {
    const quickItems = [
      this.navigationItems.find(item => item.id === 'dashboard'),
      this.navigationItems.find(item => item.id === 'visite-maritime'),
      this.navigationItems.find(item => item.id === 'ports'),
      this.navigationItems.find(item => item.id === 'terminals')
    ].filter(item => item && item.isVisible) as NavigationItem[];
    
    return quickItems;
  }

  getDashboardIconClass(): string {
    const baseClass = 'nav-icon-dashboard';
    if (this.isOnDashboard) {
      return `${baseClass} active-dashboard`;
    }
    return baseClass;
  }
}