// src/app/features/cargo-types/components/cargo-type-detail/cargo-type-detail.component.ts

import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';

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
  selector: 'app-cargo-type-detail',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './cargo-type-detail.component.html',
  styleUrls: ['./cargo-type-detail.component.scss']
})
export class CargoTypeDetailComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  
  // Données
  cargoType: CargoType | null = null;
  cargoTypeId: number | null = null;
  
  // États
  loading = false;
  error: string | null = null;
  
  // Permissions
  canEdit = false;
  canDelete = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private cargoTypeService: CargoTypeService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.checkAuthStatus();
    this.loadCargoTypeFromRoute();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // === CHARGEMENT DES DONNÉES ===

  /**
   * Vérification du statut d'authentification
   */
  private checkAuthStatus(): void {
    console.log('🔍 === DEBUT VERIFICATION AUTH STATUS DETAIL ===');
    
    const isLoggedIn = this.authService.isLoggedIn();
    console.log('Is logged in:', isLoggedIn);
    
    if (isLoggedIn) {
      // Essayer d'abord getCurrentUser() de manière synchrone
      try {
        const syncUser = this.authService.getCurrentUser();
        console.log('Sync user from getCurrentUser():', syncUser);
        
        if (syncUser) {
          this.checkUserPermissions(syncUser);
        }
      } catch (error) {
        console.log('Erreur lors de getCurrentUser() synchrone:', error);
      }
      
      // Puis essayer getCurrentUserProfile() de manière asynchrone
      this.authService.getCurrentUserProfile().subscribe({
        next: (user) => {
          console.log('✅ Utilisateur chargé dans detail:', user);
          this.checkUserPermissions(user);
        },
        error: (error) => {
          console.error('❌ Erreur lors du chargement du profil:', error);
          // En cas d'erreur, utiliser les méthodes de fallback du service auth
          this.setFallbackPermissions();
        }
      });
    } else {
      console.log('ℹ️ Utilisateur non connecté');
      this.canEdit = false;
      this.canDelete = false;
    }
    
    console.log('=== FIN VERIFICATION AUTH STATUS DETAIL ===');
  }

  private loadCargoTypeFromRoute(): void {
    this.route.params.pipe(takeUntil(this.destroy$)).subscribe(params => {
      const id = Number(params['id']);
      if (id && !isNaN(id)) {
        this.cargoTypeId = id;
        this.loadCargoType(id);
      } else {
        this.error = 'ID de type de cargaison invalide';
      }
    });
  }

  private loadCargoType(id: number): void {
    this.loading = true;
    this.error = null;
    
    this.cargoTypeService.getCargoTypeById(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (cargoType) => {
          this.cargoType = cargoType;
          this.loading = false;
        },
        error: (error) => {
          this.error = 'Type de cargaison non trouvé';
          this.loading = false;
          console.error('Erreur:', error);
        }
      });
  }

  // === ACTIONS ===

  onEdit(): void {
    if (!this.canEdit || !this.cargoType) {
      alert('Vous n\'avez pas les permissions pour modifier ce type de cargaison');
      return;
    }
    
    this.router.navigate(['/cargo-types/edit', this.cargoType.id]);
  }

  onDelete(): void {
    if (!this.canDelete || !this.cargoType) {
      alert('Vous n\'avez pas les permissions pour supprimer ce type de cargaison');
      return;
    }

    const confirmMessage = `Êtes-vous sûr de vouloir supprimer le type "${this.cargoType.designation}" ?\n\nCette action est irréversible.`;
    
    if (confirm(confirmMessage)) {
      this.cargoTypeService.deleteCargoType(this.cargoType.id)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            alert('Type de cargaison supprimé avec succès');
            this.router.navigate(['/cargo-types']);
          },
          error: (error) => {
            this.error = 'Erreur lors de la suppression';
            console.error('Erreur:', error);
          }
        });
    }
  }

  onRefresh(): void {
    if (this.cargoTypeId) {
      this.loadCargoType(this.cargoTypeId);
    }
  }

  onGoBack(): void {
    this.router.navigate(['/cargo-types']);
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
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  getRelativeTime(date: string): string {
    const now = new Date();
    const past = new Date(date);
    const diffMs = now.getTime() - past.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      if (diffHours === 0) {
        const diffMinutes = Math.floor(diffMs / (1000 * 60));
        return `Il y a ${diffMinutes} minute(s)`;
      }
      return `Il y a ${diffHours} heure(s)`;
    } else if (diffDays === 1) {
      return 'Il y a 1 jour';
    } else if (diffDays < 7) {
      return `Il y a ${diffDays} jours`;
    } else if (diffDays < 30) {
      const diffWeeks = Math.floor(diffDays / 7);
      return `Il y a ${diffWeeks} semaine(s)`;
    } else {
      const diffMonths = Math.floor(diffDays / 30);
      return `Il y a ${diffMonths} mois`;
    }
  }

  // === PERMISSIONS ===

  private checkUserPermissions(user?: UserProfile): void {
    console.log('🔍 === VÉRIFICATION PERMISSIONS CARGO-TYPE DETAIL ===');
    
    try {
      const currentUser = user || this.authService.getCurrentUser();
      console.log('Current user object:', currentUser);
      
      if (currentUser) {
        console.log('User properties:', Object.keys(currentUser));
        
        let isAdministrator = false;
        let roleFound = false;
        
        // Méthode 1: Vérifier la propriété 'role' (string unique)
       if ((currentUser as any).role) {
  const userRole = (currentUser as any).role;
  console.log('Role found:', userRole);
  isAdministrator = userRole === 'ADMINISTRATOR';
  roleFound = true;
}

        
        console.log('Role detection results:', {
          roleFound,
          isAdministrator
        });
        
        if (roleFound) {
          // ADMINISTRATOR : peut modifier et supprimer
          // OPERATOR : peut seulement consulter
          this.canEdit = isAdministrator;
          this.canDelete = isAdministrator;
        } else {
          console.log('⚠️ Aucun rôle trouvé - essai des méthodes de fallback');
          this.setFallbackPermissions();
        }
        
      } else {
        console.log('⚠️ Pas d\'utilisateur ou de rôles - permissions par défaut');
        this.canEdit = false;
        this.canDelete = false;
      }
    } catch (error) {
      console.error('🔧 Erreur vérification permissions:', error);
      this.setFallbackPermissions();
    }
    
    console.log('📋 Permissions finales:', {
      canEdit: this.canEdit,
      canDelete: this.canDelete
    });
    console.log('=======================================');
  }

  /**
   * Permissions de fallback utilisant les méthodes du service d'authentification
   */
  private setFallbackPermissions(): void {
    console.log('🔧 Utilisation des méthodes de fallback du service auth');
    
    try {
      // Utiliser les méthodes du service d'authentification comme fallback
      const isAdmin = this.authService.isAdministrator();
      
      console.log('Fallback permissions from AuthService:', {
        isAdministrator: isAdmin
      });
      
      this.canEdit = isAdmin;
      this.canDelete = isAdmin;
      
      console.log('✅ Permissions de fallback appliquées');
      
    } catch (fallbackError) {
      console.error('❌ Erreur lors des permissions de fallback:', fallbackError);
      // En dernier recours, permissions temporaires pour développement
      this.canEdit = true;
      this.canDelete = true;
      console.log('🚨 Permissions temporaires de développement appliquées');
    }
  }

  // === EXPORT ===

  exportCargoTypeInfo(): void {
    if (!this.cargoType) return;

    const data = [
      ['Propriété', 'Valeur'],
      ['Code', this.cargoType.code],
      ['Désignation', this.cargoType.designation],
      ['Description', this.cargoType.description || 'Aucune'],
      ['Créé par', this.cargoType.createdBy],
      ['Créé le', this.formatDate(this.cargoType.createdAt)],
      ['Modifié par', this.cargoType.updatedBy || 'N/A'],
      ['Modifié le', this.cargoType.updatedAt ? this.formatDate(this.cargoType.updatedAt) : 'N/A']
    ];

    const csvContent = data
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `cargo-type-${this.cargoType.code}-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  }
}