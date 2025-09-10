import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { Subject, forkJoin } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { PortService } from '../../services/port.service';
import { QuaiService } from '../../services/quai.service';
import { AuthService } from '../../../../auth/services/auth.service';
import { Port } from '../../models/port.model';
import { Quai, CreateQuaiRequest, UpdateQuaiRequest } from '../../models/quai.model';
import { Parc } from '../../models/parc.model';

@Component({
  selector: 'app-quais-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="quais-management-container">
      <!-- Card principale - EXACTEMENT comme terminaux -->
      <div class="main-card">
        
        <!-- Header moderne - EXACTEMENT comme terminaux -->
        <div class="management-header">
          <div class="header-content">
            <div class="header-title">
              <div class="marsa-logo">🏗️</div>
              <div class="title-info" *ngIf="port">
                <h1>Gestion des Quais - {{ port.designation }}</h1>
                <p>Code port: <strong>{{ port.code }}</strong> | ID: {{ port.id }}</p>
              </div>
            </div>
            
            <div class="header-actions">
              <button class="btn btn-outline" (click)="goBack()">
                ← Retour au port
              </button>
              <button class="btn btn-outline" (click)="refreshData()">
                🔄 Actualiser
              </button>
              <!-- Bouton Nouveau Quai - Visible seulement si l'utilisateur peut créer -->
              <button 
                *ngIf="canCreate"
                class="btn btn-primary"
                (click)="openCreateModal()">
                ➕ Nouveau Quai
              </button>
            </div>
          </div>
        </div>

        <!-- Statistiques des quais -->
        <div class="quais-stats" *ngIf="quais.length > 0">
          <div class="stat-card">
            <span class="stat-number">{{ quais.length }}</span>
            <span class="stat-label">Quais totaux</span>
          </div>
          <div class="stat-card">
            <span class="stat-number">{{ getTotalParcs() }}</span>
            <span class="stat-label">Parcs totaux</span>
          </div>
          <div class="stat-card">
            <span class="stat-number">{{ getAverageParcsPerQuai() | number:'1.0-1' }}</span>
            <span class="stat-label">Parcs/Quai moyen</span>
          </div>
          <div class="stat-card">
            <span class="stat-number">{{ getRecentQuais() }}</span>
            <span class="stat-label">Créés récemment</span>
          </div>
        </div>

        <!-- Loading -->
        <div *ngIf="loading" class="loading-indicator">
          <div class="spinner"></div>
          <p>Chargement des quais...</p>
        </div>

        <!-- Liste des quais -->
        <div *ngIf="!loading && quais.length > 0" class="quais-grid">
          <div 
            *ngFor="let quai of quais" 
            class="quai-card">
            
            <!-- Header du quai -->
            <div class="quai-header">
              <div class="quai-info">
                <span class="quai-code">{{ quai.code }}</span>
                <h3>{{ quai.designation }}</h3>
                <span class="quai-id">ID: {{ quai.id }}</span>
              </div>
            </div>

            <!-- Informations du quai -->
            <div class="quai-details">
              <div class="detail-row">
                <span class="detail-label">Créé le:</span>
                <span class="detail-value">{{ formatDate(quai.createdAt) }}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Créé par:</span>
                <span class="detail-value">{{ quai.createdBy }}</span>
              </div>
              <div class="detail-row" *ngIf="quai.updatedAt !== quai.createdAt">
                <span class="detail-label">Modifié le:</span>
                <span class="detail-value">{{ formatDate(quai.updatedAt) }}</span>
              </div>
              <div class="detail-row" *ngIf="quai.updatedAt !== quai.createdAt">
                <span class="detail-label">Modifié par:</span>
                <span class="detail-value">{{ quai.updatedBy }}</span>
              </div>
            </div>

            <!-- Métriques du quai (parcs) -->
            <div class="quai-metrics">
              <div class="metric-info">
                <span class="metric-icon">📦</span>
                <span class="metric-text">{{ getParcsCountForQuai(quai.id) }} parc(s)</span>
              </div>
              <div class="metric-info" *ngIf="getDaysSinceCreation(quai.createdAt) < 7">
                <span class="metric-icon">🆕</span>
                <span class="metric-text">Nouveau</span>
              </div>
            </div>

            <!-- Actions - Visibles selon les permissions -->
           <div class="quai-actions">
  <!-- Bouton Voir détails - Toujours visible -->
  <button 
    class="action-btn"
    [routerLink]="['/ports', portId, 'quais', quai.id]"
    title="Voir détails">
    👁️
  </button>
  
  <!-- Bouton Gérer parcs - Toujours visible -->
  <button 
    class="action-btn"
    (click)="manageParcs(quai)"
    title="Gérer parcs ({{ getParcsCountForQuai(quai.id) }})">
    📦
  </button>
  
  <!-- Bouton Modifier - Masqué si pas de permission -->
  <button 
    *ngIf="canEdit"
    class="action-btn"
    (click)="editQuai(quai)"
    title="Modifier">
    ✏️
  </button>
  
  <!-- Bouton Supprimer - Masqué si pas de permission -->
  <button 
    *ngIf="canDelete"
    class="action-btn danger"
    (click)="deleteQuai(quai)"
    title="Supprimer">
    🗑️
  </button>
</div>
          </div>
        </div>

        <!-- Message aucun quai -->
        <!-- Message aucun quai - VERSION CORRIGÉE -->
<div *ngIf="!loading && quais.length === 0" class="no-quais">
  <div class="no-parcs-content">
    <span class="no-results-icon">🏗️</span>
    <h3>Aucun quai configuré</h3>
    
    <!-- Message adapté selon les permissions -->
    <p *ngIf="canCreate">
      Ce port ne dispose pas encore de quais. Commencez par créer le premier quai.
    </p>
    
    <p *ngIf="!canCreate">
      Ce port ne dispose pas encore de quais.
    </p>
    
    <!-- Bouton créer - Visible seulement si l'utilisateur peut créer -->
    <button 
      *ngIf="canCreate"
      class="btn btn-primary"
      (click)="openCreateModal()">
      ➕ Créer le premier quai
    </button>
    
    <!-- Message alternatif si l'utilisateur ne peut pas créer -->
    <p *ngIf="!canCreate" class="no-permission-message">
      Contactez un administrateur pour créer des quais.
    </p>
  </div>
</div>

      </div>
    </div>

    <!-- Modal de création/édition - Visible seulement si l'utilisateur a les permissions ET que le modal est ouvert -->
    <div *ngIf="showModal && (canCreate || canEdit)" class="modal-overlay" (click)="closeModal()">
      <div class="modal-content" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h2>{{ isEditMode ? 'Modifier le quai' : 'Créer un nouveau quai' }}</h2>
          <button class="modal-close" (click)="closeModal()">✕</button>
        </div>
        
        <div class="modal-body">
          <form [formGroup]="quaiForm" (ngSubmit)="onSubmit()" class="quai-form">
            
            <div class="form-grid">
              <div class="form-group">
                <label for="code">Code du quai *</label>
                <input 
                  id="code"
                  type="text" 
                  formControlName="code"
                  class="form-control"
                  placeholder="Ex: Q01"
                  [readonly]="isEditMode">
                <small class="form-help">Format: Q + 2 chiffres (Q01, Q02, etc.)</small>
              </div>

              <div class="form-group full-width">
                <label for="designation">Nom du quai *</label>
                <input 
                  id="designation"
                  type="text" 
                  formControlName="designation"
                  class="form-control"
                  placeholder="Ex: Quai Principal">
              </div>
            </div>

            <div class="form-actions">
              <button type="button" class="btn btn-secondary" (click)="closeModal()">
                Annuler
              </button>
              <button 
                type="submit" 
                class="btn btn-primary"
                [disabled]="quaiForm.invalid || isSubmitting">
                {{ isSubmitting ? 'Enregistrement...' : (isEditMode ? 'Modifier' : 'Créer') }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `,
  styleUrls: ['./quais-management.component.scss']
})
export class QuaisManagementComponent implements OnInit, OnDestroy {
  
  port: Port | null = null;
  quais: Quai[] = [];
  allParcs: Parc[] = []; // Pour compter les parcs
  portId: number = 0;
  loading = false;
  error: string | null = null;

  // Modal state
  showModal = false;
  isEditMode = false;
  isSubmitting = false;
  selectedQuai: Quai | null = null;

  // Form simplifié
  quaiForm: FormGroup;

  // Permissions
  canCreate = false;
  canEdit = false;
  canDelete = false;

  private destroy$ = new Subject<void>();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private portService: PortService,
    private quaiService: QuaiService,
    private authService: AuthService,
    private fb: FormBuilder
  ) {
    // Formulaire simplifié selon la structure BDD
    this.quaiForm = this.fb.group({
      code: ['', [Validators.required, Validators.pattern(/^Q\d{2,3}$/)]],
      designation: ['', Validators.required]
    });
  }

  ngOnInit(): void {
    this.portId = +this.route.snapshot.paramMap.get('id')!;
    this.checkPermissions();
    this.loadData();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private checkPermissions(): void {
    console.log('🔍 === DEBUT VERIFICATION PERMISSIONS QUAIS ===');
    
    try {
      const currentUser = this.authService.getCurrentUser();
      console.log('Current user:', currentUser);
      
      if (currentUser) {
        let isOperator = false;
        let isAdministrator = false;
        let roleFound = false;
        
        // Méthode 1: Vérifier la propriété 'role' (string unique)
        if ((currentUser as any).role) {
          const userRole = (currentUser as any).role;
          console.log('Single role found:', userRole);
          isOperator = userRole === 'OPERATOR';
          isAdministrator = userRole === 'ADMINISTRATOR';
          roleFound = true;
        }
        
        // Méthode 2: Vérifier la propriété 'roles' (array)
        if (currentUser.roles && Array.isArray(currentUser.roles) && currentUser.roles.length > 0) {
          console.log('Roles array found:', currentUser.roles);
          isOperator = currentUser.roles.includes('OPERATOR');
          isAdministrator = currentUser.roles.includes('ADMINISTRATOR');
          roleFound = true;
        }
        
        console.log('Role detection results:', {
          roleFound,
          isOperator,
          isAdministrator
        });
        
        if (roleFound) {
          // LOGIQUE QUAIS :
          // ADMINISTRATOR : peut tout faire (CRUD)
          // OPERATOR : peut créer, modifier, consulter (mais pas supprimer)
          this.canCreate = isAdministrator;
          this.canEdit = isAdministrator;
          this.canDelete = isAdministrator; // Seuls les admins peuvent supprimer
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
    
    console.log('📋 Permissions finales Quais:', {
      canCreate: this.canCreate,
      canEdit: this.canEdit,
      canDelete: this.canDelete
    });
    console.log('=== FIN VERIFICATION PERMISSIONS QUAIS ===');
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
      
      this.canCreate = isAdmin;
      this.canEdit = isAdmin;
      this.canDelete = isAdmin;
      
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

  private loadData(): void {
    this.loading = true;
    this.error = null;

    // ✅ Ajouter un timestamp unique pour éviter le cache
    const timestamp = new Date().getTime();
    const params = { _t: timestamp.toString() };

    // ✅ Charger avec timestamp anti-cache
    forkJoin({
      port: this.portService.getPortById(this.portId),
      quais: this.portService.getQuaisByPortId(this.portId),
      parcs: this.portService.getParcsByPortId(this.portId)
    }).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: ({ port, quais, parcs }) => {
        console.log(`🔧 Données rechargées à ${new Date().toLocaleTimeString()}:`, { port, quais, parcs });
        
        this.port = port;
        this.quais = quais;
        this.allParcs = parcs;
        this.loading = false;
      },
      error: (error) => {
        this.error = 'Erreur lors du chargement des données';
        this.loading = false;
        console.error('Erreur:', error);
      }
    });
  }

  // Actions avec vérifications de permissions renforcées
  openCreateModal(): void {
    if (!this.canCreate) {
      console.warn('Tentative d\'ouverture du modal de création sans permission');
      return;
    }
    
    this.isEditMode = false;
    this.selectedQuai = null;
    this.quaiForm.reset({
      code: this.generateNextQuaiCode(),
      designation: ''
    });
    this.showModal = true;
  }

  editQuai(quai: Quai): void {
    if (!this.canEdit) {
      console.warn('Tentative de modification sans permission');
      return;
    }
    
    this.isEditMode = true;
    this.selectedQuai = quai;
    this.quaiForm.patchValue({
      code: quai.code,
      designation: quai.designation
    });
    this.showModal = true;
  }

  deleteQuai(quai: Quai): void {
    if (!this.canDelete) {
      console.warn('Tentative de suppression sans permission');
      return;
    }

    if (confirm(`Êtes-vous sûr de vouloir supprimer le quai ${quai.designation} ?`)) {
      this.quaiService.deleteQuai(quai.id).subscribe({
        next: () => {
          this.loadData(); // Recharger toutes les données
        },
        error: (error) => {
          console.error('Erreur lors de la suppression:', error);
          alert('Erreur lors de la suppression du quai');
        }
      });
    }
  }

  manageParcs(quai: Quai): void {
    this.router.navigate(['/quais', quai.id, 'parcs']);
  }

  closeModal(): void {
    this.showModal = false;
    this.isEditMode = false;
    this.selectedQuai = null;
    this.quaiForm.reset();
  }

  onSubmit(): void {
    if (this.quaiForm.valid && !this.isSubmitting) {
      // Vérification supplémentaire des permissions avant soumission
      if (this.isEditMode && !this.canEdit) {
        console.warn('Tentative de soumission de modification sans permission');
        return;
      }
      if (!this.isEditMode && !this.canCreate) {
        console.warn('Tentative de soumission de création sans permission');
        return;
      }

      this.isSubmitting = true;

      if (this.isEditMode && this.selectedQuai) {
        const updateRequest: UpdateQuaiRequest = this.quaiForm.value;
        this.quaiService.updateQuai(this.selectedQuai.id, updateRequest).subscribe({
          next: () => {
            this.closeModal();
            this.loadData();
            this.isSubmitting = false;
          },
          error: (error) => {
            console.error('Erreur lors de la mise à jour:', error);
            this.isSubmitting = false;
          }
        });
      } else {
        const createRequest: CreateQuaiRequest = this.quaiForm.value;
        this.portService.createQuai(this.portId, createRequest).subscribe({
          next: () => {
            this.closeModal();
            this.loadData();
            this.isSubmitting = false;
          },
          error: (error) => {
            console.error('Erreur lors de la création:', error);
            this.isSubmitting = false;
          }
        });
      }
    }
  }

  refreshData(): void {
    this.loadData();
  }

  goBack(): void {
    this.router.navigate(['/ports', this.portId]);
  }

  // Getters et utilitaires simplifiés
  getTotalParcs(): number {
    return this.allParcs.length;
  }

  getAverageParcsPerQuai(): number {
    if (this.quais.length === 0) return 0;
    return this.allParcs.length / this.quais.length;
  }

  getRecentQuais(): number {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    return this.quais.filter(q => new Date(q.createdAt) > oneWeekAgo).length;
  }

  getParcsCountForQuai(quaiId: number): number {
    return this.allParcs.filter(parc => parc.quaiId === quaiId).length;
  }

  getDaysSinceCreation(createdAt: Date): number {
    const now = new Date();
    const created = new Date(createdAt);
    const diffTime = Math.abs(now.getTime() - created.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('fr-FR');
  }

  generateNextQuaiCode(): string {
    const existingCodes = this.quais.map(q => q.code);
    let nextNumber = 1;
    
    while (existingCodes.includes(`Q${nextNumber.toString().padStart(2, '0')}`)) {
      nextNumber++;
    }
    
    return `Q${nextNumber.toString().padStart(2, '0')}`;
  }
}