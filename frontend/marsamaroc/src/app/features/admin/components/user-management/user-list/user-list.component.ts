// src/app/features/admin/components/user-management/user-list/user-list.component.ts - VERSION MISE À JOUR
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { UserManagementService } from '../../../services/user-management.service';
import { UserProfileWithTerminal, UserFilters } from '../../../../../auth/models/user-profile.model';
import { extractErrorMessage } from '../../../../../shared/types/error.types';
import { SecureImageDirective } from '../../../../../shared/directives/secure-image.directive'; // Ajout

@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule,SecureImageDirective],
  template: `
    <div class="user-list-container">
      <div class="list-header">
        <div class="header-content">
          <h1>Gestion des Utilisateurs</h1>
          <p>Administration des comptes utilisateurs du système</p>
        </div>
        <div class="header-actions">
          <button 
            class="btn btn-primary" 
            routerLink="/admin/users/create"
          >
            + Créer un utilisateur
          </button>
        </div>
      </div>

      <!-- Filtres et recherche -->
      <div class="filters-section">
        <div class="filter-row">
          <div class="search-group">
            <input
              type="text"
              class="search-input"
              placeholder="Rechercher par nom, email, terminal, port..."
              [(ngModel)]="searchTerm"
              (input)="onSearch()"
            >
          </div>
          <div class="filter-group">
            <select 
              class="filter-select"
              [(ngModel)]="roleFilter"
              (change)="onFilterChange()"
            >
              <option value="">Tous les rôles</option>
              <option value="ADMINISTRATOR">Administrateur</option>
              <option value="OPERATOR">Opérateur</option>
            </select>
          </div>
          <div class="filter-group">
            <select 
              class="filter-select"
              [(ngModel)]="statusFilter"
              (change)="onFilterChange()"
            >
              <option value="">Tous les statuts</option>
              <option value="enabled">Activé</option>
              <option value="disabled">Désactivé</option>
            </select>
          </div>
          <div class="filter-group">
            <select 
              class="filter-select"
              [(ngModel)]="terminalFilter"
              (change)="onFilterChange()"
            >
              <option value="">Tous les terminaux</option>
              <option value="unassigned">Non assigné</option>
              <option 
                *ngFor="let terminal of availableTerminals" 
                [value]="terminal.id"
              >
                {{ terminal.designation }}
              </option>
            </select>
          </div>
        </div>
      </div>

      <!-- Loading state -->
      <div class="loading-container" *ngIf="loading">
        <div class="loading-spinner"></div>
        <p>Chargement des utilisateurs...</p>
      </div>

      <!-- Error state -->
      <div class="error-container" *ngIf="error && !loading">
        <div class="error-message">
          <span class="error-icon">⚠️</span>
          <p>{{ error }}</p>
          <button class="btn btn-secondary" (click)="loadUsers()">Réessayer</button>
        </div>
      </div>

      <!-- Users table -->
      <div class="users-table-container" *ngIf="!loading && !error">
        <div class="table-header">
          <h3>Liste des utilisateurs ({{ filteredUsers.length }})</h3>
         
        </div>
        
        <div class="table-wrapper">
          <table class="users-table">
            <thead>
              <tr>
                <th>Utilisateur</th>
                <th>Email</th>
                <th>Rôle</th>
                <th>Terminal</th>
                <th>Port</th>
                <th>Statut</th>
                
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let user of paginatedUsers; trackBy: trackByUserId" class="user-row">
                <td class="user-info">
  <div class="user-avatar">
    <!-- Afficher l'image si disponible, sinon les initiales -->
    <img 
      *ngIf="hasValidProfilePicture(user)" 
      [appSecureImage]="user.profilePictureUrl!"
      [alt]="user.firstName + ' ' + user.lastName"
      class="avatar-image"
      (error)="onImageError(user.id)"
      (load)="onImageLoad(user.id)"
    >
    <span 
      *ngIf="!hasValidProfilePicture(user)" 
      class="avatar-initials"
    >
      {{ getUserInitials(user) }}
    </span>
  </div>
  <div class="user-details">
    <div class="user-name">{{ user.firstName }} {{ user.lastName }}</div>
    <div class="user-username">{{ '@' + user.username }}</div>
  </div>
</td>
                <td class="user-email">
                  <span [title]="user.email">{{ user.email }}</span>
                  <span class="email-status" *ngIf="!user.emailVerified" title="Email non vérifié">⚠️</span>
                </td>
                <td class="user-role">
  <span class="role-badge" [ngClass]="getRoleClass(user.roles?.[0])">
    {{ user.roles?.[0] ? getRoleDisplayName(user.roles[0]) : 'Non défini' }}
  </span>
</td>
               <td class="user-terminal">
  <div class="terminal-info" *ngIf="user.assignedTerminal; else noTerminal">
    <span class="terminal-name" [title]="user.assignedTerminal.code">
      {{ user.assignedTerminal.code }}
    </span>
  </div>
  <ng-template #noTerminal>
    <span class="no-assignment">Non assigné</span>
  </ng-template>
</td>

<td class="user-port">
  <div class="port-info" *ngIf="user.assignedTerminal?.port; else noPort">
    <span class="port-name" [title]="user.assignedTerminal?.port?.code">
      {{ user.assignedTerminal?.port?.code }}
    </span>
  </div>
  <ng-template #noPort>
    <span class="no-assignment">-</span>
  </ng-template>
</td>
                <td class="user-status">
                  <span class="status-badge" [ngClass]="getStatusClass(user.enabled)">
                    {{ user.enabled ? 'Actif' : 'Inactif' }}
                  </span>
                 
                </td>
                
                <td class="user-actions">
                  <div class="action-buttons">
                    <button 
                      class="btn btn-sm btn-outline"
                      [routerLink]="['/admin/users', user.id]"
                      title="Voir détails"
                    >
                      👁️
                    </button>
                    <button 
                      class="btn btn-sm btn-outline"
                      [routerLink]="['/admin/users', user.id, 'edit']"
                      title="Modifier"
                    >
                      ✏️
                    </button>
                  
                    <button 
                      class="btn btn-sm btn-outline btn-unassign"
                      (click)="confirmUnassignTerminal(user)"
                      title="Retirer terminal"
                      *ngIf="user.assignedTerminalId"
                    >
                      🚫
                    </button>
                    <button 
                      class="btn btn-sm btn-outline"
                      [ngClass]="user.enabled ? 'btn-warning' : 'btn-success'"
                      (click)="toggleUserStatus(user)"
                      [title]="user.enabled ? 'Désactiver' : 'Activer'"
                    >
                      <span [innerHTML]="user.enabled ? '⏸️' : '▶️'"></span>
                    </button>
                    <button 
                      class="btn btn-sm btn-danger"
                      (click)="confirmDeleteUser(user)"
                      title="Supprimer"
                      [disabled]="user.id === currentUserId"
                    >
                      🗑️
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Pagination -->
        <div class="pagination-container" *ngIf="filteredUsers.length > pageSize">
          <div class="pagination-info">
            Affichage {{ ((currentPage - 1) * pageSize) + 1 }} à 
            {{ Math.min(currentPage * pageSize, filteredUsers.length) }} 
            sur {{ filteredUsers.length }} utilisateurs
          </div>
          <div class="pagination-controls">
            <button 
              class="btn btn-sm"
              [disabled]="currentPage === 1"
              (click)="goToPage(currentPage - 1)"
            >
              Précédent
            </button>
            <span class="page-info">Page {{ currentPage }} sur {{ totalPages }}</span>
            <button 
              class="btn btn-sm"
              [disabled]="currentPage === totalPages"
              (click)="goToPage(currentPage + 1)"
            >
              Suivant
            </button>
          </div>
        </div>

        <!-- Empty state -->
        <div class="empty-state" *ngIf="filteredUsers.length === 0 && !loading">
          <div class="empty-icon">👥</div>
          <h3>Aucun utilisateur trouvé</h3>
          <p *ngIf="searchTerm || roleFilter || statusFilter || terminalFilter">
            Aucun utilisateur ne correspond à vos critères de recherche.
          </p>
          <p *ngIf="!searchTerm && !roleFilter && !statusFilter && !terminalFilter">
            Il n'y a pas encore d'utilisateurs dans le système.
          </p>
          <button 
            class="btn btn-primary" 
            routerLink="/admin/users/create"
            *ngIf="!searchTerm && !roleFilter && !statusFilter && !terminalFilter"
          >
            Créer le premier utilisateur
          </button>
        </div>
      </div>

      <!-- Modal d'assignation de terminal -->
      <div class="modal-overlay" *ngIf="showAssignmentModal" (click)="cancelAssignment()">
        <div class="modal-content" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>Assigner un terminal</h3>
          </div>
          <div class="modal-body">
            <p>Choisir un terminal pour <strong>{{ userToAssign?.firstName }} {{ userToAssign?.lastName }}</strong> :</p>
            <select 
              class="form-select" 
              [(ngModel)]="selectedTerminalId"
            >
              <option value="">Sélectionner un terminal</option>
              <option 
                *ngFor="let terminal of availableTerminals" 
                [value]="terminal.id"
              >
                {{ terminal.designation }} - {{ terminal.port?.designation || 'Port non défini' }}
              </option>
            </select>
          </div>
          <div class="modal-actions">
            <button class="btn btn-secondary" (click)="cancelAssignment()">
              Annuler
            </button>
            <button 
              class="btn btn-primary" 
              (click)="assignTerminal()" 
              [disabled]="!selectedTerminalId || assigningTerminal"
            >
              <span *ngIf="assigningTerminal">Attribution...</span>
              <span *ngIf="!assigningTerminal">Assigner</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Modal de confirmation de suppression -->
      <div class="modal-overlay" *ngIf="showDeleteModal" (click)="cancelDelete()">
        <div class="modal-content" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>Confirmer la suppression</h3>
          </div>
          <div class="modal-body">
            <p>Êtes-vous sûr de vouloir supprimer l'utilisateur <strong>{{ userToDelete?.firstName }} {{ userToDelete?.lastName }}</strong> ?</p>
            <div class="user-details-summary" *ngIf="userToDelete">
              <p><strong>Username:</strong> {{ userToDelete.username }}</p>
              <p><strong>Email:</strong> {{ userToDelete.email }}</p>
              <p *ngIf="userToDelete.terminalDisplayName">
                <strong>Terminal assigné:</strong> {{ userToDelete.terminalDisplayName }}
              </p>
            </div>
            <p class="warning-text">⚠️ Cette action est irréversible.</p>
          </div>
          <div class="modal-actions">
            <button class="btn btn-secondary" (click)="cancelDelete()">
              Annuler
            </button>
            <button class="btn btn-danger" (click)="deleteUser()" [disabled]="deletingUser">
              <span *ngIf="deletingUser">Suppression...</span>
              <span *ngIf="!deletingUser">Supprimer</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Modal de confirmation de désassignation -->
      <div class="modal-overlay" *ngIf="showUnassignModal" (click)="cancelUnassign()">
        <div class="modal-content" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>Retirer l'assignation de terminal</h3>
          </div>
          <div class="modal-body">
            <p>Voulez-vous retirer l'assignation du terminal pour <strong>{{ userToUnassign?.firstName }} {{ userToUnassign?.lastName }}</strong> ?</p>
            <div class="assignment-details" *ngIf="userToUnassign?.assignedTerminal">
              <p><strong>Terminal actuel:</strong> {{ userToUnassign?.terminalDisplayName }}</p>
              <p><strong>Port:</strong> {{ userToUnassign?.portDisplayName || 'Non défini' }}</p>
            </div>
          </div>
          <div class="modal-actions">
            <button class="btn btn-secondary" (click)="cancelUnassign()">
              Annuler
            </button>
            <button class="btn btn-warning" (click)="unassignTerminal()" [disabled]="unassigningTerminal">
              <span *ngIf="unassigningTerminal">Retrait...</span>
              <span *ngIf="!unassigningTerminal">Retirer</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styleUrls: ['./user-list.component.scss']
})
export class UserListComponent implements OnInit, OnDestroy {
  users: UserProfileWithTerminal[] = [];
  filteredUsers: UserProfileWithTerminal[] = [];
  paginatedUsers: UserProfileWithTerminal[] = [];
  availableTerminals: any[] = [];
  imageStates: { [userId: string]: { loaded: boolean; error: boolean } } = {};
  
  loading = false;
  error: string | null = null;
  
  // Filters
  searchTerm = '';
  roleFilter = '';
  statusFilter = '';
  terminalFilter = '';
  
  // Pagination
  currentPage = 1;
  pageSize = 10;
  totalPages = 1;
  
  // Delete confirmation
  showDeleteModal = false;
  userToDelete: UserProfileWithTerminal | null = null;
  deletingUser = false;
  
  // Terminal assignment
  showAssignmentModal = false;
  userToAssign: UserProfileWithTerminal | null = null;
  selectedTerminalId = '';
  assigningTerminal = false;
  
  // Terminal unassignment
  showUnassignModal = false;
  userToUnassign: UserProfileWithTerminal | null = null;
  unassigningTerminal = false;
  
  // Current user for protection
  currentUserId: string | null = null;

  private destroy$ = new Subject<void>();

  constructor(private userManagementService: UserManagementService) {}

  ngOnInit(): void {
    this.loadCurrentUser();
    this.loadUsers();
    this.loadAvailableTerminals();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadCurrentUser(): void {
    // Assuming you have a way to get current user ID
    // This might come from AuthService or similar
    this.currentUserId = 'current-user-id'; // Replace with actual implementation
  }

  loadUsers(): void {
    this.loading = true;
    this.error = null;
    
    const filters: UserFilters = {};
    if (this.searchTerm) filters.search = this.searchTerm;
    if (this.roleFilter) filters.role = this.roleFilter;
    if (this.statusFilter) filters.status = this.statusFilter as 'enabled' | 'disabled';
    if (this.terminalFilter && this.terminalFilter !== 'unassigned') {
      filters.terminalId = parseInt(this.terminalFilter);
    }
    
    this.userManagementService.getUsers(filters)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (users) => {
          console.log('✅ Utilisateurs chargés avec enrichissement:', users.map(u => ({ id: u.id, roles: u.roles })));
          this.users = users;
          if (this.terminalFilter === 'unassigned') {
            this.users = users.filter(user => !user.assignedTerminalId);
          }
          this.initializeImageStates(users); // Initialiser les états d'image
          this.applyFilters();
        },
        error: (error) => {
          this.error = extractErrorMessage(error, 'Erreur lors du chargement des utilisateurs');
          console.error('❌ Erreur chargement utilisateurs:', error);
        },
        complete: () => {
          this.loading = false;
        }
      });
  }

  private loadAvailableTerminals(): void {
    // This would load available terminals for assignment
    // Implementation depends on your terminal service
    this.availableTerminals = []; // Replace with actual terminal loading
  }

  refreshUsers(): void {
    this.loadUsers();
  }

  onSearch(): void {
    this.currentPage = 1;
    this.loadUsers(); // Reload with search term
  }

  onFilterChange(): void {
    this.currentPage = 1;
    this.loadUsers(); // Reload with filters
  }

  private applyFilters(): void {
  this.filteredUsers = [...this.users];
  this.totalPages = Math.ceil(this.filteredUsers.length / this.pageSize);
  this.updatePagination();
}

  private updatePagination(): void {
    const startIndex = (this.currentPage - 1) * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    this.paginatedUsers = this.filteredUsers.slice(startIndex, endIndex);
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.updatePagination();
    }
  }

  toggleUserStatus(user: UserProfileWithTerminal): void {
    const action = user.enabled ? 'disable' : 'enable';
    const actionText = user.enabled ? 'désactiver' : 'activer';
    
    if (confirm(`Voulez-vous vraiment ${actionText} l'utilisateur ${user.firstName} ${user.lastName} ?`)) {
      const request = user.enabled 
        ? this.userManagementService.disableUser(user.id)
        : this.userManagementService.enableUser(user.id);
        
      request.pipe(takeUntil(this.destroy$)).subscribe({
        next: () => {
          user.enabled = !user.enabled;
          console.log(`✅ Utilisateur ${user.username} ${actionText}`);
        },
        error: (error) => {
          console.error(`❌ Erreur lors de la ${action} de l'utilisateur:`, error);
          alert(`Erreur lors de la ${action} de l'utilisateur`);
        }
      });
    }
  }

  // Terminal assignment methods
  showTerminalAssignment(user: UserProfileWithTerminal): void {
    this.userToAssign = user;
    this.selectedTerminalId = '';
    this.showAssignmentModal = true;
  }

  cancelAssignment(): void {
    this.showAssignmentModal = false;
    this.userToAssign = null;
    this.selectedTerminalId = '';
    this.assigningTerminal = false;
  }

  assignTerminal(): void {
    if (!this.userToAssign || !this.selectedTerminalId) return;
    
    this.assigningTerminal = true;
    
    this.userManagementService.assignTerminalToUser(this.userToAssign.id, parseInt(this.selectedTerminalId))
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (updatedUser) => {
          console.log('✅ Terminal assigné:', updatedUser.terminalDisplayName);
          this.cancelAssignment();
          this.loadUsers(); // Refresh to get updated data
        },
        error: (error) => {
          console.error('❌ Erreur assignation terminal:', error);
          alert('Erreur lors de l\'assignation du terminal');
          this.assigningTerminal = false;
        }
      });
  }

  // Terminal unassignment methods
  confirmUnassignTerminal(user: UserProfileWithTerminal): void {
    this.userToUnassign = user;
    this.showUnassignModal = true;
  }

  cancelUnassign(): void {
    this.showUnassignModal = false;
    this.userToUnassign = null;
    this.unassigningTerminal = false;
  }

  unassignTerminal(): void {
    if (!this.userToUnassign) return;
    
    this.unassigningTerminal = true;
    
    this.userManagementService.unassignTerminalFromUser(this.userToUnassign.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          console.log('✅ Terminal désassigné');
          this.cancelUnassign();
          this.loadUsers(); // Refresh to get updated data
        },
        error: (error) => {
          console.error('❌ Erreur désassignation terminal:', error);
          alert('Erreur lors de la désassignation du terminal');
          this.unassigningTerminal = false;
        }
      });
  }

  // Delete user methods
  confirmDeleteUser(user: UserProfileWithTerminal): void {
    this.userToDelete = user;
    this.showDeleteModal = true;
  }

  cancelDelete(): void {
    this.showDeleteModal = false;
    this.userToDelete = null;
    this.deletingUser = false;
  }

  deleteUser(): void {
    if (!this.userToDelete) return;
    
    this.deletingUser = true;
    
    this.userManagementService.deleteUser(this.userToDelete.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.users = this.users.filter(u => u.id !== this.userToDelete!.id);
          this.applyFilters();
          this.cancelDelete();
          console.log('✅ Utilisateur supprimé');
        },
        error: (error) => {
          console.error('❌ Erreur suppression utilisateur:', error);
          alert('Erreur lors de la suppression');
          this.deletingUser = false;
        }
      });
  }

  // Utility methods
  trackByUserId(index: number, user: UserProfileWithTerminal): string {
    return user.id;
  }

  getUserInitials(user: UserProfileWithTerminal): string {
    return this.userManagementService.getUserInitials(user);
  }
  

  getRoleDisplayName(role: string | undefined): string {
    return this.userManagementService.formatRole(role || '');
  }
  private initializeImageStates(users: UserProfileWithTerminal[]): void {
    users.forEach(user => {
      this.imageStates[user.id] = { loaded: false, error: false };
    });
  }
  hasValidProfilePicture(user: UserProfileWithTerminal): boolean {
    return !!(user.profilePictureUrl && 
              user.profilePictureUrl.trim() !== '' && 
              !this.imageStates[user.id]?.error);
  }
  onImageError(userId: string): void {
    console.log(`❌ Erreur de chargement de l'image pour l'utilisateur ${userId}`);
    this.imageStates[userId] = { ...this.imageStates[userId], error: true, loaded: false };
  }

  // Gérer le succès du chargement d'image
  onImageLoad(userId: string): void {
    console.log(`✅ Image chargée avec succès pour l'utilisateur ${userId}`);
    this.imageStates[userId] = { ...this.imageStates[userId], error: false, loaded: true };
  }

  getRoleClass(role: string | undefined): string {
    return this.userManagementService.getRoleClass(role || '');
  }

  getStatusClass(enabled: boolean): string {
    return this.userManagementService.getStatusClass(enabled);
  }

  formatDate(timestamp: number | undefined): string {
    if (!timestamp) return 'N/A';
    return new Date(timestamp).toLocaleDateString('fr-FR');
  }

  get Math() {
    return Math;
  }
}