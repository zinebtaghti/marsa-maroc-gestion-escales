import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { PortService } from '../../services/port.service';
import { AuthService } from '../../../../auth/services/auth.service';
import { Port, CreatePortRequest, UpdatePortRequest } from '../../models/port.model';

@Component({
  selector: 'app-port-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="port-form-container">
      <div class="container">
        <div class="form-header">
          <h1>{{ isEditMode ? 'Modifier le port' : 'Créer un nouveau port' }}</h1>
          <button class="btn btn-outline" (click)="goBack()">
            ← Retour
          </button>
        </div>

        <!-- Loading indicator -->
        <div *ngIf="isLoading && isEditMode" class="loading-indicator">
          <div class="spinner"></div>
          <p>Chargement du port...</p>
        </div>

        <!-- Error message -->
        <div *ngIf="errorMessage" class="error-banner">
          <p>{{ errorMessage }}</p>
          <button class="btn btn-primary" (click)="retryLoad()" *ngIf="isEditMode">
            Réessayer
          </button>
        </div>

        <!-- Message d'accès refusé -->
        <div *ngIf="!canSave && !isLoading" class="permission-error">
          <div class="error-icon">🔒</div>
          <h3>Accès Refusé</h3>
          <p>Vous n'avez pas les permissions nécessaires pour {{ isEditMode ? 'modifier' : 'créer' }} des ports.</p>
          <p class="permission-details">Seuls les opérateurs peuvent effectuer cette action.</p>
          <button class="btn btn-primary" (click)="goBack()">
            Retour à la liste
          </button>
        </div>

        <!-- Formulaire - Visible seulement si l'utilisateur a les permissions -->
        <form [formGroup]="portForm" (ngSubmit)="onSubmit()" class="port-form" *ngIf="canSave && (!isLoading || !isEditMode)">
          <div class="form-grid">
            
            <div class="form-group">
              <label for="code">Code du port *</label>
              <input 
                id="code"
                type="text" 
                formControlName="code"
                class="form-control"
                placeholder="Ex: MACAS"
                [readonly]="isEditMode"
                maxlength="10">
              <small class="form-help">
                {{ isEditMode ? 'Le code ne peut pas être modifié' : 'Format recommandé: 2 lettres pays + 3 lettres port (ex: MACAS)' }}
              </small>
              <div *ngIf="portForm.get('code')?.errors && portForm.get('code')?.touched" 
                   class="error-message">
                <div *ngIf="portForm.get('code')?.errors?.['required']">Le code est requis</div>
                <div *ngIf="portForm.get('code')?.errors?.['minlength']">Le code doit contenir au moins 3 caractères</div>
                <div *ngIf="portForm.get('code')?.errors?.['maxlength']">Le code ne peut pas dépasser 10 caractères</div>
                <div *ngIf="portForm.get('code')?.errors?.['pattern']">Le code ne doit contenir que des lettres et chiffres</div>
              </div>
            </div>

            <div class="form-group">
              <label for="designation">Nom du port *</label>
              <input 
                id="designation"
                type="text" 
                formControlName="designation"
                class="form-control"
                placeholder="Ex: Port de Casablanca"
                maxlength="255">
              <div *ngIf="portForm.get('designation')?.errors && portForm.get('designation')?.touched" 
                   class="error-message">
                <div *ngIf="portForm.get('designation')?.errors?.['required']">Le nom est requis</div>
                <div *ngIf="portForm.get('designation')?.errors?.['minlength']">Le nom doit contenir au moins 3 caractères</div>
                <div *ngIf="portForm.get('designation')?.errors?.['maxlength']">Le nom ne peut pas dépasser 255 caractères</div>
              </div>
            </div>

          </div>

          <div class="form-actions" *ngIf="canSave">
            <button type="button" class="btn btn-secondary" (click)="goBack()" [disabled]="isSaving">
              Annuler
            </button>
            <button 
              type="submit" 
              class="btn btn-primary"
              [disabled]="portForm.invalid || isSaving">
              <span *ngIf="isSaving" class="spinner-inline"></span>
              {{ isSaving ? 'Enregistrement...' : (isEditMode ? 'Modifier' : 'Créer') }}
            </button>
          </div>
        </form>

        <!-- Success message -->
        <div *ngIf="successMessage" class="success-banner">
          <p>{{ successMessage }}</p>
        </div>

        <!-- Code suggestion helper -->
        <div class="code-helper" *ngIf="!isEditMode && !isLoading && canSave">
          <h3>💡 Aide pour le code</h3>
          <p>Le code du port suit la convention internationale :</p>
          <ul>
            <li><strong>Recommandé :</strong> 2 lettres pays + 3 lettres ville/port</li>
            <li><strong>Format :</strong> Lettres majuscules et chiffres uniquement</li>
            <li><strong>Longueur :</strong> Entre 3 et 10 caractères</li>
          </ul>
          <p><strong>Exemples :</strong></p>
          <ul>
            <li>MACAS - Port de Casablanca, Maroc</li>
            <li>MATAN - Port de Tanger, Maroc</li>
            <li>MAAGA - Port d'Agadir, Maroc</li>
            <li>FRMAR - Port de Marseille, France</li>
          </ul>
        </div>
      </div>
    </div>
  `,
  styleUrls: ['./port-form.component.scss']
})
export class PortFormComponent implements OnInit {
  portForm: FormGroup;
  isEditMode = false;
  isLoading = false;
  isSaving = false;
  portId: number | null = null;
  errorMessage: string | null = null;
  successMessage: string | null = null;
  
  // Permissions
  canSave = false;

  constructor(
    private fb: FormBuilder,
    private portService: PortService,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.portForm = this.fb.group({
      code: ['', [
        Validators.required, 
        Validators.minLength(3),
        Validators.maxLength(10),
        Validators.pattern(/^[A-Z0-9]+$/)
      ]],
      designation: ['', [
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(255)
      ]]
    });

    console.log('[PortFormComponent] Component initialized');
  }

  ngOnInit(): void {
    this.checkPermissions();
    
    const id = this.route.snapshot.paramMap.get('id');
    if (id && id !== 'new') {
      this.isEditMode = true;
      this.portId = +id;
      if (this.canSave) {
        this.loadPort();
      }
    } else {
      console.log('[PortFormComponent] Mode création activé');
    }
  }

  private checkPermissions(): void {
    console.log('🔍 === DEBUT VERIFICATION PERMISSIONS PORT FORM ===');
    
    try {
      const currentUser = this.authService.getCurrentUser();
      console.log('Current user:', currentUser);
      
      if (currentUser) {
        let isOperator = false;
        let roleFound = false;
        
        // Méthode 1: Vérifier la propriété 'role' (string unique)
       if ((currentUser as any).role) {
  const userRole = (currentUser as any).role;
  console.log('Role found:', userRole);
  isOperator = userRole === 'OPERATOR';
  roleFound = true;
}

        
        console.log('Role detection results:', {
          roleFound,
          isOperator
        });
        
        if (roleFound) {
          // Seuls les OPERATOR peuvent créer/modifier des ports
          this.canSave = isOperator;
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
    
    console.log('📋 Permissions finales Port Form:', { canSave: this.canSave });
    console.log('=== FIN VERIFICATION PERMISSIONS PORT FORM ===');
  }

  /**
   * Permissions de fallback utilisant les méthodes du service d'authentification
   */
  private setFallbackPermissions(): void {
    console.log('🔧 Utilisation des méthodes de fallback du service auth');
    
    try {
      // Utiliser les méthodes du service d'authentification comme fallback
      const isOperator = this.authService.isOperator();
      
      console.log('Fallback permissions from AuthService:', {
        isOperator: isOperator
      });
      
      this.canSave = isOperator;
      
      console.log('✅ Permissions de fallback appliquées');
      
    } catch (fallbackError) {
      console.error('❌ Erreur lors des permissions de fallback:', fallbackError);
      // En dernier recours, permissions temporaires pour développement
      this.canSave = true;
      console.log('🚨 Permissions temporaires de développement appliquées');
    }
  }

  loadPort(): void {
    if (this.portId) {
      console.log(`[PortFormComponent] Chargement du port ID: ${this.portId}`);
      this.isLoading = true;
      this.errorMessage = null;
      
      this.portService.getPortById(this.portId).subscribe({
        next: (port) => {
          console.log('[PortFormComponent] Port chargé:', port);
          this.portForm.patchValue({
            code: port.code,
            designation: port.designation
          });
          this.isLoading = false;
        },
        error: (error) => {
          console.error('[PortFormComponent] Erreur lors du chargement du port:', error);
          this.errorMessage = 'Erreur lors du chargement du port. Veuillez réessayer.';
          this.isLoading = false;
        }
      });
    }
  }

  retryLoad(): void {
    this.loadPort();
  }

  onSubmit(): void {
    if (!this.canSave) {
      console.warn('[PortFormComponent] Tentative de soumission sans permissions');
      return;
    }

    if (this.portForm.valid) {
      console.log('[PortFormComponent] Soumission du formulaire:', this.portForm.value);
      
      this.isSaving = true;
      this.errorMessage = null;
      this.successMessage = null;
      
      if (this.isEditMode && this.portId) {
        // Mode modification
        const updateRequest: UpdatePortRequest = {
          code: this.portForm.value.code,
          designation: this.portForm.value.designation
        };
        
        console.log('[PortFormComponent] Mise à jour du port:', updateRequest);
        
        this.portService.updatePort(this.portId, updateRequest).subscribe({
          next: (updatedPort) => {
            console.log('[PortFormComponent] Port mis à jour avec succès:', updatedPort);
            this.successMessage = 'Port mis à jour avec succès !';
            this.isSaving = false;
            
            // Redirection après 1.5 secondes
            setTimeout(() => {
              this.router.navigate(['/ports']);
            }, 1500);
          },
          error: (error) => {
            console.error('[PortFormComponent] Erreur lors de la mise à jour:', error);
            this.handleSubmitError(error);
          }
        });
      } else {
        // Mode création
        const createRequest: CreatePortRequest = {
          code: this.portForm.value.code.toUpperCase(), // Assurer le format majuscule
          designation: this.portForm.value.designation.trim()
        };
        
        console.log('[PortFormComponent] Création du port:', createRequest);
        
        this.portService.createPort(createRequest).subscribe({
          next: (createdPort) => {
            console.log('[PortFormComponent] Port créé avec succès:', createdPort);
            this.successMessage = `Port "${createdPort.designation}" créé avec succès !`;
            this.isSaving = false;
            
            // Redirection après 1.5 secondes
            setTimeout(() => {
              this.router.navigate(['/ports']);
            }, 1500);
          },
          error: (error) => {
            console.error('[PortFormComponent] Erreur lors de la création:', error);
            this.handleSubmitError(error);
          }
        });
      }
    } else {
      console.warn('[PortFormComponent] Formulaire invalide:', this.portForm.errors);
      this.markFormGroupTouched();
    }
  }

  private handleSubmitError(error: any): void {
    this.isSaving = false;
    
    if (error.status === 409) {
      this.errorMessage = 'Un port avec ce code existe déjà. Veuillez choisir un autre code.';
    } else if (error.status === 400) {
      this.errorMessage = 'Données invalides. Veuillez vérifier le formulaire.';
    } else if (error.status === 403) {
      this.errorMessage = 'Accès refusé. Vous n\'avez pas les permissions nécessaires.';
    } else if (error.status === 500) {
      this.errorMessage = 'Erreur serveur. Veuillez réessayer plus tard.';
    } else {
      this.errorMessage = 'Une erreur est survenue. Veuillez réessayer.';
    }
  }

  private markFormGroupTouched(): void {
    Object.keys(this.portForm.controls).forEach(key => {
      this.portForm.get(key)?.markAsTouched();
    });
  }

  goBack(): void {
    console.log('[PortFormComponent] Retour à la liste des ports');
    this.router.navigate(['/ports']);
  }

  // Getters pour faciliter l'accès aux contrôles du formulaire
  get codeControl() { return this.portForm.get('code'); }
  get designationControl() { return this.portForm.get('designation'); }
}