// src/app/features/visite-maritime/components/gestion-connaissement/gestion-connaissement.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Subject, Observable, of } from 'rxjs';
import { takeUntil, debounceTime, distinctUntilChanged, switchMap } from 'rxjs/operators';

import { VisiteMaritimeService, VisiteMaritimeDto } from '../../services/visite-maritime.service';
import {
  DeclarationMarchandiseService
} from '../../services/declaration-marchandise.service';
import {
  ConnaissementDto,
  CreateConnaissementRequest,
  TypeContenant,
  DeclarationMarchandiseUtils
} from '../../models/declaration-marchandise.model';

@Component({
  selector: 'app-gestion-connaissement',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './gestion-connaissement.component.html',
  styleUrls: ['./gestion-connaissement.component.scss']
})
export class GestionConnaissementComponent implements OnInit, OnDestroy {
  visiteMaritimeId!: number;
  visite?: VisiteMaritimeDto;
  connaissements: ConnaissementDto[] = [];
  
  connaissementForm!: FormGroup;
  isCreating = false;
  isEditing = false;
  editingId?: number;
  
  isLoading = false;
  isSaving = false;
  errorMessage = '';
  successMessage = '';
  
  // Enums et utilitaires
  TypeContenant = TypeContenant;
  utils = DeclarationMarchandiseUtils;
  
  // Options pour les formulaires
  typesContenant = [
    { value: TypeContenant.CONTENEUR, label: 'Conteneur', icon: '📦', description: 'Conteneurs maritimes' },
    { value: TypeContenant.RORO, label: 'RoRo', icon: '🚗', description: 'Véhicules rouliers' },
    { value: TypeContenant.DIVERS, label: 'Divers', icon: '📋', description: 'Marchandises diverses' }
  ];

  private destroy$ = new Subject<void>();

  constructor(
    private route: ActivatedRoute,
    public router: Router,
    private fb: FormBuilder,
    private visiteMaritimeService: VisiteMaritimeService,
    private declarationService: DeclarationMarchandiseService
  ) {
    this.initForm();
  }

  ngOnInit(): void {
    this.route.params.pipe(takeUntil(this.destroy$)).subscribe(params => {
      this.visiteMaritimeId = +params['visiteId'];
      if (this.visiteMaritimeId) {
        this.loadData();
      }
    });

    // Vérifier s'il y a un ID à éditer dans les query params
    this.route.queryParams.pipe(takeUntil(this.destroy$)).subscribe(queryParams => {
      if (queryParams['edit']) {
        this.editingId = +queryParams['edit'];
        this.loadConnaissementForEdit(this.editingId);
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initForm(): void {
    this.connaissementForm = this.fb.group({
      numeroConnaissement: ['', [Validators.required, Validators.minLength(3)]],
      typeContenant: ['', Validators.required],
      
      // Quantités selon le type (validation dynamique)
      quantiteUnite: [''],
      tonnage: [''],
      volume: ['']
    });

    // Écouter les changements de type pour ajuster la validation
    this.connaissementForm.get('typeContenant')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(type => {
        this.updateQuantiteValidation(type);
      });
  }

  private updateQuantiteValidation(type: TypeContenant): void {
    const quantiteUniteControl = this.connaissementForm.get('quantiteUnite');
    const tonnageControl = this.connaissementForm.get('tonnage');
    const volumeControl = this.connaissementForm.get('volume');

    // Réinitialiser les validateurs
    quantiteUniteControl?.clearValidators();
    tonnageControl?.clearValidators();
    volumeControl?.clearValidators();

    // Appliquer les validateurs selon le type
    switch (type) {
      case TypeContenant.RORO:
        quantiteUniteControl?.setValidators([Validators.required, Validators.min(1)]);
        break;
      case TypeContenant.CONTENEUR:
        tonnageControl?.setValidators([Validators.required, Validators.min(0.1)]);
        break;
      case TypeContenant.DIVERS:
        volumeControl?.setValidators([Validators.required, Validators.min(0.1)]);
        break;
    }

    // Mettre à jour la validation
    quantiteUniteControl?.updateValueAndValidity();
    tonnageControl?.updateValueAndValidity();
    volumeControl?.updateValueAndValidity();
  }

  private loadData(): void {
    this.isLoading = true;
    this.errorMessage = '';
    
    // Charger les informations de la visite
    this.visiteMaritimeService.getVisiteMaritimeById(this.visiteMaritimeId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (visite) => {
          this.visite = visite;
          console.log('✅ Visite maritime chargée:', visite);
          
          // Charger les connaissements
          this.loadConnaissements();
        },
        error: (error) => {
          console.error('❌ Erreur chargement visite:', error);
          this.errorMessage = 'Visite maritime non trouvée';
          this.isLoading = false;
        }
      });
  }

  private loadConnaissements(): void {
    this.declarationService.getConnaissementsByVisiteMaritimeId(this.visiteMaritimeId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (connaissements) => {
          this.connaissements = connaissements;
          console.log('✅ Connaissements chargés:', connaissements.length);
        },
        error: (error) => {
          console.error('❌ Erreur chargement connaissements:', error);
          this.errorMessage = 'Erreur lors du chargement des connaissements';
        },
        complete: () => {
          this.isLoading = false;
        }
      });
  }

  private loadConnaissementForEdit(id: number): void {
    this.declarationService.getConnaissementById(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (connaissement) => {
          this.populateFormForEdit(connaissement);
          this.startEditing();
        },
        error: (error) => {
          console.error('❌ Erreur chargement connaissement pour édition:', error);
          this.errorMessage = 'Connaissement non trouvé';
        }
      });
  }

  private populateFormForEdit(connaissement: ConnaissementDto): void {
    this.connaissementForm.patchValue({
      numeroConnaissement: connaissement.numeroConnaissement,
      typeContenant: connaissement.typeContenant,
      quantiteUnite: connaissement.quantiteUnite || '',
      tonnage: connaissement.tonnage || '',
      volume: connaissement.volume || ''
    });
  }

  // === GESTION DU FORMULAIRE ===

  startCreating(): void {
    this.isCreating = true;
    this.isEditing = false;
    this.editingId = undefined;
    this.connaissementForm.reset();
    this.clearMessages();
  }

  startEditing(): void {
    this.isEditing = true;
    this.isCreating = true; // Pour afficher le formulaire
    this.clearMessages();
  }

  cancelForm(): void {
    this.isCreating = false;
    this.isEditing = false;
    this.editingId = undefined;
    this.connaissementForm.reset();
    this.clearMessages();
    
    // Nettoyer les query params
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {},
      replaceUrl: true
    });
  }

  onTypeContenantChange(type: TypeContenant): void {
    this.connaissementForm.patchValue({ typeContenant: type });
  }

  onSubmit(): void {
    if (this.connaissementForm.valid && !this.isSaving) {
      if (this.isEditing && this.editingId) {
        this.updateConnaissement();
      } else {
        this.createConnaissement();
      }
    } else {
      this.markFormGroupTouched();
    }
  }

  private markFormGroupTouched(): void {
    Object.keys(this.connaissementForm.controls).forEach(key => {
      const control = this.connaissementForm.get(key);
      control?.markAsTouched();
    });
  }

  private createConnaissement(): void {
    this.isSaving = true;
    this.clearMessages();
    
    const formValue = this.connaissementForm.value;
    
    const request: CreateConnaissementRequest = {
      visiteMaritimeId: this.visiteMaritimeId,
      numeroConnaissement: formValue.numeroConnaissement,
      typeContenant: formValue.typeContenant,
      quantiteUnite: formValue.quantiteUnite || undefined,
      tonnage: formValue.tonnage || undefined,
      volume: formValue.volume || undefined
    };

    // Validation côté client
    const validationErrors = this.declarationService.validateConnaissementForm(request);
    if (validationErrors.length > 0) {
      this.errorMessage = validationErrors.join(', ');
      this.isSaving = false;
      return;
    }

    console.log('📝 Création connaissement:', request);

    this.declarationService.createConnaissement(request)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (connaissement) => {
          console.log('✅ Connaissement créé:', connaissement);
          this.successMessage = `Connaissement ${connaissement.numeroConnaissement} créé avec succès !`;
          
          // Recharger la liste et fermer le formulaire
          this.loadConnaissements();
          this.cancelForm();
        },
        error: (error) => {
          console.error('❌ Erreur création connaissement:', error);
          this.errorMessage = error.error?.message || 'Erreur lors de la création du connaissement';
        },
        complete: () => {
          this.isSaving = false;
        }
      });
  }

  private updateConnaissement(): void {
    if (!this.editingId) return;
    
    this.isSaving = true;
    this.clearMessages();
    
    const formValue = this.connaissementForm.value;
    
    const request: CreateConnaissementRequest = {
      visiteMaritimeId: this.visiteMaritimeId,
      numeroConnaissement: formValue.numeroConnaissement,
      typeContenant: formValue.typeContenant,
      quantiteUnite: formValue.quantiteUnite || undefined,
      tonnage: formValue.tonnage || undefined,
      volume: formValue.volume || undefined
    };

    // Validation côté client
    const validationErrors = this.declarationService.validateConnaissementForm(request);
    if (validationErrors.length > 0) {
      this.errorMessage = validationErrors.join(', ');
      this.isSaving = false;
      return;
    }

    console.log('📝 Modification connaissement:', this.editingId, request);

    this.declarationService.updateConnaissement(this.editingId, request)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (connaissement) => {
          console.log('✅ Connaissement modifié:', connaissement);
          this.successMessage = `Connaissement ${connaissement.numeroConnaissement} modifié avec succès !`;
          
          // Recharger la liste et fermer le formulaire
          this.loadConnaissements();
          this.cancelForm();
        },
        error: (error) => {
          console.error('❌ Erreur modification connaissement:', error);
          this.errorMessage = error.error?.message || 'Erreur lors de la modification du connaissement';
        },
        complete: () => {
          this.isSaving = false;
        }
      });
  }

  editConnaissement(connaissement: ConnaissementDto): void {
    this.editingId = connaissement.id;
    this.populateFormForEdit(connaissement);
    this.startEditing();
  }

  deleteConnaissement(connaissement: ConnaissementDto): void {
    if (confirm(`Êtes-vous sûr de vouloir supprimer le connaissement ${connaissement.numeroConnaissement} ?`)) {
      this.declarationService.deleteConnaissement(connaissement.id)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            console.log('✅ Connaissement supprimé');
            this.successMessage = `Connaissement ${connaissement.numeroConnaissement} supprimé avec succès !`;
            this.loadConnaissements();
          },
          error: (error) => {
            console.error('❌ Erreur suppression connaissement:', error);
            this.errorMessage = 'Erreur lors de la suppression du connaissement';
          }
        });
    }
  }

  // === MÉTHODES D'AIDE POUR LE FORMULAIRE ===

  isFieldInvalid(fieldName: string): boolean {
    const field = this.connaissementForm.get(fieldName);
    return !!(field && field.invalid && field.touched);
  }

  getFieldError(fieldName: string): string {
    const field = this.connaissementForm.get(fieldName);
    
    if (field?.errors) {
      if (field.errors['required']) {
        return this.getRequiredErrorMessage(fieldName);
      }
      if (field.errors['minlength']) {
        return `Minimum ${field.errors['minlength'].requiredLength} caractères requis`;
      }
      if (field.errors['min']) {
        return `La valeur doit être supérieure à ${field.errors['min'].min}`;
      }
    }
    
    return '';
  }

  private getRequiredErrorMessage(fieldName: string): string {
    const messages: { [key: string]: string } = {
      numeroConnaissement: 'Le numéro de connaissement est obligatoire',
      typeContenant: 'Le type de contenant est obligatoire',
      quantiteUnite: 'Le nombre d\'unités est obligatoire',
      tonnage: 'Le tonnage est obligatoire',
      volume: 'Le volume est obligatoire'
    };
    
    return messages[fieldName] || 'Ce champ est obligatoire';
  }

  // === MÉTHODES UTILITAIRES POUR L'AFFICHAGE ===

  getVisiteTitle(): string {
    if (!this.visite) return 'Gestion des Connaissements';
    return `Connaissements - Visite ${this.visite.numeroVisite}`;
  }

  getVisiteSubtitle(): string {
    if (!this.visite) return '';
    
    const navire = this.visite.navire ? this.visite.navire.nom : 'Navire non défini';
    const agent = this.visite.agentMaritime ? this.visite.agentMaritime.raisonSociale : 'Agent non défini';
    
    return `${navire} - ${agent}`;
  }

  getTypeVisiteIcon(): string {
    if (!this.visite) return '⚓';
    return this.visite.typeVisite === 'IMPORT' ? '' : '';
  }

  getTypeVisiteLabel(): string {
    if (!this.visite) return 'N/A';
    return this.visiteMaritimeService.getTypeVisiteDisplayName(this.visite.typeVisite);
  }

  getPortsSummary(): string {
    if (!this.visite?.dap) return 'Ports non définis';
    
    const provenance = this.visite.dap.portChargement?.designation || 'N/A';
    const destination = this.visite.dap.portDechargement?.designation || 'N/A';
    
    return `${provenance} → ${destination}`;
  }

  formatDate(dateString: string | Date): string {
    if (!dateString) return 'N/A';
    const date = typeof dateString === 'string' ? new Date(dateString) : dateString;
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  // === MÉTHODES POUR LES TYPES DE CONTENANT ===

  getTypeContenantDescription(type: TypeContenant): string {
    return this.utils.getLibelleValeurSelonType(type);
  }

  getTypeContenantUnite(type: TypeContenant): string {
    return this.utils.getUniteSelonType(type);
  }

  getSelectedTypeInfo(): any {
    const selectedType = this.connaissementForm.get('typeContenant')?.value;
    return this.typesContenant.find(t => t.value === selectedType);
  }

  shouldShowQuantiteUnite(): boolean {
    return this.connaissementForm.get('typeContenant')?.value === TypeContenant.RORO;
  }

  shouldShowTonnage(): boolean {
    return this.connaissementForm.get('typeContenant')?.value === TypeContenant.CONTENEUR;
  }

  shouldShowVolume(): boolean {
    return this.connaissementForm.get('typeContenant')?.value === TypeContenant.DIVERS;
  }

  getTypeContenantIcon(type: TypeContenant): string {
    return this.declarationService.getTypeContenantIcon(type);
  }

  getTypeContenantColor(type: TypeContenant): string {
    return this.declarationService.getTypeContenantColor(type);
  }

  getTypeContenantLabel(type: TypeContenant): string {
    return this.declarationService.getTypeContenantDisplayName(type);
  }

  getQuantiteDisplay(connaissement: ConnaissementDto): string {
    const valeur = this.utils.getValeurSelonType(connaissement);
    const unite = this.utils.getUniteSelonType(connaissement.typeContenant);
    
    if (valeur === null || valeur === undefined) {
      return 'N/A';
    }
    
    return `${valeur} ${unite}`;
  }

  // === MÉTHODES DE NAVIGATION ===

  goBack(): void {
    this.router.navigate(['/visite-maritime/declaration', this.visiteMaritimeId]);
  }

  goToVisite(): void {
    this.router.navigate(['/visite-maritime/consulter', this.visiteMaritimeId]);
  }

  // === MÉTHODES D'AIDE ===

  generateSuggestedNumero(): void {
    if (!this.visite) return;
    
    // Générer un numéro suggéré basé sur la visite et le nombre existant
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const sequence = (this.connaissements.length + 1).toString().padStart(3, '0');
    
    const suggested = `BL${year}${month}${sequence}`;
    
    this.connaissementForm.patchValue({
      numeroConnaissement: suggested
    });
  }

  clearMessages(): void {
    this.errorMessage = '';
    this.successMessage = '';
  }

  // === MÉTHODES DE VALIDATION PERSONNALISÉES ===

  validateForm(): boolean {
    if (!this.connaissementForm.valid) {
      return false;
    }

    const formValue = this.connaissementForm.value;
    const type = formValue.typeContenant;

    // Validation selon le type
    switch (type) {
      case TypeContenant.RORO:
        return !!formValue.quantiteUnite && formValue.quantiteUnite > 0;
      case TypeContenant.CONTENEUR:
        return !!formValue.tonnage && formValue.tonnage > 0;
      case TypeContenant.DIVERS:
        return !!formValue.volume && formValue.volume > 0;
      default:
        return false;
    }
  }

  getFormValidationMessage(): string {
    if (!this.connaissementForm.valid) {
      return 'Veuillez remplir tous les champs obligatoires';
    }

    const formValue = this.connaissementForm.value;
    const type = formValue.typeContenant;

    switch (type) {
      case TypeContenant.RORO:
        if (!formValue.quantiteUnite || formValue.quantiteUnite <= 0) {
          return 'Le nombre d\'unités doit être supérieur à 0';
        }
        break;
      case TypeContenant.CONTENEUR:
        if (!formValue.tonnage || formValue.tonnage <= 0) {
          return 'Le tonnage doit être supérieur à 0';
        }
        break;
      case TypeContenant.DIVERS:
        if (!formValue.volume || formValue.volume <= 0) {
          return 'Le volume doit être supérieur à 0';
        }
        break;
    }

    return '';
  }

  // === GETTERS POUR LE TEMPLATE ===

  get numeroConnaissementControl() {
    return this.connaissementForm.get('numeroConnaissement');
  }

  get typeContenantControl() {
    return this.connaissementForm.get('typeContenant');
  }

  get quantiteUniteControl() {
    return this.connaissementForm.get('quantiteUnite');
  }

  get tonnageControl() {
    return this.connaissementForm.get('tonnage');
  }

  get volumeControl() {
    return this.connaissementForm.get('volume');
  }

  get isFormValid(): boolean {
    return this.connaissementForm.valid && this.validateForm();
  }

  get canSubmit(): boolean {
    return this.isFormValid && !this.isSaving && this.canEdit();
  }

  get formTitle(): string {
    return this.isEditing ? 'Modifier le connaissement' : 'Créer un connaissement';
  }

  get submitButtonText(): string {
    if (this.isSaving) {
      return this.isEditing ? 'Modification...' : 'Création...';
    }
    return this.isEditing ? 'Modifier' : 'Créer';
  }

  // === MÉTHODES DE VALIDATION ===

  canEdit(): boolean {
    if (!this.visite) return false;
    return this.visiteMaritimeService.canModifyVisite(this.visite);
  }

  // === MÉTHODES POUR LES EXEMPLES ===

  getExampleNumero(): string {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const sequence = (this.connaissements.length + 1).toString().padStart(3, '0');
    return `BL${year}${month}${sequence}`;
  }

  getQuantiteExample(): string {
    const type = this.connaissementForm.get('typeContenant')?.value;
    
    switch (type) {
      case TypeContenant.RORO:
        return 'Ex: 5 véhicules';
      case TypeContenant.CONTENEUR:
        return 'Ex: 25.5 tonnes';
      case TypeContenant.DIVERS:
        return 'Ex: 150.75 m³';
      default:
        return '';
    }
  }

  // === MÉTHODES POUR LES ALERTES D'AIDE ===

  getTypeHelp(): string {
    const type = this.connaissementForm.get('typeContenant')?.value;
    
    switch (type) {
      case TypeContenant.CONTENEUR:
        return 'Pour les conteneurs maritimes, renseignez le tonnage total prévu.';
      case TypeContenant.RORO:
        return 'Pour les véhicules rouliers, indiquez le nombre d\'unités à transporter.';
      case TypeContenant.DIVERS:
        return 'Pour les marchandises diverses, précisez le volume total en mètres cubes.';
      default:
        return 'Sélectionnez le type de marchandise à déclarer.';
    }
  }

  // === TRACKBY FUNCTION ===

  trackByConnaissement(index: number, item: ConnaissementDto): number {
    return item.id;
  }
}