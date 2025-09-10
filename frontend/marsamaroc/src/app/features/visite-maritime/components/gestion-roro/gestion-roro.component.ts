// src/app/features/visite-maritime/components/gestion-roro/gestion-roro.component.ts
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
  RoRoDto,
  CreateRoRoRequest,
  TypeContenant,
  DeclarationMarchandiseUtils
} from '../../models/declaration-marchandise.model';

@Component({
  selector: 'app-gestion-roro',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './gestion-roro.component.html',
  styleUrls: ['./gestion-roro.component.scss']
})
export class GestionRoRoComponent implements OnInit, OnDestroy {
  visiteMaritimeId!: number;
  visite?: VisiteMaritimeDto;
  connaissements: ConnaissementDto[] = [];
  roRos: RoRoDto[] = [];
  
  roRoForm!: FormGroup;
  isCreating = false;
  isEditing = false;
  editingId?: number;
  
  isLoading = false;
  isSaving = false;
  errorMessage = '';
  successMessage = '';
  
  // Options pour les marques et modèles
  marques: string[] = [];
  modeles: string[] = [];
  filteredMarques$!: Observable<string[]>;
  filteredModeles$!: Observable<string[]>;
  
  // Enums et utilitaires
  TypeContenant = TypeContenant;
  utils = DeclarationMarchandiseUtils;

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
        this.loadRoRoForEdit(this.editingId);
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initForm(): void {
    this.roRoForm = this.fb.group({
      connaissementId: ['', Validators.required],
      numeroVNM: ['', [Validators.required, Validators.minLength(3)]],
      marque: ['', Validators.required],
      modele: ['', Validators.required],
      poids: ['', [Validators.min(1)]],
      nombreUnite: ['', [Validators.min(1)]]
    });

    this.setupAutocompletes();
  }

  private setupAutocompletes(): void {
    // Autocomplete pour les marques
    this.filteredMarques$ = this.roRoForm.get('marque')!.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(value => {
        if (!value || value.length < 2) {
          return of([]);
        }
        return of(this.filterMarques(value));
      })
    );

    // Autocomplete pour les modèles (dépend de la marque sélectionnée)
    this.filteredModeles$ = this.roRoForm.get('modele')!.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(value => {
        const marque = this.roRoForm.get('marque')?.value;
        if (!value || value.length < 2 || !marque) {
          return of([]);
        }
        return of(this.filterModeles(value, marque));
      })
    );

    // Charger les modèles quand la marque change
    this.roRoForm.get('marque')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(marque => {
        if (marque) {
          this.loadModelesByMarque(marque);
          // Réinitialiser le modèle si la marque change
          this.roRoForm.get('modele')?.setValue('');
        }
      });
  }

  private filterMarques(searchTerm: string): string[] {
    const term = searchTerm.toLowerCase();
    return this.marques.filter(marque => 
      marque.toLowerCase().includes(term)
    ).slice(0, 10);
  }
  getConnaissementNumero(connaissementId: number): string {
    if (!this.connaissements || !connaissementId) {
      return 'N/A';
    }
    const connaissement = this.connaissements.find(c => c && c.id === connaissementId);
    return connaissement?.numeroConnaissement || 'N/A';
  }

  // Méthodes pour accès sûr aux contrôles
  get marqueValue(): string | null {
    return this.marqueControl?.value || null;
  }

  get modeleValue(): string | null {
    return this.modeleControl?.value || null;
  }

  // Méthodes sûres pour suggestions
  getSuggestedModelesSafe(): string[] {
    const marque = this.marqueValue;
    if (!marque) return [];
    
    try {
      return this.getSuggestedModeles(marque);
    } catch (error) {
      return [];
    }
  }

  shouldShowSuggestedModeles(): boolean {
    return !!this.marqueValue && 
           this.getSuggestedModelesSafe().length > 0 && 
           !this.modeleValue;
  }

  private filterModeles(searchTerm: string, marque: string): string[] {
    const term = searchTerm.toLowerCase();
    return this.modeles.filter(modele => 
      modele.toLowerCase().includes(term)
    ).slice(0, 10);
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
          
          // Charger les données de référence
          this.loadReferenceData();
        },
        error: (error) => {
          console.error('❌ Erreur chargement visite:', error);
          this.errorMessage = 'Visite maritime non trouvée';
          this.isLoading = false;
        }
      });
  }

  private loadReferenceData(): void {
    // Charger les marques
    this.declarationService.getDistinctMarques()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (marques) => {
          this.marques = marques;
          console.log('✅ Marques chargées:', marques.length);
          
          // Charger les connaissements
          this.loadConnaissements();
        },
        error: (error) => {
          console.error('❌ Erreur chargement marques:', error);
          // Continuer même si les marques ne se chargent pas
          this.loadConnaissements();
        }
      });
  }

  private loadModelesByMarque(marque: string): void {
    this.declarationService.getDistinctModelesByMarque(marque)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (modeles) => {
          this.modeles = modeles;
          console.log(`✅ Modèles pour ${marque} chargés:`, modeles.length);
        },
        error: (error) => {
          console.error(`❌ Erreur chargement modèles pour ${marque}:`, error);
          this.modeles = [];
        }
      });
  }

private loadConnaissements(): void {
  console.log('📋 Chargement connaissements RoRo pour visite:', this.visiteMaritimeId);
  
  this.declarationService.getConnaissementsByVisiteMaritimeId(this.visiteMaritimeId)
    .pipe(takeUntil(this.destroy$))
    .subscribe({
      next: (allConnaissements) => {
        console.log('✅ TOUS les connaissements chargés:', allConnaissements);
        
        // ✅ CORRECTION: Filtrer sur RORO
        this.connaissements = allConnaissements.filter(c => c.typeContenant === TypeContenant.RORO);
        
        console.log('✅ Connaissements RoRo filtrés:', this.connaissements.length);
        this.debugConnaissements();
        
        this.loadRoRos();
      },
      error: (error) => {
        console.error('❌ Erreur chargement connaissements:', error);
        this.errorMessage = 'Erreur lors du chargement des connaissements';
        this.isLoading = false;
      }
    });
}
  private debugConnaissements(): void {
  console.log('🔍 DEBUG - Tous les connaissements:', this.connaissements);
  console.log('🔍 DEBUG - Connaissements par type:');
  
  Object.values(TypeContenant).forEach(type => {
    const filtered = this.connaissements.filter(c => c.typeContenant === type);
    console.log(`  - ${type}:`, filtered.length, filtered);
  });
  
  console.log('🔍 DEBUG - hasConnaissements():', this.hasConnaissements());
  console.log('🔍 DEBUG - filterConnaissements():', this.filterConnaissements());
}

  private loadRoRos(): void {
    this.declarationService.getRoRosByVisiteMaritimeId(this.visiteMaritimeId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (roRos) => {
          this.roRos = roRos;
          console.log('✅ RoRos chargés:', roRos.length);
        },
        error: (error) => {
          console.error('❌ Erreur chargement RoRos:', error);
          this.errorMessage = 'Erreur lors du chargement des RoRos';
        },
        complete: () => {
          this.isLoading = false;
        }
      });
  }

  private loadRoRoForEdit(id: number): void {
    this.declarationService.getRoRoById(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (roro) => {
          this.populateFormForEdit(roro);
          this.startEditing();
        },
        error: (error) => {
          console.error('❌ Erreur chargement RoRo pour édition:', error);
          this.errorMessage = 'RoRo non trouvé';
        }
      });
  }

  private populateFormForEdit(roro: RoRoDto): void {
    this.roRoForm.patchValue({
      connaissementId: roro.connaissementId,
      numeroVNM: roro.numeroVNM,
      marque: roro.marque,
      modele: roro.modele,
      poids: roro.poids || '',
      nombreUnite: roro.nombreUnite || ''
    });

    // Charger les modèles pour la marque sélectionnée
    if (roro.marque) {
      this.loadModelesByMarque(roro.marque);
    }
  }

  // === GESTION DU FORMULAIRE ===

  startCreating(): void {
    this.isCreating = true;
    this.isEditing = false;
    this.editingId = undefined;
    this.roRoForm.reset();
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
    this.roRoForm.reset();
    this.clearMessages();
    
    // Nettoyer les query params
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {},
      replaceUrl: true
    });
  }

  onMarqueSelected(marque: string): void {
    this.roRoForm.patchValue({ marque });
    this.loadModelesByMarque(marque);
  }

  onModeleSelected(modele: string): void {
    this.roRoForm.patchValue({ modele });
  }

  onSubmit(): void {
    if (this.roRoForm.valid && !this.isSaving) {
      if (this.isEditing && this.editingId) {
        this.updateRoRo();
      } else {
        this.createRoRo();
      }
    } else {
      this.markFormGroupTouched();
    }
  }

  private markFormGroupTouched(): void {
    Object.keys(this.roRoForm.controls).forEach(key => {
      const control = this.roRoForm.get(key);
      control?.markAsTouched();
    });
  }

  private createRoRo(): void {
    this.isSaving = true;
    this.clearMessages();
    
    const formValue = this.roRoForm.value;
    
    const request: CreateRoRoRequest = {
      connaissementId: formValue.connaissementId,
      numeroVNM: formValue.numeroVNM,
      marque: formValue.marque,
      modele: formValue.modele,
      poids: formValue.poids || undefined,
      nombreUnite: formValue.nombreUnite || undefined
    };

    // Validation côté client
    const validationErrors = this.declarationService.validateRoRoForm(request);
    if (validationErrors.length > 0) {
      this.errorMessage = validationErrors.join(', ');
      this.isSaving = false;
      return;
    }

    console.log('📝 Création RoRo:', request);

    this.declarationService.createRoRo(request)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (roro) => {
          console.log('✅ RoRo créé:', roro);
          this.successMessage = `RoRo ${roro.numeroVNM} créé avec succès !`;
          
          // Recharger la liste et fermer le formulaire
          this.loadRoRos();
          this.cancelForm();
        },
        error: (error) => {
          console.error('❌ Erreur création RoRo:', error);
          this.errorMessage = error.error?.message || 'Erreur lors de la création du RoRo';
        },
        complete: () => {
          this.isSaving = false;
        }
      });
  }

  private updateRoRo(): void {
    if (!this.editingId) return;
    
    this.isSaving = true;
    this.clearMessages();
    
    const formValue = this.roRoForm.value;
    
    const request: CreateRoRoRequest = {
      connaissementId: formValue.connaissementId,
      numeroVNM: formValue.numeroVNM,
      marque: formValue.marque,
      modele: formValue.modele,
      poids: formValue.poids || undefined,
      nombreUnite: formValue.nombreUnite || undefined
    };

    // Validation côté client
    const validationErrors = this.declarationService.validateRoRoForm(request);
    if (validationErrors.length > 0) {
      this.errorMessage = validationErrors.join(', ');
      this.isSaving = false;
      return;
    }

    console.log('📝 Modification RoRo:', this.editingId, request);

    this.declarationService.updateRoRo(this.editingId, request)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (roro) => {
          console.log('✅ RoRo modifié:', roro);
          this.successMessage = `RoRo ${roro.numeroVNM} modifié avec succès !`;
          
          // Recharger la liste et fermer le formulaire
          this.loadRoRos();
          this.cancelForm();
        },
        error: (error) => {
          console.error('❌ Erreur modification RoRo:', error);
          this.errorMessage = error.error?.message || 'Erreur lors de la modification du RoRo';
        },
        complete: () => {
          this.isSaving = false;
        }
      });
  }

  editRoRo(roro: RoRoDto): void {
    this.editingId = roro.id;
    this.populateFormForEdit(roro);
    this.startEditing();
  }

  deleteRoRo(roro: RoRoDto): void {
    if (confirm(`Êtes-vous sûr de vouloir supprimer le RoRo ${roro.numeroVNM} ?`)) {
      this.declarationService.deleteRoRo(roro.id)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            console.log('✅ RoRo supprimé');
            this.successMessage = `RoRo ${roro.numeroVNM} supprimé avec succès !`;
            this.loadRoRos();
          },
          error: (error) => {
            console.error('❌ Erreur suppression RoRo:', error);
            this.errorMessage = 'Erreur lors de la suppression du RoRo';
          }
        });
    }
  }

  // === MÉTHODES D'AIDE POUR LE FORMULAIRE ===

  isFieldInvalid(fieldName: string): boolean {
    const field = this.roRoForm.get(fieldName);
    return !!(field && field.invalid && field.touched);
  }

  getFieldError(fieldName: string): string {
    const field = this.roRoForm.get(fieldName);
    
    if (field?.errors) {
      if (field.errors['required']) {
        return this.getRequiredErrorMessage(fieldName);
      }
      if (field.errors['minlength']) {
        return `Minimum ${field.errors['minlength'].requiredLength} caractères requis`;
      }
      if (field.errors['min']) {
        return `La valeur doit être supérieure ou égale à ${field.errors['min'].min}`;
      }
    }
    
    return '';
  }

  private getRequiredErrorMessage(fieldName: string): string {
    const messages: { [key: string]: string } = {
      connaissementId: 'Le connaissement est obligatoire',
      numeroVNM: 'Le numéro VNM est obligatoire',
      marque: 'La marque est obligatoire',
      modele: 'Le modèle est obligatoire'
    };
    
    return messages[fieldName] || 'Ce champ est obligatoire';
  }

  // === MÉTHODES UTILITAIRES POUR L'AFFICHAGE ===

  getVisiteTitle(): string {
    if (!this.visite) return 'Gestion des RoRo';
    return `RoRo - Visite ${this.visite.numeroVisite}`;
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

  // === MÉTHODES POUR LES OPTIONS ===

  getConnaissementLabel(connaissement: ConnaissementDto): string {
    return `${connaissement.numeroConnaissement} (${this.declarationService.getTypeContenantDisplayName(connaissement.typeContenant)})`;
  }

  getVehiculeDescription(roro: RoRoDto): string {
    return this.utils.getVehiculeDescription(roro);
  }

  // === MÉTHODES DE NAVIGATION ===

  goBack(): void {
    this.router.navigate(['/visite-maritime/declaration', this.visiteMaritimeId]);
  }

  goToVisite(): void {
    this.router.navigate(['/visite-maritime/consulter', this.visiteMaritimeId]);
  }

  // === MÉTHODES D'AIDE ===

  generateSuggestedVNM(): void {
    // Générer un numéro VNM suggéré
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const sequence = (this.roRos.length + 1).toString().padStart(4, '0');
    
    const suggested = `VNM${year}${month}${sequence}`;
    
    this.roRoForm.patchValue({
      numeroVNM: suggested
    });
  }

  clearMessages(): void {
    this.errorMessage = '';
    this.successMessage = '';
  }

  // === MÉTHODES DE VALIDATION ===

  canEdit(): boolean {
    if (!this.visite) return false;
    return this.visiteMaritimeService.canModifyVisite(this.visite);
  }

  hasConnaissements(): boolean {
  const filtered = this.filterConnaissements();
  const result = filtered.length > 0;
  console.log('🔍 hasConnaissements() RORO:', result, 'Filtrés:', filtered.length, 'Total:', this.connaissements.length);
  return result;
}

  // === GETTERS POUR LE TEMPLATE ===

  get connaissementIdControl() {
    return this.roRoForm.get('connaissementId');
  }

  get numeroVNMControl() {
    return this.roRoForm.get('numeroVNM');
  }

  get marqueControl() {
    return this.roRoForm.get('marque');
  }

  get modeleControl() {
    return this.roRoForm.get('modele');
  }

  get isFormValid(): boolean {
    return this.roRoForm.valid;
  }

  get canSubmit(): boolean {
    return this.isFormValid && !this.isSaving && this.canEdit();
  }

  get formTitle(): string {
    return this.isEditing ? 'Modifier le RoRo' : 'Créer un RoRo';
  }

  get submitButtonText(): string {
    if (this.isSaving) {
      return this.isEditing ? 'Modification...' : 'Création...';
    }
    return this.isEditing ? 'Modifier' : 'Créer';
  }

  // === MÉTHODES POUR LES EXEMPLES ===

  getExampleVNM(): string {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const sequence = (this.roRos.length + 1).toString().padStart(4, '0');
    return `VNM${year}${month}${sequence}`;
  }

  getExampleMarques(): string[] {
    return ['RENAULT', 'PEUGEOT', 'DACIA', 'VOLKSWAGEN', 'MERCEDES', 'BMW'];
  }

  // === MÉTHODES POUR LES ALERTES D'AIDE ===

  getVNMHelp(): string {
    return 'Numéro d\'identification unique du véhicule (Véhicule Numéro Matricule)';
  }

  getMarqueHelp(): string {
    return 'Commencez à taper pour voir les marques disponibles, ou saisissez une nouvelle marque';
  }

  getModeleHelp(): string {
    const marque = this.roRoForm.get('marque')?.value;
    if (marque) {
      return `Modèles disponibles pour ${marque}`;
    }
    return 'Sélectionnez d\'abord une marque pour voir les modèles disponibles';
  }

  getPoidsHelp(): string {
    return 'Poids du véhicule en kilogrammes (optionnel)';
  }

  // === TRACKBY FUNCTION ===

  trackByRoRo(index: number, item: RoRoDto): number {
    return item.id;
  }

  trackByConnaissement(index: number, item: ConnaissementDto): number {
    return item.id;
  }

  // === MÉTHODES POUR LES FILTRES ===

filterConnaissements(): ConnaissementDto[] {
  const filtered = this.connaissements.filter(c => c.typeContenant === TypeContenant.RORO);
  console.log('🔍 filterConnaissements() RORO:', filtered.length, 'sur', this.connaissements.length);
  return filtered;
}

  getRoRosByConnaissement(connaissementId: number): RoRoDto[] {
    return this.roRos.filter(r => r.connaissementId === connaissementId);
  }

  // === MÉTHODES DE STATISTIQUES ===

  getTotalPoids(): number {
    return this.roRos.reduce((total, roro) => {
      return total + (roro.poids || 0);
    }, 0);
  }

  getTotalUnites(): number {
    return this.roRos.reduce((total, roro) => {
      return total + (roro.nombreUnite || 1);
    }, 0);
  }

  getMarquesUtilisees(): string[] {
    const marques = this.roRos.map(r => r.marque);
    return [...new Set(marques)].sort();
  }

  // === MÉTHODES DE VALIDATION AVANCÉE ===

  validateUniqueVNM(): boolean {
    const vnm = this.roRoForm.get('numeroVNM')?.value;
    if (!vnm) return true;

    // Vérifier si le VNM existe déjà (sauf pour l'édition du même élément)
    const existingRoRo = this.roRos.find(r => 
      r.numeroVNM === vnm && r.id !== this.editingId
    );

    return !existingRoRo;
  }

  getFormValidationMessage(): string {
    if (!this.roRoForm.valid) {
      return 'Veuillez remplir tous les champs obligatoires';
    }

    if (!this.validateUniqueVNM()) {
      return 'Ce numéro VNM existe déjà pour cette visite';
    }

    return '';
  }

  // === MÉTHODES POUR LES SUGGESTIONS ===

  getSuggestedMarques(): string[] {
    // Retourner les marques les plus couramment utilisées
    const marquesCount = this.roRos.reduce((acc, roro) => {
      acc[roro.marque] = (acc[roro.marque] || 0) + 1;
      return acc;
    }, {} as { [key: string]: number });

    return Object.keys(marquesCount)
      .sort((a, b) => marquesCount[b] - marquesCount[a])
      .slice(0, 5);
  }

  getSuggestedModeles(marque: string): string[] {
    // Retourner les modèles les plus couramment utilisés pour cette marque
    const modelesForMarque = this.roRos
      .filter(r => r.marque === marque)
      .map(r => r.modele);

    const modelesCount = modelesForMarque.reduce((acc, modele) => {
      acc[modele] = (acc[modele] || 0) + 1;
      return acc;
    }, {} as { [key: string]: number });

    return Object.keys(modelesCount)
      .sort((a, b) => modelesCount[b] - modelesCount[a])
      .slice(0, 5);
  }
}