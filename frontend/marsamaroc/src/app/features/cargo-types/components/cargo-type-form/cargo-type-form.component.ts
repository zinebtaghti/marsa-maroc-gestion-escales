// src/app/features/cargo-types/components/cargo-type-form/cargo-type-form.component.ts

import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';

import { CargoTypeService } from '../../services/cargo-type.service';
import { AuthService } from '../../../../auth/services/auth.service';
import { UserProfile } from '../../../../auth/models/user-profile.model';
import { 
  CargoType, 
  CargoTypeCode, 
  CreateCargoTypeRequest, 
  UpdateCargoTypeRequest,
  getCargoTypeLabel, 
  getCargoTypeIcon, 
  getCargoTypeColor 
} from '../../models/cargo-type.model';

// Interface pour les suggestions de codes
interface CodeSuggestion {
  code: string;
  label: string;
  icon: string;
}

@Component({
  selector: 'app-cargo-type-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './cargo-type-form.component.html',
  styleUrls: ['./cargo-type-form.component.scss']
})
export class CargoTypeFormComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  
  // Formulaire
  cargoTypeForm: FormGroup;
  
  // États
  loading = false;
  saving = false;
  error: string | null = null;
  isEditMode = false;
  
  // Données
  cargoTypeId: number | null = null;
  existingCargoType: CargoType | null = null;
  
  // Options et suggestions - SEULEMENT les codes enum existants
  readonly cargoTypeCodes = Object.values(CargoTypeCode);
  readonly codeSuggestions: CodeSuggestion[] = [
    { code: 'DIV', label: 'Divers', icon: '📦' },
    { code: 'ROR', label: 'Roll-on/Roll-off', icon: '🚛' },
    { code: 'CNT', label: 'Conteneurs', icon: '📦' }
  ];
  
  // Permissions
  canSave = false;

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private cargoTypeService: CargoTypeService,
    private authService: AuthService
  ) {
    this.cargoTypeForm = this.createForm();
  }

  ngOnInit(): void {
    this.checkAuthStatus();
    this.determineMode();
    this.setupFormValidation();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // === INITIALISATION ===

  /**
   * Vérification du statut d'authentification
   */
  private checkAuthStatus(): void {
    console.log('🔍 === DEBUT VERIFICATION AUTH STATUS FORM ===');
    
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
          console.log('✅ Utilisateur chargé dans form:', user);
          this.checkUserPermissions(user);
        },
        error: (error) => {
          console.error('❌ Erreur lors du chargement du profil:', error);
          this.setErrorAndRedirect('Erreur de chargement du profil utilisateur');
        }
      });
    } else {
      console.log('ℹ️ Utilisateur non connecté');
      this.setErrorAndRedirect('Vous devez être connecté pour accéder à cette page');
    }
    
    console.log('=== FIN VERIFICATION AUTH STATUS FORM ===');
  }

  private checkUserPermissions(user?: UserProfile): void {
    console.log('🔍 === VÉRIFICATION PERMISSIONS CARGO-TYPE FORM ===');
    
    try {
      const currentUser = user || this.authService.getCurrentUser();
      console.log('Current user object:', currentUser);
      console.log('User keys:', Object.keys(currentUser || {}));
      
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
          // Seul l'OPERATOR peut créer/modifier
          this.canSave = isOperator;
        } else {
          console.log('⚠️ Aucun rôle trouvé - essai des méthodes de fallback');
          this.setFallbackPermissions();
        }
        
      } else {
        console.log('⚠️ Pas d\'utilisateur ou de rôles');
        this.canSave = false;
      }
    } catch (error) {
      console.error('🔧 Erreur vérification permissions:', error);
      this.setFallbackPermissions();
    }
    
    console.log('📋 Permissions finales:', { canSave: this.canSave });
    console.log('=======================================');
    
    if (!this.canSave) {
      this.setErrorAndRedirect('Vous n\'avez pas les permissions pour cette action');
    }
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

  private setErrorAndRedirect(message: string): void {
    this.error = message;
    setTimeout(() => {
      this.router.navigate(['/cargo-types']);
    }, 3000); // 3 secondes au lieu de 2 pour laisser le temps de lire
  }

  private determineMode(): void {
    this.route.params.pipe(takeUntil(this.destroy$)).subscribe(params => {
      if (params['id']) {
        this.isEditMode = true;
        this.cargoTypeId = Number(params['id']);
        this.loadCargoTypeForEdit();
      }
    });
  }

  private createForm(): FormGroup {
    return this.fb.group({
      code: ['', [Validators.required]],
      designation: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      description: ['', [Validators.maxLength(500)]]
    });
  }

  private setupFormValidation(): void {
    // Validation personnalisée pour le code unique et transformation en majuscules
    this.cargoTypeForm.get('code')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(code => {
        if (code) {
          // Transformer en majuscules automatiquement
          const upperCode = code.toUpperCase();
          if (code !== upperCode) {
            this.cargoTypeForm.get('code')?.setValue(upperCode, { emitEvent: false });
          }
          
          // Vérifier l'unicité du code
          if (!this.isEditMode || (this.isEditMode && this.cargoTypeId)) {
            this.cargoTypeService.checkCodeExists(upperCode, this.cargoTypeId || undefined)
              .pipe(takeUntil(this.destroy$))
              .subscribe({
                next: (exists) => {
                  if (exists) {
                    this.cargoTypeForm.get('code')?.setErrors({ 'codeExists': true });
                  }
                },
                error: (error) => {
                  console.error('Erreur lors de la vérification du code:', error);
                }
              });
          }
        }
      });
  }

  // === CHARGEMENT DES DONNÉES ===

  private loadCargoTypeForEdit(): void {
    if (!this.cargoTypeId) return;
    
    this.loading = true;
    this.error = null;
    
    this.cargoTypeService.getCargoTypeById(this.cargoTypeId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (cargoType) => {
          this.existingCargoType = cargoType;
          this.populateForm(cargoType);
          this.loading = false;
        },
        error: (error) => {
          this.error = 'Type de cargaison non trouvé';
          this.loading = false;
          console.error('Erreur:', error);
        }
      });
  }

  private populateForm(cargoType: CargoType): void {
    this.cargoTypeForm.patchValue({
      code: cargoType.code,
      designation: cargoType.designation,
      description: cargoType.description || ''
    });
    
    // En mode édition, désactiver le champ code
    this.cargoTypeForm.get('code')?.disable();
  }

  // === SOUMISSION DU FORMULAIRE ===

  onSubmit(): void {
    if (!this.canSave || this.cargoTypeForm.invalid || this.saving) {
      this.markFormGroupTouched();
      return;
    }

    this.saving = true;
    this.error = null;

    if (this.isEditMode) {
      this.updateCargoType();
    } else {
      this.createCargoType();
    }
  }

  private createCargoType(): void {
    const formValue = this.cargoTypeForm.value;
    const request: CreateCargoTypeRequest = {
      code: formValue.code.toUpperCase().trim(),
      designation: formValue.designation.trim(),
      description: formValue.description?.trim() || undefined
    };

    this.cargoTypeService.createCargoType(request)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (createdCargoType) => {
          this.saving = false;
          alert('Type de cargaison créé avec succès !');
          this.router.navigate(['/cargo-types/view', createdCargoType.id]);
        },
        error: (error) => {
          this.saving = false;
          this.handleSaveError(error);
        }
      });
  }

  private updateCargoType(): void {
    if (!this.cargoTypeId) return;

    const formValue = this.cargoTypeForm.value;
    const request: UpdateCargoTypeRequest = {
      designation: formValue.designation.trim(),
      description: formValue.description?.trim() || undefined
    };

    this.cargoTypeService.updateCargoType(this.cargoTypeId, request)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (updatedCargoType) => {
          this.saving = false;
          alert('Type de cargaison mis à jour avec succès !');
          this.router.navigate(['/cargo-types/view', updatedCargoType.id]);
        },
        error: (error) => {
          this.saving = false;
          this.handleSaveError(error);
        }
      });
  }

  private handleSaveError(error: any): void {
    console.error('Erreur lors de la sauvegarde:', error);
    
    if (error.status === 409) {
      this.error = 'Ce code de type de cargaison existe déjà';
      this.cargoTypeForm.get('code')?.setErrors({ 'codeExists': true });
    } else if (error.status === 400) {
      this.error = 'Données invalides. Vérifiez les champs du formulaire.';
    } else {
      this.error = 'Erreur lors de la sauvegarde. Veuillez réessayer.';
    }
  }

  // === NAVIGATION ET ACTIONS ===

  onCancel(): void {
    if (this.cargoTypeForm.dirty) {
      const confirmMessage = 'Vous avez des modifications non sauvegardées. Êtes-vous sûr de vouloir quitter ?';
      if (!confirm(confirmMessage)) {
        return;
      }
    }
    
    if (this.isEditMode && this.cargoTypeId) {
      this.router.navigate(['/cargo-types/view', this.cargoTypeId]);
    } else {
      this.router.navigate(['/cargo-types']);
    }
  }

  onReset(): void {
    if (confirm('Êtes-vous sûr de vouloir réinitialiser le formulaire ?')) {
      if (this.isEditMode && this.existingCargoType) {
        this.populateForm(this.existingCargoType);
      } else {
        this.cargoTypeForm.reset();
      }
      this.error = null;
    }
  }

  // === VALIDATION DU FORMULAIRE ===

  private markFormGroupTouched(): void {
    Object.keys(this.cargoTypeForm.controls).forEach(key => {
      const control = this.cargoTypeForm.get(key);
      control?.markAsTouched();
    });
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.cargoTypeForm.get(fieldName);
    return !!(field?.invalid && (field?.dirty || field?.touched));
  }

  getFieldError(fieldName: string): string {
    const field = this.cargoTypeForm.get(fieldName);
    if (!field?.errors) return '';

    const errors = field.errors;
    
    if (errors['required']) {
      return 'Ce champ est obligatoire';
    }
    if (errors['minlength']) {
      return `Minimum ${errors['minlength'].requiredLength} caractères`;
    }
    if (errors['maxlength']) {
      return `Maximum ${errors['maxlength'].requiredLength} caractères`;
    }
    if (errors['codeExists']) {
      return 'Ce code existe déjà';
    }
    
    return 'Champ invalide';
  }

  // === UTILITAIRES POUR LA RÉTROCOMPATIBILITÉ ===

  getCargoTypeLabel(code: CargoTypeCode): string {
    return getCargoTypeLabel(code);
  }

  getCargoTypeIcon(code: CargoTypeCode): string {
    return getCargoTypeIcon(code);
  }

  getCargoTypeColor(code: CargoTypeCode): string {
    return getCargoTypeColor(code);
  }

  // === PROPRIÉTÉS CALCULÉES ===

  get formTitle(): string {
    return this.isEditMode ? 'Modifier le Type de Cargaison' : 'Nouveau Type de Cargaison';
  }

  get submitButtonText(): string {
    if (this.saving) {
      return this.isEditMode ? 'Mise à jour...' : 'Création...';
    }
    return this.isEditMode ? 'Mettre à jour' : 'Créer';
  }

  get selectedCodePreview(): { icon: string; label: string; color: string } | null {
    const selectedCode = this.cargoTypeForm.get('code')?.value;
    if (!selectedCode) return null;
    
    // Chercher dans les suggestions d'abord
    const suggestion = this.codeSuggestions.find(s => s.code === selectedCode);
    if (suggestion) {
      return {
        icon: suggestion.icon,
        label: suggestion.label,
        color: '#3b82f6' // Couleur par défaut
      };
    }
    
    // Sinon, utiliser les valeurs par défaut
    return {
      icon: '📦',
      label: 'Code personnalisé',
      color: '#6b7280'
    };
  }

  // === HELPERS POUR LE TEMPLATE ===

  get isFormValid(): boolean {
    return this.cargoTypeForm.valid && this.canSave;
  }

  get hasUnsavedChanges(): boolean {
    return this.cargoTypeForm.dirty;
  }

  get characterCount(): { designation: number; description: number } {
    return {
      designation: this.cargoTypeForm.get('designation')?.value?.length || 0,
      description: this.cargoTypeForm.get('description')?.value?.length || 0
    };
  }
}