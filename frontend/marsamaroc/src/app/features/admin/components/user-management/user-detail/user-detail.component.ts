// user-detail.component.ts - CORRECTIONS

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { SecureImageDirective } from '../../../../../shared/directives/secure-image.directive';
import { AuthService } from '../../../../../auth/services/auth.service';
import { UserManagementService } from '../../../services/user-management.service';
import { UserProfileWithTerminal } from '../../../../../auth/models/user-profile.model';
import { isHttpError, extractErrorMessage } from '../../../../../shared/types/error.types';

@Component({
  selector: 'app-user-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, SecureImageDirective],
  template: `
    <div class="user-detail-container">
      <div class="detail-header">
        <div class="header-actions">
          <button class="btn btn-secondary" (click)="goBack()">
            ← Retour à la liste
          </button>
        </div>
        <h1 *ngIf="user">{{ user.firstName }} {{ user.lastName }}</h1>
        <p>Informations détaillées de l'utilisateur</p>
      </div>

      <!-- Loading State -->
      <div class="loading-container" *ngIf="loading">
        <div class="loading-spinner"></div>
        <p>Chargement des informations...</p>
      </div>

      <!-- Error State -->
      <div class="error-container" *ngIf="error && !loading">
        <div class="error-message">
          <span class="error-icon">⚠️</span>
          <p>{{ error }}</p>
          <button class="btn btn-secondary" (click)="loadUser()">
            Réessayer
          </button>
        </div>
      </div>

      <!-- User Details -->
      <div class="user-details" *ngIf="user && !loading && !error">
        <!-- Profile Card -->
        <div class="detail-card profile-card">
          <div class="card-header">
            <div class="user-avatar">
              <!-- Image sécurisée avec directive personnalisée -->
              <img 
                *ngIf="hasValidProfilePicture()" 
                [appSecureImage]="user.profilePictureUrl!"
                [alt]="user.firstName + ' ' + user.lastName"
                class="avatar-image"
                (error)="onImageError()"
                (load)="onImageLoad()"
              >
              <!-- Initiales affichées si pas d'image valide OU erreur de chargement -->
              <span 
                *ngIf="!hasValidProfilePicture()" 
                class="avatar-initials"
              >
                {{ getUserInitials(user) }}
              </span>
            </div>
            <div class="user-info">
              <h2>{{ user.firstName }} {{ user.lastName }}</h2>
              <p class="username">{{ user.username }}</p>
              <div class="status-badges">
                <span class="status-badge" [ngClass]="getStatusClass(user.enabled)">
                  {{ user.enabled ? 'Actif' : 'Inactif' }}
                </span>
                <span class="role-badge" [ngClass]="getRoleClass(user.roles)">
                  {{ getRoleDisplayName(user.roles) }}
                </span>
              </div>
            </div>
          </div>
          
          <!-- Rest of template remains the same... -->
          <div class="card-actions">
            <button 
              class="btn btn-primary" 
              [routerLink]="['/admin/users', user.id, 'edit']"
            >
              ✏️ Modifier
            </button>
            <button 
              class="btn" 
              [ngClass]="user.enabled ? 'btn-warning' : 'btn-success'"
              (click)="toggleUserStatus()"
            >
              {{ user.enabled ? '⏸️ Désactiver' : '▶️ Activer' }}
            </button>
            <button 
              class="btn btn-danger" 
              (click)="confirmDelete()"
              [disabled]="isCurrentUser"
            >
              🗑️ Supprimer
            </button>
          </div>
        </div>

        <!-- Rest of the template remains unchanged... -->
        <!-- Contact Information -->
        <div class="detail-card">
          <div class="card-title">
            <h3>📧 Informations de Contact</h3>
          </div>
          <div class="info-grid">
            <div class="info-item">
              <label>Email</label>
              <div class="info-value">
                <a [href]="'mailto:' + user.email">{{ user.email }}</a>
                <span class="verification-badge" [ngClass]="user.emailVerified ? 'verified' : 'unverified'">
                  {{ user.emailVerified ? '✓ Vérifié' : '⚠️ Non vérifié' }}
                </span>
              </div>
            </div>
            <div class="info-item">
              <label>Téléphone</label>
              <div class="info-value">
                <a [href]="'tel:' + getUserPhone(user)">{{ getUserPhone(user) || 'Non renseigné' }}</a>
              </div>
            </div>
          </div>
        </div>

        <!-- Role & Permissions -->
        <div class="detail-card">
          <div class="card-title">
            <h3>🔑 Rôles et Permissions</h3>
          </div>
          <div class="info-grid">
            <div class="info-item">
              <label>Rôle principal</label>
              <div class="info-value">
                <span class="role-badge large" [ngClass]="getRoleClass(user.roles)">
                  {{ getRoleDisplayName(user.roles) }}
                </span>
              </div>
            </div>
            <div class="info-item">
              <label>Permissions</label>
              <div class="info-value">
                <div class="permissions-list">
                  <span class="permission-item" *ngFor="let permission of getUserPermissions(user)">
                    {{ permission }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Terminal Assignment -->
        <div class="detail-card">
          <div class="card-title">
            <h3>🚢 Assignation Terminal</h3>
          </div>
          <div class="terminal-assignment" *ngIf="user.assignedTerminal; else noTerminal">
            <div class="terminal-info">
              <h4>{{ user.assignedTerminal.code }} - {{ user.assignedTerminal.designation }}</h4>
              <p>Port: {{ user.assignedTerminal.port?.code || 'N/A' }} - {{ user.assignedTerminal.port?.designation || 'Non assigné' }}</p>
            </div>
            <div class="terminal-actions">
              <button class="btn btn-warning" (click)="unassignTerminal()">
                🔗 Désassigner
              </button>
            </div>
          </div>
          <ng-template #noTerminal>
            <div class="no-terminal">
              <p>Aucun terminal assigné</p>
              <button class="btn btn-primary" (click)="assignTerminal()">
                🔗 Assigner un terminal
              </button>
            </div>
          </ng-template>
        </div>

        <!-- Account Information -->
        <div class="detail-card">
          <div class="card-title">
            <h3>📅 Informations du Compte</h3>
          </div>
          <div class="info-grid">
            <div class="info-item">
              <label>Date de création</label>
              <div class="info-value">{{ formatDate(user.createdTimestamp) }}</div>
            </div>
            <div class="info-item">
              <label>ID utilisateur</label>
              <div class="info-value">
                <code>{{ user.id }}</code>
              </div>
            </div>
            <div class="info-item">
              <label>Statut du compte</label>
              <div class="info-value">
                <span class="status-badge" [ngClass]="getStatusClass(user.enabled)">
                  {{ user.enabled ? 'Compte actif' : 'Compte désactivé' }}
                </span>
              </div>
            </div>
            <div class="info-item" *ngIf="user.attributes">
              <label>Dernière connexion</label>
              <div class="info-value">
                {{ getLastLoginDate(user) || 'Jamais connecté' }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Delete Confirmation Modal -->
      <div class="modal-overlay" *ngIf="showDeleteModal" (click)="cancelDelete()">
        <div class="modal-content" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>⚠️ Confirmer la suppression</h3>
          </div>
          <div class="modal-body">
            <p>Êtes-vous sûr de vouloir supprimer l'utilisateur 
              <strong>{{ user?.firstName }} {{ user?.lastName }}</strong> ?
            </p>
            <div class="warning-box">
              <p><strong>⚠️ Attention :</strong></p>
              <ul>
                <li>Cette action est irréversible</li>
                <li>Toutes les données associées seront supprimées</li>
                <li>L'utilisateur perdra l'accès à tous les services</li>
              </ul>
            </div>
          </div>
          <div class="modal-actions">
            <button class="btn btn-secondary" (click)="cancelDelete()">
              Annuler
            </button>
            <button class="btn btn-danger" (click)="deleteUser()" [disabled]="deleting">
              <span *ngIf="deleting">Suppression...</span>
              <span *ngIf="!deleting">🗑️ Supprimer définitivement</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styleUrls: ['./user-detail.component.scss']
})
export class UserDetailComponent implements OnInit {
  imageLoadError = false;
  imageLoaded = false;
  user: UserProfileWithTerminal | null = null;
  loading = false;
  error: string | null = null;
  showDeleteModal = false;
  deleting = false;
  userId: string;
  currentUserId: string | null = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private userManagementService: UserManagementService
  ) {
    this.userId = this.route.snapshot.paramMap.get('id') || '';
  }

  ngOnInit(): void {
    this.getCurrentUser();
    this.loadUser();
    this.resetImageState();
  }

  // NOUVELLE MÉTHODE : Réinitialisation de l'état de l'image
  private resetImageState(): void {
    this.imageLoadError = false;
    this.imageLoaded = false;
  }

  // NOUVELLE MÉTHODE : Vérifier si l'utilisateur a une image de profil valide
  hasValidProfilePicture(): boolean {
    return !!(this.user?.profilePictureUrl && 
             this.user.profilePictureUrl.trim() !== '' && 
             !this.imageLoadError);
  }

  // NOUVELLE MÉTHODE : Construire l'URL complète de l'image de profil
  getFullProfilePictureUrl(): string {
    console.log('🔍 getFullProfilePictureUrl appelée avec user.profilePictureUrl:', this.user?.profilePictureUrl);
    
    if (!this.user?.profilePictureUrl) {
      console.log('❌ Pas de profilePictureUrl dans user');
      return '';
    }

    const url = this.user.profilePictureUrl.trim();
    console.log('✅ URL de profil utilisée:', url);
    
    // Le service a déjà construit l'URL complète, on la retourne directement
    return url;
  }

  // MÉTHODE CORRIGÉE : Gérer les erreurs de chargement d'image
  onImageError(): void {
    console.log(`❌ Erreur de chargement de l'image de profil pour l'utilisateur ${this.userId}:`, this.getFullProfilePictureUrl());
    this.imageLoadError = true;
    this.imageLoaded = false;
  }

  // NOUVELLE MÉTHODE : Gérer le succès du chargement d'image
  onImageLoad(): void {
    console.log(`✅ Image de profil chargée avec succès pour l'utilisateur ${this.userId}:`, this.getFullProfilePictureUrl());
    this.imageLoadError = false;
    this.imageLoaded = true;
  }

  private getCurrentUser(): void {
    this.authService.currentUser$.subscribe(user => {
      this.currentUserId = user?.id || null;
    });
  }

  get isCurrentUser(): boolean {
    return this.userId === this.currentUserId;
  }

  loadUser(): void {
    if (!this.userId) {
      this.error = 'ID utilisateur non fourni';
      this.loading = false;
      return;
    }

    this.loading = true;
    this.error = null;
    this.resetImageState(); // Réinitialiser l'état de l'image à chaque chargement

    this.userManagementService.getUserById(this.userId).subscribe({
      next: (user) => {
        console.log('✅ Utilisateur chargé:', {
          username: user.username,
          roles: user.roles,
          profilePictureUrl: user.profilePictureUrl,
          fullProfilePictureUrl: this.getFullProfilePictureUrl()
        });
        this.user = user;
      },
      error: (error) => {
        this.error = extractErrorMessage(error, 'Erreur lors du chargement de l\'utilisateur');
        console.error('❌ Erreur chargement utilisateur:', error);
      },
      complete: () => {
        this.loading = false;
      }
    });
  }

  // Le reste des méthodes reste inchangé...
  toggleUserStatus(): void {
    if (!this.user) return;

    const action = this.user.enabled ? 'désactiver' : 'activer';
    if (!confirm(`Voulez-vous vraiment ${action} cet utilisateur ?`)) {
      return;
    }

    const request = this.user.enabled 
      ? this.userManagementService.disableUser(this.user.id)
      : this.userManagementService.enableUser(this.user.id);

    request.subscribe({
      next: () => {
        this.user!.enabled = !this.user!.enabled;
        console.log(`✅ Utilisateur ${action} avec succès`);
      },
      error: (error) => {
        console.error(`❌ Erreur lors de ${action} de l'utilisateur:`, error);
        alert(`Erreur lors de ${action} de l'utilisateur`);
      }
    });
  }

  confirmDelete(): void {
    this.showDeleteModal = true;
  }

  cancelDelete(): void {
    this.showDeleteModal = false;
    this.deleting = false;
  }

  deleteUser(): void {
    if (!this.user) return;

    this.deleting = true;

    this.userManagementService.deleteUser(this.user.id).subscribe({
      next: () => {
        console.log('✅ Utilisateur supprimé avec succès');
        this.router.navigate(['/admin/users']);
      },
      error: (error) => {
        console.error('❌ Erreur lors de la suppression:', error);
        alert('Erreur lors de la suppression');
        this.deleting = false;
      }
    });
  }

  assignTerminal(): void {
    this.router.navigate(['/admin/users', this.userId, 'assign-terminal']);
  }

  unassignTerminal(): void {
    if (!confirm('Voulez-vous vraiment désassigner le terminal de cet utilisateur ?')) {
      return;
    }

    this.userManagementService.unassignTerminalFromUser(this.userId).subscribe({
      next: (updatedUser) => {
        this.user = updatedUser;
        console.log('✅ Terminal désassigné avec succès');
      },
      error: (error) => {
        console.error('❌ Erreur lors de la désassignation du terminal:', error);
        alert('Erreur lors de la désassignation du terminal');
      }
    });
  }

  viewTerminalDetails(): void {
    if (this.user?.assignedTerminal) {
      this.router.navigate(['/terminals', this.user.assignedTerminal.id]);
    }
  }

  goBack(): void {
    this.router.navigate(['/admin/users']);
  }

  getUserInitials(user: UserProfileWithTerminal): string {
    return this.userManagementService.getUserInitials(user);
  }

  getRoleDisplayName(roles: string[] | undefined): string {
    return this.userManagementService.formatRole(roles);
  }

  getRoleClass(roles: string[] | undefined): string {
    return this.userManagementService.getRoleClass(roles);
  }

  getStatusClass(enabled: boolean): string {
    return this.userManagementService.getStatusClass(enabled);
  }

  getUserPhone(user: UserProfileWithTerminal): string | null {
    return user.attributes?.['phoneNumber']?.[0] || null;
  }

  getUserPermissions(user: UserProfileWithTerminal): string[] {
    const role = user.roles?.[0];
    if (role === 'ADMINISTRATOR') {
      return [
        'Gérer les utilisateurs',
        'Attribuer terminaux/ports aux utilisateurs',
        'Consulter statistiques des utilisateurs'
      ];
    } else if (role === 'OPERATOR') {
      return [
        'Gérer Profil',
        'Gérer les ports/terminaux',
        'Gérer les cargos types',
        'Gérer les navires',
        'Consulter tableau de bord',
        'Créer AD',
        'Créer Connaissement',
        'Créer DAP',
        'Déclarer marchandise',
        'Consulter visite maritime'
      ];
    }
    return [];
  }

  formatDate(timestamp: number | undefined): string {
    if (!timestamp) return 'Non disponible';
    return new Date(timestamp).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  getLastLoginDate(user: UserProfileWithTerminal): string | null {
    return user.attributes?.['lastLogin']?.[0] || null;
  }
}