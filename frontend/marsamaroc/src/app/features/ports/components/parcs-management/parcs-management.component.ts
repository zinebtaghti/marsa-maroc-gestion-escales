import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { MicroserviceManagerService } from '../../../../core/services/microservice-manager.service';

import { PortService } from '../../services/port.service';
import { QuaiService } from '../../services/quai.service';
import { ParcService } from '../../services/parc.service';
import { AuthService } from '../../../../auth/services/auth.service';
import { Port } from '../../models/port.model';
import { Quai } from '../../models/quai.model';
import { Parc, CreateParcRequest, UpdateParcRequest } from '../../models/parc.model';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-parcs-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, FormsModule],
  template: `
    <div class="parcs-management-container">
      <!-- Card principale - EXACTEMENT comme terminaux -->
      <div class="main-card">
        
        <!-- Header moderne - EXACTEMENT comme terminaux -->
        <div class="management-header">
          <div class="header-content">
            <div class="header-title">
              <div class="marsa-logo">🏭</div>
              <div class="title-info" *ngIf="port">
                <h1>Gestion des Parcs - {{ port.designation }}</h1>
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
  <!-- Bouton Nouveau Parc - Masqué si pas de permission -->
  <button 
    *ngIf="canCreate"
    class="btn btn-primary"
    (click)="openCreateModal()">
    ➕ Nouveau Parc
  </button>
</div>
          </div>
        </div>

        <!-- Sélecteur de quai dans le style terminaux -->
        <div class="filters-section" *ngIf="quais.length > 0">
          <div class="filters-row">
            <div class="filter-group">
              <label for="selectedQuai">Filtrer par quai</label>
              <select 
                id="selectedQuai"
                [(ngModel)]="selectedQuaiId"
                (ngModelChange)="onQuaiFilterChange()"
                class="form-control">
                <option value="">Tous les quais</option>
                <option *ngFor="let quai of quais" [value]="quai.id">
                  {{ quai.code }} - {{ quai.designation }}
                </option>
              </select>
            </div>
          </div>

          <!-- Résumé des résultats -->
          <div class="results-summary">
            <span class="results-count">
              {{ filteredParcs.length }} parc(s) 
              <span *ngIf="selectedQuaiId">du quai sélectionné</span>
              <span *ngIf="!selectedQuaiId">au total</span>
            </span>
          </div>
        </div>

        <!-- Statistiques des parcs -->
        <div class="parcs-stats" *ngIf="filteredParcs.length > 0">
          <div class="stat-card">
            <span class="stat-number">{{ filteredParcs.length }}</span>
            <span class="stat-label">Parcs {{ selectedQuaiId ? 'du quai' : 'totaux' }}</span>
          </div>
          <div class="stat-card">
            <span class="stat-number">{{ getQuaisWithParcs() }}</span>
            <span class="stat-label">Quais avec parcs</span>
          </div>
          <div class="stat-card">
            <span class="stat-number">{{ getAverageParcsPerQuai() | number:'1.0-1' }}</span>
            <span class="stat-label">Parcs/Quai moyen</span>
          </div>
          <div class="stat-card">
            <span class="stat-number">{{ getRecentParcs() }}</span>
            <span class="stat-label">Créés récemment</span>
          </div>
        </div>

        <!-- Loading -->
        <div *ngIf="loading" class="loading-indicator">
          <div class="spinner"></div>
          <p>Chargement des parcs...</p>
        </div>

        <!-- Liste des parcs -->
        <div *ngIf="!loading && filteredParcs.length > 0" class="parcs-grid">
          <div 
            *ngFor="let parc of filteredParcs" 
            class="parc-card"
            [class.selected]="selectedParc?.id === parc.id"
            (click)="selectParc(parc)">
            
            <!-- Header du parc -->
            <div class="parc-header">
              <div class="parc-info">
                <span class="parc-code">{{ parc.code }}</span>
                <h3>{{ parc.designation }}</h3>
                <span class="parc-quai">Quai: {{ getQuaiName(parc.quaiId) }}</span>
                <span class="parc-id">ID: {{ parc.id }}</span>
              </div>
              <div class="selection-indicator" *ngIf="selectedParc?.id === parc.id">
                <span class="selected-badge">✓ Sélectionné</span>
              </div>
            </div>

            <!-- Informations du parc -->
            <div class="parc-details">
              <div class="detail-row">
                <span class="detail-label">Créé le:</span>
                <span class="detail-value">{{ formatDate(parc.createdAt) }}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Créé par:</span>
                <span class="detail-value">{{ parc.createdBy }}</span>
              </div>
              <div class="detail-row" *ngIf="parc.updatedAt !== parc.createdAt">
                <span class="detail-label">Modifié le:</span>
                <span class="detail-value">{{ formatDate(parc.updatedAt) }}</span>
              </div>
              <div class="detail-row" *ngIf="parc.updatedAt !== parc.createdAt">
                <span class="detail-label">Modifié par:</span>
                <span class="detail-value">{{ parc.updatedBy }}</span>
              </div>
            </div>

            <!-- Métriques du parc -->
            <div class="parc-metrics">
              <div class="metric-info">
                <span class="metric-icon">🏗️</span>
                <span class="metric-text">Quai {{ getQuaiCode(parc.quaiId) }}</span>
              </div>
              <div class="metric-info" *ngIf="getDaysSinceCreation(parc.createdAt) < 7">
                <span class="metric-icon">🆕</span>
                <span class="metric-text">Nouveau</span>
              </div>
              <div class="metric-info" *ngIf="parc.updatedAt !== parc.createdAt">
                <span class="metric-icon">✏️</span>
                <span class="metric-text">Modifié</span>
              </div>
            </div>

            <!-- Actions - TOUS BLEUS comme terminaux -->
            <div class="parc-actions">
  <button 
    class="action-btn"
    (click)="viewParcDetails(parc); $event.stopPropagation()"
    title="Voir détails">
    👁️
  </button>
  <!-- Bouton Modifier - Masqué si pas de permission -->
  <button 
    *ngIf="canEdit"
    class="action-btn"
    (click)="editParc(parc); $event.stopPropagation()"
    title="Modifier">
    ✏️
  </button>
  <!-- Bouton Supprimer - Masqué si pas de permission -->
  <button 
    *ngIf="canDelete"
    class="action-btn danger"
    (click)="deleteParc(parc); $event.stopPropagation()"
    [title]="getDeleteButtonTitle(parc)">
    🗑️
  </button>
</div>

            <!-- Menu contextuel pour parc sélectionné -->
            <div class="parc-context-menu" *ngIf="selectedParc?.id === parc.id">
  <div class="context-menu-actions">
    <!-- Bouton Modifier - Masqué si pas de permission -->
    <button 
      *ngIf="canEdit"
      class="context-btn"
      (click)="editParc(parc); $event.stopPropagation()">
      <span class="btn-icon">✏️</span>
      <span class="btn-text">Modifier</span>
    </button>
    <!-- Bouton Dupliquer - Masqué si pas de permission -->
    <button 
      *ngIf="canCreate"
      class="context-btn"
      (click)="duplicateParc(parc); $event.stopPropagation()">
      <span class="btn-icon">📋</span>
      <span class="btn-text">Dupliquer</span>
    </button>
    <!-- Bouton Déplacer - Masqué si pas de permission ou si un seul quai -->
    <button 
      *ngIf="canEdit && quais.length > 1"
      class="context-btn"
      (click)="moveParcToQuai(parc); $event.stopPropagation()">
      <span class="btn-icon">🔄</span>
      <span class="btn-text">Déplacer</span>
    </button>
    <!-- Bouton Supprimer - Masqué si pas de permission -->
    <button 
      *ngIf="canDelete"
      class="context-btn danger"
      (click)="deleteParc(parc); $event.stopPropagation()">
      <span class="btn-icon">🗑️</span>
      <span class="btn-text">Supprimer</span>
    </button>
  </div>
</div>
          </div>
        </div>

        <!-- Actions en lot pour parcs sélectionnés -->
        <div class="bulk-actions" *ngIf="selectedParc">
  <div class="bulk-actions-bar">
    <div class="bulk-info">
      <span class="bulk-count">1 parc sélectionné</span>
      <button class="btn-clear" (click)="clearSelection()">✕ Désélectionner</button>
    </div>
    <div class="bulk-buttons">
      <!-- Bouton Modifier - Masqué si pas de permission -->
      <button 
        *ngIf="canEdit"
        class="btn btn-secondary"
        (click)="editParc(selectedParc!)">
        ✏️ Modifier
      </button>
      <!-- Bouton Dupliquer - Masqué si pas de permission -->
      <button 
        *ngIf="canCreate"
        class="btn btn-secondary"
        (click)="duplicateParc(selectedParc!)">
        📋 Dupliquer
      </button>
      <!-- Bouton Déplacer - Masqué si pas de permission ou si un seul quai -->
      <button 
        *ngIf="canEdit && quais.length > 1"
        class="btn btn-secondary"
        (click)="moveParcToQuai(selectedParc!)">
        🔄 Déplacer
      </button>
      <!-- Bouton Supprimer - Masqué si pas de permission -->
      <button 
        *ngIf="canDelete"
        class="btn btn-danger"
        (click)="deleteParc(selectedParc!)">
        🗑️ Supprimer
      </button>
    </div>
  </div>
</div>


        <!-- Message aucun parc - VERSION CORRIGÉE -->
<div *ngIf="!loading && filteredParcs.length === 0" class="no-parcs">
  <div class="no-parcs-content">
    <span class="no-results-icon">📦</span>
    <h3>{{ selectedQuaiId ? 'Aucun parc dans ce quai' : 'Aucun parc configuré' }}</h3>
    
    <!-- Message adapté selon les permissions -->
    <p *ngIf="canCreate">
      {{ selectedQuaiId ? 'Ce quai ne dispose pas encore de parcs.' : 'Ce port ne dispose pas encore de parcs.' }} 
      Commencez par créer le premier parc.
    </p>
    
    <p *ngIf="!canCreate">
      {{ selectedQuaiId ? 'Ce quai ne dispose pas encore de parcs.' : 'Ce port ne dispose pas encore de parcs.' }}
    </p>
    
    <!-- Bouton créer - Visible seulement si l'utilisateur peut créer -->
    <button 
      *ngIf="canCreate"
      class="btn btn-primary"
      (click)="openCreateModal()">
      ➕ Créer le premier parc
    </button>
    
    <!-- Message alternatif si l'utilisateur ne peut pas créer -->
    <p *ngIf="!canCreate" class="no-permission-message">
      Contactez un administrateur pour créer des parcs.
    </p>
  </div>
</div>

      </div>
    </div>

    <!-- Modal de création/édition -->
    <div *ngIf="showModal" class="modal-overlay" (click)="closeModal()">
      <div class="modal-content" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h2>{{ isEditMode ? 'Modifier le parc' : 'Créer un nouveau parc' }}</h2>
          <button class="modal-close" (click)="closeModal()">✕</button>
        </div>
        
        <div class="modal-body">
          <form [formGroup]="parcForm" (ngSubmit)="onSubmit()" class="parc-form">
            
            <div class="form-grid">
              <div class="form-group">
                <label for="quaiId">Quai *</label>
                <select 
                  id="quaiId"
                  formControlName="quaiId"
                  class="form-control"
                  [disabled]="isEditMode">
                  <option value="">Sélectionner un quai</option>
                  <option *ngFor="let quai of quais" [value]="quai.id">
                    {{ quai.code }} - {{ quai.designation }}
                  </option>
                </select>
              </div>

              <div class="form-group">
                <label for="code">Code du parc *</label>
                <input 
                  id="code"
                  type="text" 
                  formControlName="code"
                  class="form-control"
                  placeholder="Ex: P01"
                  [readonly]="isEditMode">
                <small class="form-help">Format: P + 2 chiffres (P01, P02, etc.)</small>
              </div>

              <div class="form-group full-width">
                <label for="designation">Nom du parc *</label>
                <input 
                  id="designation"
                  type="text" 
                  formControlName="designation"
                  class="form-control"
                  placeholder="Ex: Parc Conteneurs Nord">
              </div>
            </div>

            <div class="form-actions">
              <button type="button" class="btn btn-secondary" (click)="closeModal()">
                Annuler
              </button>
              <button 
                type="submit" 
                class="btn btn-primary"
                [disabled]="parcForm.invalid || isSubmitting">
                {{ isSubmitting ? 'Enregistrement...' : (isEditMode ? 'Modifier' : 'Créer') }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `,
  styleUrls: ['./parcs-management.component.scss']
})
export class ParcsManagementComponent implements OnInit, OnDestroy {
  
  port: Port | null = null;
  quais: Quai[] = [];
  parcs: Parc[] = [];
  filteredParcs: Parc[] = [];
  portId: number = 0;
  selectedQuaiId: number | string = '';
  loading = false;
  error: string | null = null;

  // Modal state
  showModal = false;
  isEditMode = false;
  isSubmitting = false;
  selectedParc: Parc | null = null;

  // Form simplifié
  parcForm: FormGroup;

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
    private parcService: ParcService,
    private authService: AuthService,
    private microserviceManager: MicroserviceManagerService,
    private fb: FormBuilder
  ) {
    // Formulaire simplifié selon la structure BDD
    this.parcForm = this.fb.group({
      quaiId: ['', Validators.required],
      code: ['', [Validators.required, Validators.pattern(/^P\d{2,3}$/)]],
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
    console.log('🔍 === DEBUT VERIFICATION PERMISSIONS PARCS (STRICT) ===');
    
    // Initialiser à false par défaut
    this.canCreate = false;
    this.canEdit = false;
    this.canDelete = false;
    
    try {
      const currentUser = this.authService.getCurrentUser();
      console.log('Current user:', currentUser);
      
      if (currentUser) {
        let userRole: string | null = null;
        
        // Méthode 1: Vérifier la propriété 'role' (string unique)
        if ((currentUser as any).role && typeof (currentUser as any).role === 'string') {
          userRole = (currentUser as any).role;
          console.log('Single role found:', userRole);
        }
        
        // Méthode 2: Vérifier la propriété 'roles' (array) - prendre le premier
        else if (currentUser.roles && Array.isArray(currentUser.roles) && currentUser.roles.length > 0) {
          userRole = currentUser.roles[0]; // Prendre le premier rôle
          console.log('First role from array:', userRole);
        }
        
        console.log('Final role to check:', userRole);
        
        // Appliquer les permissions STRICTEMENT selon le rôle
        if (userRole === 'ADMINISTRATOR') {
          console.log('✅ User is ADMINISTRATOR - full permissions');
          this.canCreate = true;
          this.canEdit = true;
          this.canDelete = true;
        } else if (userRole === 'OPERATOR') {
          console.log('✅ User is OPERATOR - limited permissions');
          this.canCreate = true;
          this.canEdit = true;
          this.canDelete = false; // OPERATOR ne peut pas supprimer
        } else {
          console.log('❌ User has unknown role or no role - no permissions');
          // Laisser les permissions à false
        }
        
      } else {
        console.log('❌ No current user - no permissions');
        // Laisser les permissions à false
      }
    } catch (error) {
      console.error('🔧 Erreur vérification permissions:', error);
      // En cas d'erreur, laisser les permissions à false (sécurité)
    }
    
    console.log('📋 Permissions finales Parcs (STRICT):', {
      canCreate: this.canCreate,
      canEdit: this.canEdit,
      canDelete: this.canDelete
    });
    console.log('=== FIN VERIFICATION PERMISSIONS PARCS (STRICT) ===');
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
        this.parcs = parcs;
        this.applyQuaiFilter();
        this.loading = false;
      },
      error: (error) => {
        this.error = 'Erreur lors du chargement des données';
        this.loading = false;
        console.error('Erreur:', error);
      }
    });
  }

  // ========== GESTION DE LA SÉLECTION ==========
  selectParc(parc: Parc): void {
    if (this.selectedParc?.id === parc.id) {
      this.selectedParc = null; // Désélectionner si déjà sélectionné
    } else {
      this.selectedParc = parc; // Sélectionner le nouveau parc
    }
  }

  clearSelection(): void {
    this.selectedParc = null;
  }

  onQuaiFilterChange(): void {
    this.applyQuaiFilter();
    // Désélectionner si le parc sélectionné n'est plus visible après filtrage
    if (this.selectedParc && this.selectedQuaiId && this.selectedParc.quaiId !== +this.selectedQuaiId) {
      this.selectedParc = null;
    }
  }

  private applyQuaiFilter(): void {
    if (this.selectedQuaiId) {
      this.filteredParcs = this.parcs.filter(p => p.quaiId === +this.selectedQuaiId);
    } else {
      this.filteredParcs = [...this.parcs];
    }
  }

  // ========== ACTIONS CRUD ==========
  openCreateModal(): void {
    if (!this.canCreate) return;
    
    this.isEditMode = false;
    this.selectedParc = null;
    this.parcForm.reset({
      quaiId: this.selectedQuaiId || '',
      code: this.generateNextParcCode(),
      designation: ''
    });
    this.showModal = true;
  }

  editParc(parc: Parc): void {
    if (!this.canEdit) return;
    
    this.isEditMode = true;
    this.selectedParc = parc;
    this.parcForm.patchValue({
      quaiId: parc.quaiId,
      code: parc.code,
      designation: parc.designation
    });
    this.showModal = true;
  }

  deleteParc(parc: Parc): void {
    if (!this.canDelete) return;

    // Confirmation de suppression
    if (confirm(`Êtes-vous sûr de vouloir supprimer le parc "${parc.designation}" ?\n\nCette action est irréversible.`)) {
      this.parcService.deleteParc(parc.id).subscribe({
        next: () => {
          console.log('✅ Parc supprimé avec succès');
          // Désélectionner si c'était le parc sélectionné
          if (this.selectedParc?.id === parc.id) {
            this.selectedParc = null;
          }
          this.loadData(); // Recharger toutes les données
        },
        error: (error) => {
          console.error('❌ Erreur lors de la suppression:', error);
          
          // Gestion spécifique des erreurs
          if (error.status === 409) {
            // Erreur de conflit
            const errorMessage = error.error?.message || 'Le parc est utilisé et ne peut pas être supprimé';
            alert(`❌ Suppression refusée\n\n${errorMessage}\n\nVeuillez vérifier les dépendances du parc.`);
          } else if (error.status === 404) {
            alert('❌ Parc introuvable\n\nLe parc a peut-être déjà été supprimé par un autre utilisateur.');
            this.loadData(); // Refresh pour voir l'état actuel
          } else if (error.status === 403) {
            alert('❌ Accès refusé\n\nVous n\'avez pas les permissions nécessaires pour supprimer ce parc.');
          } else {
            alert(`❌ Erreur lors de la suppression\n\nErreur technique: ${error.status}\n\nVeuillez réessayer ou contacter l'administrateur.`);
          }
        }
      });
    }
  }

  duplicateParc(parc: Parc): void {
    if (!this.canCreate) return;
    
    this.isEditMode = false;
    this.selectedParc = null;
    this.parcForm.patchValue({
      quaiId: parc.quaiId,
      code: this.generateNextParcCode(),
      designation: parc.designation + ' (Copie)'
    });
    this.showModal = true;
  }

  // Nouvelle fonctionnalité : déplacer un parc vers un autre quai
  moveParcToQuai(parc: Parc): void {
    if (!this.canEdit || this.quais.length <= 1) return;

    const currentQuai = this.quais.find(q => q.id === parc.quaiId);
    const otherQuais = this.quais.filter(q => q.id !== parc.quaiId);
    
    if (otherQuais.length === 0) {
      alert('Aucun autre quai disponible pour le déplacement.');
      return;
    }

    // Créer les options pour la sélection
    const quaiOptions = otherQuais.map(q => `${q.code} - ${q.designation}`).join('\n');
    const newQuaiCode = prompt(
      `Déplacer le parc "${parc.designation}" du quai "${currentQuai?.code}" vers quel quai ?\n\nQuais disponibles :\n${quaiOptions}\n\nEntrez le code du quai de destination :`
    );

    if (newQuaiCode) {
      const targetQuai = this.quais.find(q => q.code === newQuaiCode.trim());
      if (targetQuai) {
        const updateRequest: UpdateParcRequest = {
          quaiId: targetQuai.id,
          code: parc.code,
          designation: parc.designation
        };

        this.parcService.updateParc(parc.id, updateRequest).subscribe({
          next: () => {
            console.log(`✅ Parc déplacé vers le quai ${targetQuai.code}`);
            this.loadData();
          },
          error: (error) => {
            console.error('❌ Erreur lors du déplacement:', error);
            alert('Erreur lors du déplacement du parc');
          }
        });
      } else {
        alert('Code de quai invalide. Déplacement annulé.');
      }
    }
  }

  viewParcDetails(parc: Parc): void {
    const quaiInfo = this.getQuaiName(parc.quaiId);
    const createdDate = this.formatDate(parc.createdAt);
    const updatedDate = parc.updatedAt !== parc.createdAt ? this.formatDate(parc.updatedAt) : 'Jamais modifié';
    
    const details = `
📦 DÉTAILS DU PARC

🏷️ Code: ${parc.code}
📝 Nom: ${parc.designation}
🏗️ Quai: ${quaiInfo}
🆔 ID: ${parc.id}

📅 Créé le: ${createdDate}
👤 Créé par: ${parc.createdBy}
📅 Modifié le: ${updatedDate}
${parc.updatedAt !== parc.createdAt ? `👤 Modifié par: ${parc.updatedBy}` : ''}

🕒 Âge: ${this.getDaysSinceCreation(parc.createdAt)} jour(s)
    `.trim();

    alert(details);
  }

  closeModal(): void {
    this.showModal = false;
    this.isEditMode = false;
    this.selectedParc = null;
    this.parcForm.reset();
  }

  onSubmit(): void {
    if (this.parcForm.valid && !this.isSubmitting) {
      this.isSubmitting = true;

      const createRequest: CreateParcRequest = this.parcForm.value;
      const quaiId = +this.parcForm.get('quaiId')!.value;
      
      // 🔍 DEBUG
      console.log('🔧 === DEBUG CRÉATION PARC (avec MicroserviceManager) ===');
      console.log('🔧 Form valid:', this.parcForm.valid);
      console.log('🔧 Form value:', this.parcForm.value);
      console.log('🔧 QuaiId (number):', quaiId, typeof quaiId);
      console.log('🔧 CreateRequest:', createRequest);
      console.log('🔧 URL sera:', `http://localhost:8082/api/quais/${quaiId}/parcs`);
      console.log('🔧 === FIN DEBUG ===');

      if (this.isEditMode && this.selectedParc) {
        // Mode édition - utiliser ParcService (ou MicroserviceManager aussi)
        const updateRequest: UpdateParcRequest = this.parcForm.value;
        this.parcService.updateParc(this.selectedParc.id, updateRequest).subscribe({
          next: () => {
            this.closeModal();
            this.loadData();
            this.isSubmitting = false;
          },
          error: (error) => {
            console.error('🔧 Erreur lors de la mise à jour:', error);
            this.isSubmitting = false;
          }
        });
      } else {
        this.microserviceManager.post<Parc>(
          'port', 
          `/api/quais/${quaiId}/parcs`, 
          createRequest
        ).subscribe({
          next: (response) => {
            console.log('🔧 ✅ Parc créé avec succès:', response);
            
            // ✅ SOLUTION: Recharger TOUTES les données comme dans quais-management
            this.closeModal();
            this.loadData(); // ← Exactement comme dans quais-management
            this.isSubmitting = false;
          },
          error: (error) => {
            console.error('🔧 ❌ Erreur lors de la création:', error);
            this.isSubmitting = false;
            alert(`Erreur lors de la création du parc: ${error.userMessage || error.message || 'Erreur inconnue'}`);
          }
        });
      }
    } else {
      console.log('🔧 Form invalid ou déjà en cours de soumission');
      console.log('🔧 Form errors:', this.parcForm.errors);
    }
  }

  refreshData(): void {
    this.loadData();
  }

  goBack(): void {
    this.router.navigate(['/ports', this.portId]);
  }

  // ========== MÉTHODES UTILITAIRES ==========
  getQuaisWithParcs(): number {
    const quaiIds = new Set(this.filteredParcs.map(p => p.quaiId));
    return quaiIds.size;
  }

  getAverageParcsPerQuai(): number {
    if (this.quais.length === 0) return 0;
    return this.filteredParcs.length / this.quais.length;
  }

  getRecentParcs(): number {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    return this.filteredParcs.filter(p => new Date(p.createdAt) > oneWeekAgo).length;
  }

  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('fr-FR');
  }

  getQuaiName(quaiId: number): string {
    const quai = this.quais.find(q => q.id === quaiId);
    return quai ? `${quai.code} - ${quai.designation}` : 'Quai inconnu';
  }

  getQuaiCode(quaiId: number): string {
    const quai = this.quais.find(q => q.id === quaiId);
    return quai ? quai.code : '?';
  }

  getDaysSinceCreation(createdAt: Date): number {
    const now = new Date();
    const created = new Date(createdAt);
    const diffTime = Math.abs(now.getTime() - created.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  getDeleteButtonTitle(parc: Parc): string {
    if (!this.canDelete) {
      return 'Vous n\'avez pas les permissions pour supprimer';
    }
    return 'Supprimer le parc';
  }

  generateNextParcCode(): string {
    const existingCodes = this.parcs.map(p => p.code);
    let nextNumber = 1;
    
    while (existingCodes.includes(`P${nextNumber.toString().padStart(2, '0')}`)) {
      nextNumber++;
    }
    
    return `P${nextNumber.toString().padStart(2, '0')}`;
  }
}