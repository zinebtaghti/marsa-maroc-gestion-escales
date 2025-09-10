// src/app/features/visite-maritime/components/gestion-conteneur/gestion-conteneur.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Subject, Observable, of } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { VisiteMaritimeService, VisiteMaritimeDto } from '../../services/visite-maritime.service';
import {
  DeclarationMarchandiseService
} from '../../services/declaration-marchandise.service';
import {
  ConnaissementDto,
  ConteneurDto,
  CreateConteneurRequest,
  TypeContenant,
  QuodISO,
  EtatChargement,
  DeclarationMarchandiseUtils
} from '../../models/declaration-marchandise.model';

interface QuodISOOption {
  value: QuodISO;
  label: string;
  description: string;
  longueur: string;
  hauteur: string;
  type: string;
}

@Component({
  selector: 'app-gestion-conteneur',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './gestion-conteneur.component.html',
  styleUrls: ['./gestion-conteneur.component.scss']
})
export class GestionConteneurComponent implements OnInit, OnDestroy {
  visiteMaritimeId!: number;
  visite?: VisiteMaritimeDto;
  connaissements: ConnaissementDto[] = [];
  conteneurs: ConteneurDto[] = [];
  
  conteneurForm!: FormGroup;
  isCreating = false;
  isEditing = false;
  editingId?: number;
  
  isLoading = false;
  isSaving = false;
  errorMessage = '';
  successMessage = '';
  
  // Enums et utilitaires
  TypeContenant = TypeContenant;
  QuodISO = QuodISO;
  EtatChargement = EtatChargement;
  utils = DeclarationMarchandiseUtils;
  
  // Options pour les formulaires
  quodISOOptions: QuodISOOption[] = [
    {
      value: QuodISO.DRY_20_STANDARD,
      label: '22G1 - 20 pieds Standard Dry Van',
      description: '20 pieds, hauteur standard, conteneur sec',
      longueur: '20 pieds',
      hauteur: '8\'6"',
      type: 'Dry Van'
    },
    {
      value: QuodISO.REEFER_20_STANDARD,
      label: '22R1 - 20 pieds Standard Reefer',
      description: '20 pieds, hauteur standard, conteneur frigorifique',
      longueur: '20 pieds',
      hauteur: '8\'6"',
      type: 'Reefer'
    },
    {
      value: QuodISO.DRY_40_STANDARD,
      label: '45G1 - 40 pieds Standard Dry Van',
      description: '40 pieds, hauteur standard, conteneur sec',
      longueur: '40 pieds',
      hauteur: '8\'6"',
      type: 'Dry Van'
    },
    {
      value: QuodISO.REEFER_40_STANDARD,
      label: '45R1 - 40 pieds Standard Reefer',
      description: '40 pieds, hauteur standard, conteneur frigorifique',
      longueur: '40 pieds',
      hauteur: '8\'6"',
      type: 'Reefer'
    },
    {
      value: QuodISO.DRY_40_HIGH,
      label: '45H1 - 40 pieds High Cube Dry Van',
      description: '40 pieds, hauteur haute, conteneur sec',
      longueur: '40 pieds',
      hauteur: '9\'6"',
      type: 'High Cube Dry Van'
    },
    {
      value: QuodISO.OPEN_TOP_20,
      label: '22U1 - 20 pieds Standard Open Top',
      description: '20 pieds, hauteur standard, toit ouvert',
      longueur: '20 pieds',
      hauteur: '8\'6"',
      type: 'Open Top'
    },
    {
      value: QuodISO.OPEN_TOP_40,
      label: '45U1 - 40 pieds Standard Open Top',
      description: '40 pieds, hauteur standard, toit ouvert',
      longueur: '40 pieds',
      hauteur: '8\'6"',
      type: 'Open Top'
    }
  ];

  etatsChargement = [
    { value: EtatChargement.PLEIN, label: 'Plein', icon: '', color: '' },
    { value: EtatChargement.VIDE, label: 'Vide', icon: '', color: '' }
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
        this.loadConteneurForEdit(this.editingId);
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

private initForm(): void {
  this.conteneurForm = this.fb.group({
    connaissementId: ['', Validators.required],
    numeroConteneur: ['', [Validators.required, this.conteneurValidator.bind(this)]],
    quodISO: ['', Validators.required],
    horsGabarit: [false],
    part: [''],
    numeroScelle: [''],
    tare: ['', [Validators.min(0)]],
    poidsBrut: ['', [Validators.min(0)]],
    etatChargement: ['', Validators.required],
    tonnage: ['', [Validators.min(0)]]
  });

  // SUPPRIMER le valueChanges qui causait des conflits
  // Le nettoyage se fait maintenant directement dans le validateur
}

  // Validateur personnalisé pour le numéro de conteneur
// Corrections dans gestion-conteneur.component.ts

// 1. Corriger la méthode generateSuggestedNumero()
generateSuggestedNumero(): void {
  const letters = ['ABCD', 'EFGH', 'IJKL', 'MNOP', 'QRST', 'UVWX'];
  const randomLetters = letters[Math.floor(Math.random() * letters.length)];
  const randomNumbers = Math.floor(Math.random() * 10000000).toString().padStart(7, '0');
  
  // S'assurer qu'il n'y a absolument aucun espace
  const suggested = `${randomLetters}${randomNumbers}`.replace(/\s+/g, '');
  
  console.log('🎲 Numéro généré:', {
    letters: randomLetters,
    numbers: randomNumbers,
    final: suggested,
    length: suggested.length
  });
  
  this.conteneurForm.patchValue({
    numeroConteneur: suggested
  });
  
  // Forcer la validation après la génération
  this.conteneurForm.get('numeroConteneur')?.updateValueAndValidity();
}
cleanCurrentNumero(): void {
  const control = this.conteneurForm.get('numeroConteneur');
  if (control && control.value) {
    const cleaned = control.value.toString().replace(/\s+/g, '').toUpperCase().slice(0, 11);
    if (cleaned !== control.value) {
      control.setValue(cleaned);
      console.log('🧹 Numéro nettoyé:', {
        before: control.value,
        after: cleaned
      });
    }
  }
}

// 2. Améliorer le validateur pour être plus explicite
private conteneurValidator(control: any) {
  if (!control.value) return null;
  
  // IMPORTANT: Nettoyer la valeur DANS le validateur
  const originalValue = control.value.toString();
  const cleanedValue = originalValue.replace(/\s+/g, '').toUpperCase().slice(0, 11);
  
  console.log('🔍 Validation conteneur:', {
    originalValue,
    cleanedValue,
    shouldUpdate: cleanedValue !== originalValue
  });
  
  // Si la valeur a besoin d'être nettoyée, la mettre à jour
  if (cleanedValue !== originalValue && cleanedValue.length > 0) {
    // Utiliser setTimeout pour éviter les problèmes de cycle de validation
    setTimeout(() => {
      control.setValue(cleanedValue, { emitEvent: false });
    }, 0);
  }
  
  // Valider la valeur nettoyée
  const isValid = /^[A-Z]{4}[0-9]{7}$/.test(cleanedValue);
  
  console.log('🔍 Résultat validation:', {
    cleanedValue,
    isValid,
    length: cleanedValue.length,
    pattern: /^[A-Z]{4}[0-9]{7}$/.test(cleanedValue)
  });
  
  return isValid ? null : { invalidConteneur: true };
}

  getConnaissementNumero(connaissementId: number): string {
    if (!this.connaissements || !connaissementId) {
      return 'N/A';
    }
    const connaissement = this.connaissements.find(c => c && c.id === connaissementId);
    return connaissement?.numeroConnaissement || 'N/A';
  }

  get quodISOValue(): QuodISO | null {
    const value = this.quodISOControl?.value;
    return value ? value as QuodISO : null;
  }

  // Getter sûr pour les informations du QuodISO sélectionné
  get selectedQuodISOInfo(): QuodISOOption | null {
    return this.getQuodISOInfoSafe();
  }

  // Méthodes sûres pour QuodISO
  getQuodISOInfoSafe(): QuodISOOption | null {
    const quodISO = this.quodISOValue;
    return quodISO ? this.getQuodISOInfo(quodISO) || null : null;
  }

  getQuodISOBadgeClassSafe(): string {
    const quodISO = this.quodISOValue;
    return quodISO ? this.getQuodISOBadgeClass(quodISO) : 'quod-standard';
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
          
          // Charger les connaissements de type conteneur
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
  console.log('📋 Chargement de TOUS les connaissements de la visite');
  
  // Alternative 1: Charger tous les connaissements puis filtrer
  this.declarationService.getConnaissementsByVisiteMaritimeId(this.visiteMaritimeId)
    .pipe(takeUntil(this.destroy$))
    .subscribe({
      next: (allConnaissements) => {
        console.log('✅ TOUS les connaissements chargés:', allConnaissements);
        
        // Filtrer côté client selon le type voulu
        // Pour conteneur:
        this.connaissements = allConnaissements.filter(c => c.typeContenant === TypeContenant.CONTENEUR);
        
        // Pour RoRo:
        // this.connaissements = allConnaissements.filter(c => c.typeContenant === TypeContenant.RORO);
        
        // Pour Divers:
        // this.connaissements = allConnaissements.filter(c => c.typeContenant === TypeContenant.DIVERS);
        
        console.log('✅ Connaissements filtrés:', this.connaissements.length);
        this.debugConnaissements();
        
        // Charger les éléments spécifiques (conteneurs/roros/divers)
        this.loadConteneurs(); // ou loadRoRos() ou loadDivers()
      },
      error: (error) => {
        console.error('❌ Erreur chargement connaissements:', error);
        this.errorMessage = 'Erreur lors du chargement des connaissements';
        this.isLoading = false;
      }
    });
}


  private loadConteneurs(): void {
    this.declarationService.getConteneursByVisiteMaritimeId(this.visiteMaritimeId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (conteneurs) => {
          this.conteneurs = conteneurs;
          console.log('✅ Conteneurs chargés:', conteneurs.length);
        },
        error: (error) => {
          console.error('❌ Erreur chargement conteneurs:', error);
          this.errorMessage = 'Erreur lors du chargement des conteneurs';
        },
        complete: () => {
          this.isLoading = false;
        }
      });
  }

  private loadConteneurForEdit(id: number): void {
    this.declarationService.getConteneurById(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (conteneur) => {
          this.populateFormForEdit(conteneur);
          this.startEditing();
        },
        error: (error) => {
          console.error('❌ Erreur chargement conteneur pour édition:', error);
          this.errorMessage = 'Conteneur non trouvé';
        }
      });
  }

  private populateFormForEdit(conteneur: ConteneurDto): void {
    this.conteneurForm.patchValue({
      connaissementId: conteneur.connaissementId,
      numeroConteneur: conteneur.numeroConteneur,
      quodISO: conteneur.quodISO,
      horsGabarit: conteneur.horsGabarit,
      part: conteneur.part || '',
      numeroScelle: conteneur.numeroScelle || '',
      tare: conteneur.tare || '',
      poidsBrut: conteneur.poidsBrut || '',
      etatChargement: conteneur.etatChargement,
      tonnage: conteneur.tonnage || ''
    });
  }

  // === GESTION DU FORMULAIRE ===

  startCreating(): void {
    this.isCreating = true;
    this.isEditing = false;
    this.editingId = undefined;
    this.conteneurForm.reset();
    this.conteneurForm.patchValue({ horsGabarit: false });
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
    this.conteneurForm.reset();
    this.clearMessages();
    
    // Nettoyer les query params
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {},
      replaceUrl: true
    });
  }

 onSubmit(): void {
  console.log('📝 Tentative de soumission...');
  this.debugFormValidation();
  
  if (this.conteneurForm.valid && !this.isSaving) {
    if (this.isEditing && this.editingId) {
      this.updateConteneur();
    } else {
      this.createConteneur();
    }
  } else {
    console.log('❌ Formulaire invalide, marquage des champs comme touchés');
    this.markFormGroupTouched();
  }
}


  private markFormGroupTouched(): void {
    Object.keys(this.conteneurForm.controls).forEach(key => {
      const control = this.conteneurForm.get(key);
      control?.markAsTouched();
    });
  }

  private createConteneur(): void {
    this.isSaving = true;
    this.clearMessages();
    
    const formValue = this.conteneurForm.value;
    
    const request: CreateConteneurRequest = {
      connaissementId: formValue.connaissementId,
      numeroConteneur: formValue.numeroConteneur,
      quodISO: formValue.quodISO,
      horsGabarit: formValue.horsGabarit || false,
      part: formValue.part || undefined,
      numeroScelle: formValue.numeroScelle || undefined,
      tare: formValue.tare || undefined,
      poidsBrut: formValue.poidsBrut || undefined,
      etatChargement: formValue.etatChargement,
      tonnage: formValue.tonnage || undefined
    };

    // Validation côté client
    const validationErrors = this.utils.validateCreateConnaissementRequest({
      visiteMaritimeId: this.visiteMaritimeId,
      numeroConnaissement: request.numeroConteneur, // Adapter selon vos besoins
      typeContenant: TypeContenant.CONTENEUR,
      tonnage: request.tonnage
    });
    if (validationErrors.length > 0) {
      this.errorMessage = validationErrors.join(', ');
      this.isSaving = false;
      return;
    }

    console.log('📝 Création conteneur:', request);

    this.declarationService.createConteneur(request)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (conteneur) => {
          console.log('✅ Conteneur créé:', conteneur);
          this.successMessage = `Conteneur ${conteneur.numeroConteneur} créé avec succès !`;
          
          // Recharger la liste et fermer le formulaire
          this.loadConteneurs();
          this.cancelForm();
        },
        error: (error) => {
          console.error('❌ Erreur création conteneur:', error);
          this.errorMessage = error.error?.message || 'Erreur lors de la création du conteneur';
        },
        complete: () => {
          this.isSaving = false;
        }
      });
  }

  private updateConteneur(): void {
    if (!this.editingId) return;
    
    this.isSaving = true;
    this.clearMessages();
    
    const formValue = this.conteneurForm.value;
    
    const request: CreateConteneurRequest = {
      connaissementId: formValue.connaissementId,
      numeroConteneur: formValue.numeroConteneur,
      quodISO: formValue.quodISO,
      horsGabarit: formValue.horsGabarit || false,
      part: formValue.part || undefined,
      numeroScelle: formValue.numeroScelle || undefined,
      tare: formValue.tare || undefined,
      poidsBrut: formValue.poidsBrut || undefined,
      etatChargement: formValue.etatChargement,
      tonnage: formValue.tonnage || undefined
    };

    // Validation côté client
    const validationErrors = this.utils.validateCreateConnaissementRequest({
      visiteMaritimeId: this.visiteMaritimeId,
      numeroConnaissement: request.numeroConteneur, // Adapter selon vos besoins
      typeContenant: TypeContenant.CONTENEUR,
      tonnage: request.tonnage
    });
    if (validationErrors.length > 0) {
      this.errorMessage = validationErrors.join(', ');
      this.isSaving = false;
      return;
    }

    console.log('📝 Modification conteneur:', this.editingId, request);

    this.declarationService.updateConteneur(this.editingId, request)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (conteneur) => {
          console.log('✅ Conteneur modifié:', conteneur);
          this.successMessage = `Conteneur ${conteneur.numeroConteneur} modifié avec succès !`;
          
          // Recharger la liste et fermer le formulaire
          this.loadConteneurs();
          this.cancelForm();
        },
        error: (error) => {
          console.error('❌ Erreur modification conteneur:', error);
          this.errorMessage = error.error?.message || 'Erreur lors de la modification du conteneur';
        },
        complete: () => {
          this.isSaving = false;
        }
      });
  }

  editConteneur(conteneur: ConteneurDto): void {
    this.editingId = conteneur.id;
    this.populateFormForEdit(conteneur);
    this.startEditing();
  }

  deleteConteneur(conteneur: ConteneurDto): void {
    if (confirm(`Êtes-vous sûr de vouloir supprimer le conteneur ${conteneur.numeroConteneur} ?`)) {
      this.declarationService.deleteConteneur(conteneur.id)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            console.log('✅ Conteneur supprimé');
            this.successMessage = `Conteneur ${conteneur.numeroConteneur} supprimé avec succès !`;
            this.loadConteneurs();
          },
          error: (error) => {
            console.error('❌ Erreur suppression conteneur:', error);
            this.errorMessage = 'Erreur lors de la suppression du conteneur';
          }
        });
    }
  }

  // === MÉTHODES D'AIDE POUR LE FORMULAIRE ===

  isFieldInvalid(fieldName: string): boolean {
    const field = this.conteneurForm.get(fieldName);
    return !!(field && field.invalid && field.touched);
  }

getFieldError(fieldName: string): string {
  const field = this.conteneurForm.get(fieldName);
  
  if (field?.errors) {
    if (field.errors['required']) {
      return this.getRequiredErrorMessage(fieldName);
    }
    if (field.errors['min']) {
      return `La valeur doit être supérieure ou égale à ${field.errors['min'].min}`;
    }
    if (field.errors['invalidConteneur']) {
      const currentValue = field.value || '';
      const cleaned = currentValue.toString().replace(/\s+/g, '').toUpperCase();
      
      console.log('❌ Analyse erreur conteneur:', {
        currentValue,
        cleaned,
        length: cleaned.length,
        expectedLength: 11,
        pattern: /^[A-Z]{4}[0-9]{7}$/.test(cleaned)
      });
      
      if (cleaned.length === 0) {
        return 'Le numéro de conteneur est obligatoire';
      }
      if (cleaned.length < 11) {
        return `Numéro trop court: ${cleaned.length}/11 caractères (format: 4 lettres + 7 chiffres)`;
      }
      if (cleaned.length > 11) {
        return `Numéro trop long: ${cleaned.length}/11 caractères (format: 4 lettres + 7 chiffres)`;
      }
      if (!/^[A-Z]{4}/.test(cleaned.substring(0, 4))) {
        return 'Les 4 premiers caractères doivent être des lettres majuscules';
      }
      if (!/^[0-9]{7}$/.test(cleaned.substring(4))) {
        return 'Les 7 derniers caractères doivent être des chiffres';
      }
      
      return 'Format invalide: 4 lettres majuscules + 7 chiffres (ex: ABCD1234567)';
    }
  }
  
  return '';
}
cleanNumeroConteneur(numero: string): string {
  if (!numero) return '';
  return numero.replace(/\s+/g, '').toUpperCase().slice(0, 11);
}
validateNumeroConteneur(numero: string): boolean {
  if (!numero) return false;
  const cleaned = this.cleanNumeroConteneur(numero);
  return /^[A-Z]{4}[0-9]{7}$/.test(cleaned);
}

  private getRequiredErrorMessage(fieldName: string): string {
    const messages: { [key: string]: string } = {
      connaissementId: 'Le connaissement est obligatoire',
      numeroConteneur: 'Le numéro de conteneur est obligatoire',
      quodISO: 'Le QuodISO est obligatoire',
      etatChargement: 'L\'état de chargement est obligatoire'
    };
    
    return messages[fieldName] || 'Ce champ est obligatoire';
  }

  // === MÉTHODES UTILITAIRES POUR L'AFFICHAGE ===

  getVisiteTitle(): string {
    if (!this.visite) return 'Gestion des Conteneurs';
    return `Conteneurs - Visite ${this.visite.numeroVisite}`;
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
    // Utiliser directement la valeur de l'enum ou créer une méthode dans le service
    return this.visite.typeVisite === 'IMPORT' ? 'Import' : 'Export';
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

  getQuodISOLabel(quod: QuodISO): string {
    return this.utils.getQuodISOLabel(quod);
  }

  getQuodISOInfo(quod: QuodISO): QuodISOOption | null {
    return this.quodISOOptions.find(option => option.value === quod) || null;
  }

  getEtatChargementLabel(etat: EtatChargement): string {
    return this.utils.getEtatChargementLabel(etat);
  }

  getEtatChargementInfo(etat: EtatChargement): any {
    return this.etatsChargement.find(e => e.value === etat);
  }

  getConnaissementLabel(connaissement: ConnaissementDto): string {
    return `${connaissement.numeroConnaissement} (${this.utils.getTypeContenantLabel(connaissement.typeContenant)})`;
  }

  // Méthode sûre pour obtenir les informations QuodISO depuis une valeur
  getQuodISOInfoFromValue(value: any): QuodISOOption | null {
    if (!value) return null;
    return this.getQuodISOInfo(value as QuodISO);
  }

  // === MÉTHODES DE CALCUL ===

  calculatePoidsNet(conteneur: ConteneurDto): number | null {
    return this.utils.calculatePoidsNet(conteneur);
  }

  getPoidsNetDisplay(conteneur: ConteneurDto): string {
    const poidsNet = this.calculatePoidsNet(conteneur);
    return poidsNet ? `${poidsNet.toFixed(2)} T` : 'N/A';
  }

  // === MÉTHODES DE NAVIGATION ===

  goBack(): void {
    this.router.navigate(['/visite-maritime/declaration', this.visiteMaritimeId]);
  }

  goToVisite(): void {
    this.router.navigate(['/visite-maritime/consulter', this.visiteMaritimeId]);
  }

  // === MÉTHODES D'AIDE ===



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
  console.log('🔍 hasConnaissements() CONTENEUR:', result, 'Filtrés:', filtered.length, 'Total:', this.connaissements.length);
  return result;
}
  // Vérification sûre pour les calculs de poids
  canCalculatePoidsNet(): boolean {
    const tare = this.conteneurForm.get('tare')?.value;
    const poidsBrut = this.conteneurForm.get('poidsBrut')?.value;
    return !!(tare && poidsBrut && !isNaN(tare) && !isNaN(poidsBrut));
  }

  // === GETTERS POUR LE TEMPLATE ===

  get connaissementIdControl() {
    return this.conteneurForm.get('connaissementId');
  }

  get numeroConteneurControl() {
    return this.conteneurForm.get('numeroConteneur');
  }

  get quodISOControl() {
    return this.conteneurForm.get('quodISO');
  }

  get etatChargementControl() {
    return this.conteneurForm.get('etatChargement');
  }

  get isFormValid(): boolean {
  const valid = this.conteneurForm.valid;
  console.log('🔍 isFormValid:', valid, 'Status:', this.conteneurForm.status);
  
  // Debug des erreurs par champ
  Object.keys(this.conteneurForm.controls).forEach(key => {
    const control = this.conteneurForm.get(key);
    if (control && control.errors) {
      console.log(`❌ Erreur sur ${key}:`, control.errors);
    }
  });
  
  return valid;
}
debugFormValidation(): void {
  console.log('🔍 DEBUG FORM VALIDATION');
  console.log('Form valid:', this.conteneurForm.valid);
  console.log('Form status:', this.conteneurForm.status);
  console.log('Form value:', this.conteneurForm.value);
  
  // Vérifier chaque contrôle
  Object.keys(this.conteneurForm.controls).forEach(key => {
    const control = this.conteneurForm.get(key);
    if (control) {
      console.log(`${key}:`, {
        value: control.value,
        valid: control.valid,
        errors: control.errors,
        touched: control.touched,
        dirty: control.dirty
      });
    }
  });
  
  // Vérifier les validations personnalisées
  console.log('Validation poids:', this.validatePoidsCoherence());
  console.log('Message validation:', this.getFormValidationMessage());
}


  get canSubmit(): boolean {
  const formValid = this.conteneurForm.valid;
  const notSaving = !this.isSaving;
  const canEdit = this.canEdit();
  const noValidationErrors = this.getFormValidationMessage() === '';
  
  console.log('🔍 canSubmit debug:', {
    formValid,
    notSaving,
    canEdit,
    noValidationErrors,
    formStatus: this.conteneurForm.status,
    formErrors: this.conteneurForm.errors
  });
  
  return formValid && notSaving && canEdit && noValidationErrors;
}

  get formTitle(): string {
    return this.isEditing ? 'Modifier le conteneur' : 'Créer un conteneur';
  }

  get submitButtonText(): string {
    if (this.isSaving) {
      return this.isEditing ? 'Modification...' : 'Création...';
    }
    return this.isEditing ? 'Modifier' : 'Créer';
  }

  // === MÉTHODES POUR LES EXEMPLES ===

 getExampleNumero(): string {
  return 'ABCD1234567';
}


  // === MÉTHODES POUR LES ALERTES D'AIDE ===

getNumeroHelp(): string {
  const currentValue = this.conteneurForm.get('numeroConteneur')?.value;
  
  if (currentValue) {
    const cleaned = currentValue.toString().replace(/\s+/g, '').toUpperCase();
    const isValid = /^[A-Z]{4}[0-9]{7}$/.test(cleaned);
    
    return `Valeur actuelle: "${currentValue}" → "${cleaned}" ${isValid ? '✅' : '❌'} (${cleaned.length}/11)`;
  }
  
  return 'Format requis: 4 lettres majuscules suivies de 7 chiffres (ex: ABCD1234567)';
}


  getQuodISOHelp(): string {
    const selected = this.conteneurForm.get('quodISO')?.value;
    if (selected) {
      const info = this.getQuodISOInfo(selected);
      return info ? info.description : '';
    }
    return 'Sélectionnez le type et les dimensions du conteneur selon la norme ISO.';
  }

  getPoidsHelp(): string {
    return 'Tare = poids du conteneur vide, Poids brut = conteneur + marchandise, Poids net = calculé automatiquement';
  }

  // === TRACKBY FUNCTION ===

  trackByConteneur(index: number, item: ConteneurDto): number {
    return item.id;
  }

  trackByConnaissement(index: number, item: ConnaissementDto): number {
    return item.id;
  }

  // === MÉTHODES POUR LES STYLES ===

  getEtatBadgeClass(etat: EtatChargement): string {
    return etat === EtatChargement.PLEIN ? 'etat-plein' : 'etat-vide';
  }

  getQuodISOBadgeClass(quod: QuodISO): string {
    const quodStr = quod.toString();
    if (quodStr.includes('REEFER')) return 'quod-reefer';
    if (quodStr.includes('OPEN_TOP')) return 'quod-open';
    if (quodStr.includes('HIGH')) return 'quod-high';
    return 'quod-standard';
  }

  // === MÉTHODES DE VALIDATION AVANCÉE ===

  validatePoidsCoherence(): string[] {
    const errors: string[] = [];
    const tare = this.conteneurForm.get('tare')?.value;
    const poidsBrut = this.conteneurForm.get('poidsBrut')?.value;

    if (tare && poidsBrut && tare >= poidsBrut) {
      errors.push('La tare ne peut pas être supérieure ou égale au poids brut');
    }

    return errors;
  }

 getFormValidationMessage(): string {
  // D'abord vérifier la validité générale du formulaire
  if (!this.conteneurForm.valid) {
    return 'Veuillez remplir tous les champs obligatoires';
  }

  // Ensuite vérifier la cohérence des poids seulement si le formulaire est valide
  const poidsErrors = this.validatePoidsCoherence();
  if (poidsErrors.length > 0) {
    return poidsErrors[0];
  }

  // Si tout est OK, retourner une chaîne vide
  return '';
}

  // === MÉTHODES POUR LES FILTRES ===

filterConnaissements(): ConnaissementDto[] {
  const filtered = this.connaissements.filter(c => c.typeContenant === TypeContenant.CONTENEUR);
  console.log('🔍 filterConnaissements() CONTENEUR:', filtered.length, 'sur', this.connaissements.length);
  return filtered;
}
  getConteneursByConnaissement(connaissementId: number): ConteneurDto[] {
    return this.conteneurs.filter(c => c.connaissementId === connaissementId);
  }

  // === MÉTHODES DE STATISTIQUES ===

  getTotalPoids(): number {
    return this.conteneurs.reduce((total, conteneur) => {
      return total + (conteneur.poidsBrut || 0);
    }, 0);
  }

  getTotalTonnage(): number {
    return this.conteneurs.reduce((total, conteneur) => {
      return total + (conteneur.tonnage || 0);
    }, 0);
  }

  getConteneursByQuodISO(): Map<QuodISO, number> {
    const map = new Map<QuodISO, number>();
    this.conteneurs.forEach(conteneur => {
      const count = map.get(conteneur.quodISO) || 0;
      map.set(conteneur.quodISO, count + 1);
    });
    return map;
  }

  getConteneur20Pieds(): number {
    return this.conteneurs.filter(c => 
      c.quodISO === QuodISO.DRY_20_STANDARD || 
      c.quodISO === QuodISO.REEFER_20_STANDARD ||
      c.quodISO === QuodISO.OPEN_TOP_20
    ).length;
  }

  getConteneur40Pieds(): number {
    return this.conteneurs.filter(c => 
      c.quodISO === QuodISO.DRY_40_STANDARD || 
      c.quodISO === QuodISO.REEFER_40_STANDARD ||
      c.quodISO === QuodISO.DRY_40_HIGH ||
      c.quodISO === QuodISO.OPEN_TOP_40
    ).length;
  }

  getConteneursPlein(): number {
    return this.conteneurs.filter(c => c.etatChargement === EtatChargement.PLEIN).length;
  }

  getConteneursVide(): number {
    return this.conteneurs.filter(c => c.etatChargement === EtatChargement.VIDE).length;
  }

  getConteneursHorsGabarit(): number {
    return this.conteneurs.filter(c => c.horsGabarit).length;
  }

  // === MÉTHODES DE VALIDATION UNIQUE ===

  validateUniqueNumero(): boolean {
    const numero = this.conteneurForm.get('numeroConteneur')?.value;
    if (!numero) return true;

    // Vérifier si le numéro existe déjà (sauf pour l'édition du même élément)
    const existingConteneur = this.conteneurs.find(c => 
      c.numeroConteneur === numero && c.id !== this.editingId
    );

    return !existingConteneur;
  }

  // === MÉTHODES POUR L'EXPORT ===

  getConteneursSummary(): any {
    return {
      total: this.conteneurs.length,
      totalPoids: this.getTotalPoids(),
      totalTonnage: this.getTotalTonnage(),
      conteneurs20: this.getConteneur20Pieds(),
      conteneurs40: this.getConteneur40Pieds(),
      pleins: this.getConteneursPlein(),
      vides: this.getConteneursVide(),
      horsGabarit: this.getConteneursHorsGabarit(),
      repartitionQuodISO: Object.fromEntries(this.getConteneursByQuodISO())
    };
  }

  // === MÉTHODES POUR LES SUGGESTIONS ===

  getSuggestedQuodISO(): QuodISO[] {
    // Retourner les QuodISO les plus couramment utilisés
    const quodISOCount = this.conteneurs.reduce((acc, conteneur) => {
      acc[conteneur.quodISO] = (acc[conteneur.quodISO] || 0) + 1;
      return acc;
    }, {} as { [key: string]: number });

    return Object.keys(quodISOCount)
      .sort((a, b) => quodISOCount[b] - quodISOCount[a])
      .slice(0, 3) as QuodISO[];
  }

  // === MÉTHODES POUR LES ALERTES ===

  hasPoidsInconsistency(): boolean {
    return this.conteneurs.some(c => {
      if (c.tare && c.poidsBrut) {
        return c.tare >= c.poidsBrut;
      }
      return false;
    });
  }

  getPoidsInconsistencyCount(): number {
    return this.conteneurs.filter(c => {
      if (c.tare && c.poidsBrut) {
        return c.tare >= c.poidsBrut;
      }
      return false;
    }).length;
  }

  // === MÉTHODES POUR LES RECHERCHES ===

  searchConteneurs(searchTerm: string): ConteneurDto[] {
    if (!searchTerm) return this.conteneurs;
    
    const term = searchTerm.toLowerCase();
    return this.conteneurs.filter(conteneur =>
      conteneur.numeroConteneur.toLowerCase().includes(term) ||
      conteneur.numeroScelle?.toLowerCase().includes(term) ||
      this.getQuodISOLabel(conteneur.quodISO).toLowerCase().includes(term)
    );
  }

  // === MÉTHODES POUR LE FORMATAGE ===

  formatPoids(poids?: number): string {
    return poids ? `${poids} T` : 'N/A';
  }

  formatNumeroScelle(numero?: string): string {
    return numero || 'N/A';
  }

  formatPart(part?: string): string {
    return part || 'N/A';
  }

  // === MÉTHODES DE COMPARAISON ===

  compareConteneurs(a: ConteneurDto, b: ConteneurDto): number {
    return a.numeroConteneur.localeCompare(b.numeroConteneur);
  }

  sortConteneursByNumero(): void {
    this.conteneurs.sort(this.compareConteneurs);
  }

  sortConteneursByQuodISO(): void {
    this.conteneurs.sort((a, b) => {
      const aLabel = this.getQuodISOLabel(a.quodISO);
      const bLabel = this.getQuodISOLabel(b.quodISO);
      return aLabel.localeCompare(bLabel);
    });
  }

  sortConteneursByEtat(): void {
    this.conteneurs.sort((a, b) => {
      const aLabel = this.getEtatChargementLabel(a.etatChargement);
      const bLabel = this.getEtatChargementLabel(b.etatChargement);
      return aLabel.localeCompare(bLabel);
    });
  }

  // === MÉTHODES POUR LES VALIDATIONS AVANCÉES ===

  validateFormCompleteness(): string[] {
    const warnings: string[] = [];
    
    if (!this.conteneurForm.get('tare')?.value && !this.conteneurForm.get('poidsBrut')?.value) {
      warnings.push('Il est recommandé de renseigner au moins la tare ou le poids brut');
    }
    
    if (!this.conteneurForm.get('tonnage')?.value) {
      warnings.push('Le tonnage déclaré est recommandé pour les statistiques');
    }
    
    return warnings;
  }

  // === MÉTHODES POUR LES NOTIFICATIONS ===

  showValidationWarnings(): void {
    const warnings = this.validateFormCompleteness();
    if (warnings.length > 0) {
      console.warn('⚠️ Avertissements de validation:', warnings);
    }
  }

  // === MÉTHODES POUR L'HISTORIQUE ===

  getRecentlyUsedQuodISO(): QuodISO[] {
    // Retourner les 3 derniers QuodISO utilisés
    const recent = this.conteneurs
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 3)
      .map(c => c.quodISO);
    
    return [...new Set(recent)]; // Supprimer les doublons
  }

  // === MÉTHODES POUR LES PERFORMANCES ===

  shouldShowOptimizationTips(): boolean {
    return this.conteneurs.length > 20;
  }

  getOptimizationTips(): string[] {
    const tips: string[] = [];
    
    if (this.getConteneursHorsGabarit() > 0) {
      tips.push('Conteneurs hors gabarit détectés - vérifiez la planification du navire');
    }
    
    if (this.hasPoidsInconsistency()) {
      tips.push('Incohérences de poids détectées - vérifiez les données');
    }
    
    const ratio20vs40 = this.getConteneur20Pieds() / (this.getConteneur40Pieds() || 1);
    if (ratio20vs40 > 3) {
      tips.push('Forte proportion de conteneurs 20 pieds - optimisation possible');
    }
    
    return tips;
  }

  // === MÉTHODES POUR L'ACCESSIBILITÉ ===

  getAriaLabel(conteneur: ConteneurDto): string {
    return `Conteneur ${conteneur.numeroConteneur}, ${this.getQuodISOLabel(conteneur.quodISO)}, ${this.getEtatChargementLabel(conteneur.etatChargement)}`;
  }

  // === MÉTHODES POUR LES RACCOURCIS CLAVIER ===

  onKeyboardShortcut(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey) {
      switch (event.key) {
        case 'n':
          event.preventDefault();
          if (!this.isCreating && this.canEdit()) {
            this.startCreating();
          }
          break;
        case 's':
          event.preventDefault();
          if (this.isCreating && this.canSubmit) {
            this.onSubmit();
          }
          break;
        case 'Escape':
          event.preventDefault();
          if (this.isCreating) {
            this.cancelForm();
          }
          break;
      }
    }
  }

  // === MÉTHODES POUR LES TOOLTIPS ===

  getConteneurTooltip(conteneur: ConteneurDto): string {
    const parts: string[] = [];
    
    if (conteneur.poidsBrut) {
      parts.push(`Poids brut: ${conteneur.poidsBrut} T`);
    }
    
    if (conteneur.tare) {
      parts.push(`Tare: ${conteneur.tare} T`);
    }
    
    const poidsNet = this.calculatePoidsNet(conteneur);
    if (poidsNet) {
      parts.push(`Poids net: ${poidsNet.toFixed(2)} T`);
    }
    
    if (conteneur.horsGabarit) {
      parts.push('⚠️ Hors gabarit');
    }
    
    return parts.join(' | ');
  }

  // === MÉTHODES POUR LA PERSISTENCE LOCALE ===

  saveFormDraft(): void {
    const draft = this.conteneurForm.value;
    // Note: localStorage n'est pas disponible dans les artifacts Claude
    // Cette méthode pourrait être implémentée côté application
    console.log('💾 Brouillon sauvegardé:', draft);
  }

  loadFormDraft(): void {
    // Note: localStorage n'est pas disponible dans les artifacts Claude
    // Cette méthode pourrait être implémentée côté application
    console.log('📂 Chargement du brouillon...');
  }

  clearFormDraft(): void {
    // Note: localStorage n'est pas disponible dans les artifacts Claude
    // Cette méthode pourrait être implémentée côté application
    console.log('🗑️ Brouillon supprimé');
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
debugNumeroConteneur(): void {
  const control = this.conteneurForm.get('numeroConteneur');
  if (control) {
    const value = control.value || '';
    const cleaned = value.toString().replace(/\s+/g, '').toUpperCase();
    
    console.log('🔍 DEBUG NUMERO CONTENEUR:', {
      rawValue: value,
      cleanedValue: cleaned,
      length: cleaned.length,
      valid: control.valid,
      errors: control.errors,
      pattern: /^[A-Z]{4}[0-9]{7}$/.test(cleaned),
      letters: cleaned.substring(0, 4),
      numbers: cleaned.substring(4),
      lettersValid: /^[A-Z]{4}$/.test(cleaned.substring(0, 4)),
      numbersValid: /^[0-9]{7}$/.test(cleaned.substring(4))
    });
  }
}
}