import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { PortService } from '../../services/port.service';
import { AuthService } from '../../../../auth/services/auth.service';
import { Port } from '../../models/port.model';

@Component({
  selector: 'app-port-details',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="port-details-container">
      <div class="container">
        
        <!-- Header -->
        <div class="details-header">
          <div class="header-content">
            <button class="btn btn-outline" (click)="goBack()">
              ← Retour aux ports
            </button>
          </div>
        </div>

        <!-- Loading -->
        <div *ngIf="loading" class="loading-indicator">
          <div class="spinner"></div>
          <p>Chargement des détails...</p>
        </div>

        <!-- Port Details -->
        <div *ngIf="port && !loading" class="port-details">
          
          <!-- Informations principales -->
          <div class="details-card">
            <div class="card-header">
              <h1>{{ port.designation }}</h1>
              <div class="port-info">
                <span class="port-code">{{ port.code }}</span>
                <span class="port-id">ID: {{ port.id }}</span>
              </div>
            </div>
            
            <div class="details-grid">
              <div class="detail-item">
                <label>Code du port</label>
                <span class="code-value">{{ port.code }}</span>
              </div>
              
              <div class="detail-item">
                <label>Date de création</label>
                <span>{{ formatDate(port.createdAt) }}</span>
              </div>
              
              <div class="detail-item">
                <label>Dernière modification</label>
                <span>{{ formatDate(port.updatedAt) }}</span>
              </div>
              
              <div class="detail-item">
                <label>Créé par</label>
                <span>{{ port.createdBy }}</span>
              </div>
              
              <div class="detail-item">
                <label>Modifié par</label>
                <span>{{ port.updatedBy }}</span>
              </div>
              
              <div class="detail-item">
                <label>Jours depuis création</label>
                <span>{{ getDaysSinceCreation() }} jours</span>
              </div>
            </div>
          </div>

          <!-- Statistiques -->
         

        </div>
      </div>
    </div>
  `,
  styleUrls: ['./port-details.component.scss']
})
export class PortDetailsComponent implements OnInit {
  port: Port | null = null;
  loading = false;
  canEdit = false;
  canDelete = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private portService: PortService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.checkPermissions();
    this.loadPortDetails();
  }

  checkPermissions(): void {
    console.log('🔍 === DEBUT VERIFICATION PERMISSIONS PORT DETAILS ===');
    
    try {
      const currentUser = this.authService.getCurrentUser();
      console.log('Current user:', currentUser);
      
      if (currentUser) {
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
          // Pour les détails du port, seuls les admins peuvent modifier/supprimer
          this.canEdit = isAdministrator;
          this.canDelete = isAdministrator;
        } else {
          console.log('⚠️ Aucun rôle trouvé - essai des méthodes de fallback');
          this.setFallbackPermissions();
        }
        
      } else {
        console.log('⚠️ Pas d\'utilisateur - permissions par défaut');
        this.setFallbackPermissions();
      }
    } catch (error) {
      console.error('🔧 Erreur vérification permissions:', error);
      this.setFallbackPermissions();
    }
    
    console.log('📋 Permissions finales Port Details:', {
      canEdit: this.canEdit,
      canDelete: this.canDelete
    });
    console.log('=== FIN VERIFICATION PERMISSIONS PORT DETAILS ===');
  }

  /**
   * Permissions de fallback
   */
  private setFallbackPermissions(): void {
    console.log('🔧 Utilisation des méthodes de fallback du service auth');
    
    try {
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

  loadPortDetails(): void {
    const portId = +this.route.snapshot.paramMap.get('id')!;
    this.loading = true;

    // Charger uniquement le port
    this.portService.getPortById(portId).subscribe({
      next: (port) => {
        this.port = port;
        this.loading = false;
      },
      error: (error) => {
        console.error('Erreur lors du chargement des détails du port:', error);
        this.loading = false;
      }
    });
  }

  deletePort(): void {
    if (!this.port || !this.canDelete) return;

    if (confirm(`Êtes-vous sûr de vouloir supprimer le port ${this.port.designation} ?`)) {
      this.portService.deletePort(this.port.id).subscribe({
        next: () => {
          this.router.navigate(['/ports']);
        },
        error: (error) => {
          console.error('Erreur lors de la suppression:', error);
        }
      });
    }
  }

  goBack(): void {
    this.router.navigate(['/ports']);
  }

  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('fr-FR');
  }

  getDaysSinceCreation(): number {
    if (!this.port) return 0;
    const now = new Date();
    const created = new Date(this.port.createdAt);
    const diffTime = Math.abs(now.getTime() - created.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  getUpdateCount(): number {
    if (!this.port) return 0;
    return this.port.updatedAt !== this.port.createdAt ? 1 : 0;
  }
}