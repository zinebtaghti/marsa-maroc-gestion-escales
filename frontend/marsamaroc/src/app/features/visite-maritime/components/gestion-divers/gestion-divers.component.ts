// src/app/features/visite-maritime/components/gestion-divers/gestion-divers.component.ts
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
  DiversDto,
  CreateDiversRequest,
  TypeContenant,
  NatureMarchandise,
  DeclarationMarchandiseUtils
} from '../../models/declaration-marchandise.model';

@Component({
  selector: 'app-gestion-divers',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './gestion-divers.component.html',
  styleUrls: ['./gestion-divers.component.scss']
})
export class GestionDiversComponent implements OnInit, OnDestroy {
  visiteMaritimeId!: number;
  visite?: VisiteMaritimeDto;
  connaissements: ConnaissementDto[] = [];
  divers: DiversDto[] = [];
  
  diversForm!: FormGroup;
  isCreating = false;
  isEditing = false;
  editingId?: number;
  
  isLoading = false;
  isSaving = false;
  errorMessage = '';
  successMessage = '';
  
  // Options pour les codes marchandise
  codesMarchandise: string[] = [];
  filteredCodes$!: Observable<string[]>;
  
  // Enums et utilitaires
  TypeContenant = TypeContenant;
  NatureMarchandise = NatureMarchandise;
  utils = DeclarationMarchandiseUtils;
  
  // Options pour les natures de marchandise
  naturesMarchandise = [
    { 
      value: NatureMarchandise.NORMAL, 
      label: 'Normal', 
      icon: '✅', 
      color: '#10B981',
      description: 'Marchandise normale sans restriction particulière'
    },
    { 
      value: NatureMarchandise.DANGEREUX, 
      label: 'Dangereux', 
      icon: '⚠️', 
      color: '#EF4444',
      description: 'Marchandise dangereuse nécessitant des précautions spéciales'
    },
    { 
      value: NatureMarchandise.SPECIAL, 
      label: 'Spécial', 
      icon: '⭐', 
      color: '#F59E0B',
      description: 'Marchandise spéciale avec traitement particulier'
    }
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
        this.loadDiversForEdit(this.editingId);
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initForm(): void {
    this.diversForm = this.fb.group({
      connaissementId: ['', Validators.required],
      codeMarchandise: ['', [Validators.required, Validators.minLength(2)]],
      poids: ['', [Validators.min(0)]],
      natureMarchandise: ['', Validators.required],
      volume: ['', [Validators.min(0)]]
    });

    this.setupAutocompletes();
  }

  private setupAutocompletes(): void {
    // Autocomplete pour les codes marchandise
    this.filteredCodes$ = this.diversForm.get('codeMarchandise')!.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(value => {
        if (!value || value.length < 2) {
          return of([]);
        }
        return of(this.filterCodes(value));
      })
    );
  }

  private filterCodes(searchTerm: string): string[] {
    const term = searchTerm.toLowerCase();
    return this.codesMarchandise.filter(code => 
      code.toLowerCase().includes(term)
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
    // Charger les codes marchandise
    this.declarationService.getDistinctCodesMarchandise()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (codes) => {
          this.codesMarchandise = codes;
          console.log('✅ Codes marchandise chargés:', codes.length);
          
          // Charger les connaissements
          this.loadConnaissements();
        },
        error: (error) => {
          console.error('❌ Erreur chargement codes marchandise:', error);
          // Continuer même si les codes ne se chargent pas
          this.loadConnaissements();
        }
      });
  }

 private loadConnaissements(): void {
  console.log('📋 GESTION-DIVERS - Chargement connaissements pour visite:', this.visiteMaritimeId);
  
  this.declarationService.getConnaissementsByVisiteMaritimeId(this.visiteMaritimeId)
    .pipe(takeUntil(this.destroy$))
    .subscribe({
      next: (allConnaissements) => {
        console.log('✅ GESTION-DIVERS - TOUS les connaissements chargés:', allConnaissements);
        
        // ✅ CORRECTION: Filtrer sur DIVERS au lieu de CONTENEUR
        this.connaissements = allConnaissements.filter(c => c.typeContenant === TypeContenant.DIVERS);
        
        console.log('✅ GESTION-DIVERS - Connaissements DIVERS filtrés:', this.connaissements.length);
        console.log('🔍 GESTION-DIVERS - Types disponibles:', allConnaissements.map(c => c.typeContenant));
        
        this.debugConnaissements();
        this.loadDivers();
      },
      error: (error) => {
        console.error('❌ Erreur chargement connaissements:', error);
        this.errorMessage = 'Erreur lors du chargement des connaissements';
        this.isLoading = false;
      }
    });
}
  public debugConnaissements(): void {
  console.log('🔍 DEBUG - Tous les connaissements:', this.connaissements);
  console.log('🔍 DEBUG - Connaissements par type:');
  
  Object.values(TypeContenant).forEach(type => {
    const filtered = this.connaissements.filter(c => c.typeContenant === type);
    console.log(`  - ${type}:`, filtered.length, filtered);
  });
  
  console.log('🔍 DEBUG - hasConnaissements():', this.hasConnaissements());
  console.log('🔍 DEBUG - filterConnaissements():', this.filterConnaissements());
}

 getConnaissementNumero(connaissementId: number): string {
    if (!this.connaissements || !connaissementId) {
      return 'N/A';
    }
    const connaissement = this.connaissements.find(c => c && c.id === connaissementId);
    return connaissement?.numeroConnaissement || 'N/A';
  }
  private loadDivers(): void {
    this.declarationService.getDiversByVisiteMaritimeId(this.visiteMaritimeId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (divers) => {
          this.divers = divers;
          console.log('✅ Marchandises diverses chargées:', divers.length);
        },
        error: (error) => {
          console.error('❌ Erreur chargement marchandises diverses:', error);
          this.errorMessage = 'Erreur lors du chargement des marchandises diverses';
        },
        complete: () => {
          this.isLoading = false;
        }
      });
  }

  private loadDiversForEdit(id: number): void {
    this.declarationService.getDiversById(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (divers) => {
          this.populateFormForEdit(divers);
          this.startEditing();
        },
        error: (error) => {
          console.error('❌ Erreur chargement marchandise diverse pour édition:', error);
          this.errorMessage = 'Marchandise diverse non trouvée';
        }
      });
  }

  private populateFormForEdit(divers: DiversDto): void {
    this.diversForm.patchValue({
      connaissementId: divers.connaissementId,
      codeMarchandise: divers.codeMarchandise,
      poids: divers.poids || '',
      natureMarchandise: divers.natureMarchandise,
      volume: divers.volume || ''
    });
  }

  // === GESTION DU FORMULAIRE ===

  startCreating(): void {
    this.isCreating = true;
    this.isEditing = false;
    this.editingId = undefined;
    this.diversForm.reset();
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
    this.diversForm.reset();
    this.clearMessages();
    
    // Nettoyer les query params
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {},
      replaceUrl: true
    });
  }

  onCodeMarchandiseSelected(code: string): void {
    this.diversForm.patchValue({ codeMarchandise: code });
  }

  onNatureMarchandiseChange(nature: NatureMarchandise): void {
    this.diversForm.patchValue({ natureMarchandise: nature });
  }

  onSubmit(): void {
    if (this.diversForm.valid && !this.isSaving) {
      if (this.isEditing && this.editingId) {
        this.updateDivers();
      } else {
        this.createDivers();
      }
    } else {
      this.markFormGroupTouched();
    }
  }

  private markFormGroupTouched(): void {
    Object.keys(this.diversForm.controls).forEach(key => {
      const control = this.diversForm.get(key);
      control?.markAsTouched();
    });
  }

  private createDivers(): void {
    this.isSaving = true;
    this.clearMessages();
    
    const formValue = this.diversForm.value;
    
    const request: CreateDiversRequest = {
      connaissementId: formValue.connaissementId,
      codeMarchandise: formValue.codeMarchandise,
      poids: formValue.poids || undefined,
      natureMarchandise: formValue.natureMarchandise,
      volume: formValue.volume || undefined
    };

    // Validation côté client
    const validationErrors = this.declarationService.validateDiversForm(request);
    if (validationErrors.length > 0) {
      this.errorMessage = validationErrors.join(', ');
      this.isSaving = false;
      return;
    }

    console.log('📝 Création marchandise diverse:', request);

    this.declarationService.createDivers(request)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (divers) => {
          console.log('✅ Marchandise diverse créée:', divers);
          this.successMessage = `Marchandise ${divers.codeMarchandise} créée avec succès !`;
          
          // Recharger la liste et fermer le formulaire
          this.loadDivers();
          this.cancelForm();
        },
        error: (error) => {
          console.error('❌ Erreur création marchandise diverse:', error);
          this.errorMessage = error.error?.message || 'Erreur lors de la création de la marchandise diverse';
        },
        complete: () => {
          this.isSaving = false;
        }
      });
  }

  private updateDivers(): void {
    if (!this.editingId) return;
    
    this.isSaving = true;
    this.clearMessages();
    
    const formValue = this.diversForm.value;
    
    const request: CreateDiversRequest = {
      connaissementId: formValue.connaissementId,
      codeMarchandise: formValue.codeMarchandise,
      poids: formValue.poids || undefined,
      natureMarchandise: formValue.natureMarchandise,
      volume: formValue.volume || undefined
    };

    // Validation côté client
    const validationErrors = this.declarationService.validateDiversForm(request);
    if (validationErrors.length > 0) {
      this.errorMessage = validationErrors.join(', ');
      this.isSaving = false;
      return;
    }

    console.log('📝 Modification marchandise diverse:', this.editingId, request);

    this.declarationService.updateDivers(this.editingId, request)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (divers) => {
          console.log('✅ Marchandise diverse modifiée:', divers);
          this.successMessage = `Marchandise ${divers.codeMarchandise} modifiée avec succès !`;
          
          // Recharger la liste et fermer le formulaire
          this.loadDivers();
          this.cancelForm();
        },
        error: (error) => {
          console.error('❌ Erreur modification marchandise diverse:', error);
          this.errorMessage = error.error?.message || 'Erreur lors de la modification de la marchandise diverse';
        },
        complete: () => {
          this.isSaving = false;
        }
      });
  }

  editDivers(divers: DiversDto): void {
    this.editingId = divers.id;
    this.populateFormForEdit(divers);
    this.startEditing();
  }

  deleteDivers(divers: DiversDto): void {
    if (confirm(`Êtes-vous sûr de vouloir supprimer la marchandise ${divers.codeMarchandise} ?`)) {
      this.declarationService.deleteDivers(divers.id)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            console.log('✅ Marchandise diverse supprimée');
            this.successMessage = `Marchandise ${divers.codeMarchandise} supprimée avec succès !`;
            this.loadDivers();
          },
          error: (error) => {
            console.error('❌ Erreur suppression marchandise diverse:', error);
            this.errorMessage = 'Erreur lors de la suppression de la marchandise diverse';
          }
        });
    }
  }

  // === MÉTHODES D'AIDE POUR LE FORMULAIRE ===

  isFieldInvalid(fieldName: string): boolean {
    const field = this.diversForm.get(fieldName);
    return !!(field && field.invalid && field.touched);
  }

  getFieldError(fieldName: string): string {
    const field = this.diversForm.get(fieldName);
    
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
      codeMarchandise: 'Le code marchandise est obligatoire',
      natureMarchandise: 'La nature de la marchandise est obligatoire'
    };
    
    return messages[fieldName] || 'Ce champ est obligatoire';
  }

  // === MÉTHODES UTILITAIRES POUR L'AFFICHAGE ===

  getVisiteTitle(): string {
    if (!this.visite) return 'Gestion des Marchandises Diverses';
    return `Marchandises Diverses - Visite ${this.visite.numeroVisite}`;
  }

  getVisiteSubtitle(): string {
    if (!this.visite) return '';
    
    const navire = this.visite.navire ? this.visite.navire.nom : 'Navire non défini';
    const agent = this.visite.agentMaritime ? this.visite.agentMaritime.raisonSociale : 'Agent non défini';
    
    return `${navire} - ${agent}`;
  }

  getTypeVisiteIcon(): string {
    if (!this.visite) return '⚓';
    return this.visite.typeVisite === 'IMPORT' ? '📥' : '📤';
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

  getNatureMarchandiseLabel(nature: NatureMarchandise): string {
    return this.declarationService.getNatureMarchandiseDisplayName(nature);
  }

  getNatureMarchandiseColor(nature: NatureMarchandise): string {
    return this.declarationService.getNatureMarchandiseColor(nature);
  }

  getNatureMarchandiseIcon(nature: NatureMarchandise): string {
    return this.declarationService.getNatureMarchandiseIcon(nature);
  }

  getNatureMarchandiseInfo(nature: NatureMarchandise): any {
    return this.naturesMarchandise.find(n => n.value === nature);
  }

  // === MÉTHODES DE NAVIGATION ===

  goBack(): void {
    this.router.navigate(['/visite-maritime/declaration', this.visiteMaritimeId]);
  }

  goToVisite(): void {
    this.router.navigate(['/visite-maritime/consulter', this.visiteMaritimeId]);
  }

  // === MÉTHODES D'AIDE ===

  generateSuggestedCode(): void {
    // Générer un code marchandise suggéré
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const sequence = (this.divers.length + 1).toString().padStart(3, '0');
    
    const suggested = `MARC${year}${month}${sequence}`;
    
    this.diversForm.patchValue({
      codeMarchandise: suggested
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
  console.log('🔍 hasConnaissements() DIVERS:', {
    result,
    filtered: filtered.length,
    total: this.connaissements.length,
    types: this.connaissements.map(c => c.typeContenant)
  });
  return result;
}

  // === GETTERS POUR LE TEMPLATE ===

  get connaissementIdControl() {
    return this.diversForm.get('connaissementId');
  }

  get codeMarchandiseControl() {
    return this.diversForm.get('codeMarchandise');
  }

  get natureMarchandiseControl() {
    return this.diversForm.get('natureMarchandise');
  }

  get isFormValid(): boolean {
    return this.diversForm.valid;
  }

  get canSubmit(): boolean {
    return this.isFormValid && !this.isSaving && this.canEdit();
  }

  get formTitle(): string {
    return this.isEditing ? 'Modifier la marchandise diverse' : 'Créer une marchandise diverse';
  }

  get submitButtonText(): string {
    if (this.isSaving) {
      return this.isEditing ? 'Modification...' : 'Création...';
    }
    return this.isEditing ? 'Modifier' : 'Créer';
  }

  // === MÉTHODES POUR LES EXEMPLES ===

  getExampleCode(): string {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const sequence = (this.divers.length + 1).toString().padStart(3, '0');
    return `MARC${year}${month}${sequence}`;
  }

  getExampleCodes(): string[] {
    return ['TEXTILES', 'ALIMENTAIRE', 'ELECTRONIQUE', 'CHIMIE', 'AUTOMOBILE', 'MEDICAMENTS'];
  }

  // === MÉTHODES POUR LES ALERTES D'AIDE ===

  getCodeHelp(): string {
    return 'Code d\'identification de la marchandise. Commencez à taper pour voir les codes existants.';
  }

  getNatureHelp(): string {
    const selected = this.diversForm.get('natureMarchandise')?.value;
    if (selected) {
      const info = this.getNatureMarchandiseInfo(selected);
      return info ? info.description : '';
    }
    return 'Sélectionnez la nature de la marchandise selon sa dangerosité et ses exigences de traitement.';
  }

  getPoidsVolumeHelp(): string {
    return 'Le poids (en kg) et/ou le volume (en m³) sont optionnels mais recommandés pour les statistiques.';
  }

  // === TRACKBY FUNCTION ===

  trackByDivers(index: number, item: DiversDto): number {
    return item.id;
  }

  trackByConnaissement(index: number, item: ConnaissementDto): number {
    return item.id;
  }

  // === MÉTHODES POUR LES FILTRES ===

filterConnaissements(): ConnaissementDto[] {
  const filtered = this.connaissements.filter(c => c.typeContenant === TypeContenant.DIVERS);
  console.log('🔍 GESTION-DIVERS - filterConnaissements():', filtered.length, 'sur', this.connaissements.length);
  return filtered;
}

  getDiversByConnaissement(connaissementId: number): DiversDto[] {
    return this.divers.filter(d => d.connaissementId === connaissementId);
  }

  getDiversByNature(nature: NatureMarchandise): DiversDto[] {
    return this.divers.filter(d => d.natureMarchandise === nature);
  }

  // === MÉTHODES DE STATISTIQUES ===

  getTotalPoids(): number {
    return this.divers.reduce((total, divers) => {
      return total + (divers.poids || 0);
    }, 0);
  }

  getTotalVolume(): number {
    return this.divers.reduce((total, divers) => {
      return total + (divers.volume || 0);
    }, 0);
  }

  getCodesUtilises(): string[] {
    const codes = this.divers.map(d => d.codeMarchandise);
    return [...new Set(codes)].sort();
  }

  getNaturesUtilisees(): NatureMarchandise[] {
    const natures = this.divers.map(d => d.natureMarchandise);
    return [...new Set(natures)];
  }

  getCountByNature(nature: NatureMarchandise): number {
    return this.divers.filter(d => d.natureMarchandise === nature).length;
  }

  // === MÉTHODES DE VALIDATION AVANCÉE ===

  validateUniqueCode(): boolean {
    const code = this.diversForm.get('codeMarchandise')?.value;
    if (!code) return true;

    // Dans le contexte réel, on pourrait vouloir permettre plusieurs marchandises avec le même code
    // mais pour des connaissements différents. Ici on fait une validation simple.
    return true;
  }

  getFormValidationMessage(): string {
    if (!this.diversForm.valid) {
      return 'Veuillez remplir tous les champs obligatoires';
    }

    return '';
  }

  // === MÉTHODES POUR LES SUGGESTIONS ===

  getSuggestedCodes(): string[] {
    // Retourner les codes les plus couramment utilisés
    const codesCount = this.divers.reduce((acc, divers) => {
      acc[divers.codeMarchandise] = (acc[divers.codeMarchandise] || 0) + 1;
      return acc;
    }, {} as { [key: string]: number });

    return Object.keys(codesCount)
      .sort((a, b) => codesCount[b] - codesCount[a])
      .slice(0, 5);
  }

  // === MÉTHODES POUR LES STYLES ===

  getNatureBadgeClass(nature: NatureMarchandise): string {
    switch (nature) {
      case NatureMarchandise.NORMAL:
        return 'nature-normal';
      case NatureMarchandise.DANGEREUX:
        return 'nature-dangereux';
      case NatureMarchandise.SPECIAL:
        return 'nature-special';
      default:
        return 'nature-normal';
    }
  }

  // === MÉTHODES DE FORMATAGE ===

  formatPoids(poids?: number): string {
    return poids ? `${poids} kg` : 'N/A';
  }

  formatVolume(volume?: number): string {
    return volume ? `${volume} m³` : 'N/A';
  }

  // === MÉTHODES POUR LES ALERTES DE SÉCURITÉ ===

  hasDangerousMarchandise(): boolean {
    return this.divers.some(d => d.natureMarchandise === NatureMarchandise.DANGEREUX);
  }

  hasSpecialMarchandise(): boolean {
    return this.divers.some(d => d.natureMarchandise === NatureMarchandise.SPECIAL);
  }

  getDangerousCount(): number {
    return this.getCountByNature(NatureMarchandise.DANGEREUX);
  }

  getSpecialCount(): number {
    return this.getCountByNature(NatureMarchandise.SPECIAL);
  }

  // === MÉTHODES POUR L'EXPORT ===

  getDiversSummary(): any {
    return {
      total: this.divers.length,
      totalPoids: this.getTotalPoids(),
      totalVolume: this.getTotalVolume(),
      normal: this.getCountByNature(NatureMarchandise.NORMAL),
      dangereux: this.getCountByNature(NatureMarchandise.DANGEREUX),
      special: this.getCountByNature(NatureMarchandise.SPECIAL),
      codes: this.getCodesUtilises()
    };
  }
}