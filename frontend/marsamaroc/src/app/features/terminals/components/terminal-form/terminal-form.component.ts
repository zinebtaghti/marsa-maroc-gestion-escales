// src/app/features/terminals/components/terminal-form/terminal-form.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { TerminalService } from '../../services/terminal.service';
import { AuthService } from '../../../../auth/services/auth.service';
import { PortService } from '../../../ports/services/port.service';
import { 
  TerminalDto, 
  CreateTerminalRequest, 
  UpdateTerminalRequest,
  CargoTypeDto,
  TerminalStatus,
  PortOption
} from '../../models/terminal.model';
import { UserProfile } from '../../../../auth/models/user-profile.model';

@Component({
  selector: 'app-terminal-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './terminal-form.component.html',
  styleUrls: ['./terminal-form.component.scss']
})
export class TerminalFormComponent implements OnInit, OnDestroy {
  terminalForm: FormGroup;
  isEditMode = false;
  isLoading = false;
  isSaving = false;
  error: string | null = null;
  terminalId: number | null = null;

  // 🔥 OPTIONS POUR LES SÉLECTEURS
  cargoTypes: CargoTypeDto[] = [];
  terminalStatuses = Object.values(TerminalStatus);
  ports: PortOption[] = [];
  
  // 🔥 ÉTATS DE CHARGEMENT
  loadingPorts = false;
  loadingCargoTypes = false;
  portsError: string | null = null;
  cargoTypesError: string | null = null;

  private subscriptions = new Subscription();

  constructor(
    private fb: FormBuilder,
    public terminalService: TerminalService, // 🔥 PUBLIC pour le template
    public authService: AuthService,
    private portService: PortService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.terminalForm = this.createForm();
  }

  ngOnInit(): void {
    this.loadPorts();
    this.loadCargoTypes();
    this.checkRouteParams();
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  canSave(): boolean {
    const isLoggedIn = this.authService.isLoggedIn();
    
    if (!isLoggedIn) {
      console.log('🔍 canSave() - Pas connecté');
      return false;
    }
    
    const userRoles = this.authService.getCurrentUserRoles();
    const currentUser = this.authService.getCurrentUser();
    const token = this.authService.getAccessToken(); // 🔥 CORRECTION: getAccessToken au lieu de getToken
    const isOperator = userRoles.includes('OPERATOR');
    
    console.log('🔍 canSave() - User:', currentUser?.username);
    console.log('🔍 canSave() - getCurrentUserRoles():', userRoles);
    console.log('🔍 canSave() - IsOperator:', isOperator);
    console.log('🔍 canSave() - Token présent:', !!token);
    
    return isOperator;
  }

  private createForm(): FormGroup {
    return this.fb.group({
      code: ['', [
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(10),
        Validators.pattern(/^[A-Z0-9]+$/)
      ]],
      designation: ['', [
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(100)
      ]],
      description: ['', [Validators.maxLength(500)]],
      portId: [null, [Validators.required]],
      cargoTypeCode: [null, [Validators.required]],
      longueur: [null, [
        Validators.required,
        Validators.min(1),
        Validators.max(10000)
      ]],
      largeur: [null, [
        Validators.required,
        Validators.min(1),
        Validators.max(10000)
      ]],
      profondeur: [null, [
        Validators.required,
        Validators.min(1),
        Validators.max(100)
      ]],
      capaciteMaximale: [null, [
        Validators.required,
        Validators.min(1),
        Validators.max(10000000)
      ]],
      equipements: [''],
      statut: [TerminalStatus.ACTIF, [Validators.required]]
    });
  }

  private checkRouteParams(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam && idParam !== 'new') {
      this.terminalId = parseInt(idParam, 10);
      this.isEditMode = true;
      this.loadTerminal();
    }
  }

  private loadTerminal(): void {
    if (!this.terminalId) return;

    this.isLoading = true;
    this.error = null;

    this.terminalService.getTerminalById(this.terminalId).subscribe({
      next: (terminal) => {
        this.populateForm(terminal);
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Erreur lors du chargement du terminal:', error);
        this.error = 'Impossible de charger le terminal';
        this.isLoading = false;
      }
    });
  }

  private populateForm(terminal: TerminalDto): void {
    this.terminalForm.patchValue({
      code: terminal.code,
      designation: terminal.designation,
      description: terminal.description,
      portId: terminal.portId,
      cargoTypeCode: terminal.cargoTypeCode,
      longueur: terminal.longueur,
      largeur: terminal.largeur,
      profondeur: terminal.profondeur,
      capaciteMaximale: terminal.capaciteMaximale,
      equipements: terminal.equipements,
      statut: terminal.statut
    });

    if (this.isEditMode) {
      this.terminalForm.get('code')?.disable();
    }
  }

  private loadPorts(): void {
    this.loadingPorts = true;
    this.portsError = null;

    const portsSubscription = this.portService.getAllPorts().subscribe({
      next: (ports) => {
        this.ports = ports.map(port => ({
          id: port.id,
          code: port.code,
          designation: port.designation
        }));
        console.log('✅ Ports chargés:', this.ports.length);
        this.loadingPorts = false;
      },
      error: (error) => {
        console.error('❌ Erreur lors du chargement des ports:', error);
        this.portsError = 'Impossible de charger la liste des ports';
        this.loadingPorts = false;
        
        this.ports = [
          { id: 1, code: 'MACAS', designation: 'Port de Casablanca' },
          { id: 2, code: 'MATNR', designation: 'Port de Tanger Med' }
        ];
      }
    });

    this.subscriptions.add(portsSubscription);
  }

  // 🔥 MÉTHODE POUR CHARGER LES TYPES DE CARGO
  private loadCargoTypes(): void {
    this.loadingCargoTypes = true;
    this.cargoTypesError = null;

    const cargoTypesSubscription = this.terminalService.getAvailableCargoTypes().subscribe({
      next: (cargoTypes) => {
        this.cargoTypes = cargoTypes;
        console.log('✅ Types de cargo chargés:', this.cargoTypes.length);
        this.loadingCargoTypes = false;
      },
      error: (error) => {
        console.error('❌ Erreur lors du chargement des types de cargo:', error);
        this.cargoTypesError = 'Impossible de charger les types de marchandises';
        this.loadingCargoTypes = false;
        
        // Fallback: types par défaut en cas d'erreur
        this.cargoTypes = [
          { code: 'CONTENEUR', designation: 'Conteneurs', icon: '📦' },
          { code: 'VRAC_SOLIDE', designation: 'Vrac Solide', icon: '🏗️' },
          { code: 'VRAC_LIQUIDE', designation: 'Vrac Liquide', icon: '🛢️' },
          { code: 'COLIS', designation: 'Colis', icon: '📋' },
          { code: 'AUTOMOBILE', designation: 'Automobile', icon: '🚗' },
          { code: 'PASSAGERS', designation: 'Passagers', icon: '👥' }
        ];
      }
    });

    this.subscriptions.add(cargoTypesSubscription);
  }

  refreshPorts(): void {
    this.loadPorts();
  }

  refreshCargoTypes(): void {
    this.loadCargoTypes();
  }

  // === VALIDATION ===

  get f() {
    return this.terminalForm.controls;
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.terminalForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  getFieldError(fieldName: string): string {
    const field = this.terminalForm.get(fieldName);
    if (!field || !field.errors) return '';

    const errors = field.errors;

    if (errors['required']) return `${this.getFieldLabel(fieldName)} est requis`;
    if (errors['minlength']) return `${this.getFieldLabel(fieldName)} doit contenir au moins ${errors['minlength'].requiredLength} caractères`;
    if (errors['maxlength']) return `${this.getFieldLabel(fieldName)} ne peut pas dépasser ${errors['maxlength'].requiredLength} caractères`;
    if (errors['pattern']) return `${this.getFieldLabel(fieldName)} contient des caractères non autorisés`;
    if (errors['min']) return `${this.getFieldLabel(fieldName)} doit être supérieur à ${errors['min'].min}`;
    if (errors['max']) return `${this.getFieldLabel(fieldName)} ne peut pas dépasser ${errors['max'].max}`;

    return 'Valeur invalide';
  }

  private getFieldLabel(fieldName: string): string {
    const labels: { [key: string]: string } = {
      code: 'Le code',
      designation: 'La désignation',
      description: 'La description',
      portId: 'Le port',
      cargoTypeCode: 'Le type de cargo',
      longueur: 'La longueur',
      largeur: 'La largeur',
      profondeur: 'La profondeur',
      capaciteMaximale: 'La capacité maximale',
      equipements: 'Les équipements',
      statut: 'Le statut'
    };
    return labels[fieldName] || fieldName;
  }

  // === ACTIONS FORMULAIRE ===

  onSubmit(): void {
    console.log('🔍 onSubmit() appelé');
    console.log('🔍 Form valid:', this.terminalForm.valid);
    console.log('🔍 Can save:', this.canSave());
    console.log('🔍 Is saving:', this.isSaving);

    if (this.terminalForm.invalid) {
      console.log('❌ Formulaire invalide');
      this.markAllFieldsAsTouched();
      return;
    }

    // 🔥 RESTAUREZ cette vérification maintenant que canSave() est corrigé
    if (!this.canSave()) {
      console.log('❌ Pas de permission pour sauvegarder');
      this.error = 'Vous n\'avez pas les permissions nécessaires';
      return;
    }

    if (this.isEditMode) {
      this.updateTerminal();
    } else {
      this.createTerminal();
    }
  }

  debugAuth(): void {
    console.log('🔍 === DEBUG AUTHENTIFICATION ===');
    console.log('🔍 isLoggedIn():', this.authService.isLoggedIn());
    console.log('🔍 getCurrentUser():', this.authService.getCurrentUser());
    console.log('🔍 getCurrentUserRoles():', this.authService.getCurrentUserRoles());
    console.log('🔍 getAccessToken():', !!this.authService.getAccessToken());
    console.log('🔍 hasRole("OPERATOR"):', this.authService.hasRole('OPERATOR'));
    console.log('🔍 canSave():', this.canSave());
  }

  private createTerminal(): void {
    this.isSaving = true;
    this.error = null;

    const request: CreateTerminalRequest = this.terminalForm.value;

    this.terminalService.createTerminal(request).subscribe({
      next: (terminal) => {
        console.log('✅ Terminal créé:', terminal);
        this.router.navigate(['/terminals', terminal.id]);
      },
      error: (error) => {
        console.error('❌ Erreur lors de la création:', error);
        this.error = this.getErrorMessage(error);
        this.isSaving = false;
      }
    });
  }

  private updateTerminal(): void {
    if (!this.terminalId) return;

    this.isSaving = true;
    this.error = null;

    const request: UpdateTerminalRequest = {
      designation: this.terminalForm.get('designation')?.value,
      description: this.terminalForm.get('description')?.value,
      cargoTypeCode: this.terminalForm.get('cargoTypeCode')?.value,
      longueur: this.terminalForm.get('longueur')?.value,
      largeur: this.terminalForm.get('largeur')?.value,
      profondeur: this.terminalForm.get('profondeur')?.value,
      capaciteMaximale: this.terminalForm.get('capaciteMaximale')?.value,
      equipements: this.terminalForm.get('equipements')?.value,
      statut: this.terminalForm.get('statut')?.value
    };

    this.terminalService.updateTerminal(this.terminalId, request).subscribe({
      next: (terminal) => {
        console.log('✅ Terminal mis à jour:', terminal);
        this.router.navigate(['/terminals', terminal.id]);
      },
      error: (error) => {
        console.error('❌ Erreur lors de la mise à jour:', error);
        this.error = this.getErrorMessage(error);
        this.isSaving = false;
      }
    });
  }

  private markAllFieldsAsTouched(): void {
    Object.keys(this.terminalForm.controls).forEach(key => {
      this.terminalForm.get(key)?.markAsTouched();
    });
  }

  // Dans terminal-form.component.ts, remplacez la méthode getErrorMessage par celle-ci :

  private getErrorMessage(error: any): string {
    // Log pour le débogage
    console.error('🔍 Erreur détaillée:', {
      status: error.status,
      message: error.message,
      error: error.error,
      isEditMode: this.isEditMode
    });

    const operation = this.isEditMode ? 'modification' : 'création';
    
    // Gestion spécifique selon l'opération
    if (!this.isEditMode) {
      // Erreurs de création
      switch (error.status) {
        case 409:
          return 'Un terminal avec ce code existe déjà';
        case 400:
          return 'Données invalides. Vérifiez les champs saisis.';
        case 403:
          return 'Vous n\'avez pas les permissions nécessaires pour créer un terminal';
        case 404:
          return 'Service de création non disponible. Veuillez réessayer plus tard.';
        case 500:
          return 'Erreur serveur lors de la création. Contactez l\'administrateur.';
        default:
          return 'Une erreur est survenue lors de la création du terminal';
      }
    } else {
      // Erreurs de modification
      switch (error.status) {
        case 409:
          return 'Conflit de données lors de la mise à jour';
        case 400:
          return 'Données invalides. Vérifiez les champs saisis.';
        case 404:
          return 'Terminal non trouvé ou supprimé';
        case 403:
          return 'Vous n\'avez pas les permissions nécessaires pour modifier ce terminal';
        case 500:
          return 'Erreur serveur lors de la mise à jour. Contactez l\'administrateur.';
        default:
          return 'Une erreur est survenue lors de la mise à jour';
      }
    }
  }

  onCancel(): void {
    if (this.terminalForm.dirty) {
      if (confirm('Les modifications non sauvegardées seront perdues. Continuer ?')) {
        this.navigateBack();
      }
    } else {
      this.navigateBack();
    }
  }

  private navigateBack(): void {
    if (this.isEditMode && this.terminalId) {
      this.router.navigate(['/terminals', this.terminalId]);
    } else {
      this.router.navigate(['/terminals']);
    }
  }

  onReset(): void {
    if (confirm('Êtes-vous sûr de vouloir réinitialiser le formulaire ?')) {
      if (this.isEditMode && this.terminalId) {
        this.loadTerminal();
      } else {
        this.terminalForm.reset();
        this.terminalForm.patchValue({
          statut: TerminalStatus.ACTIF
        });
      }
    }
  }

  // === VALIDATION TEMPS RÉEL ===

  onCodeChange(): void {
    const codeControl = this.terminalForm.get('code');
    if (codeControl && codeControl.valid && !this.isEditMode) {
      const code = codeControl.value;
      this.checkCodeAvailability(code);
    }
  }

  private checkCodeAvailability(code: string): void {
    this.terminalService.checkCodeExists(code, this.terminalId || undefined).subscribe({
      next: (exists) => {
        if (exists) {
          this.terminalForm.get('code')?.setErrors({ 'codeExists': true });
        }
      },
      error: (error) => {
        console.warn('Erreur lors de la vérification du code:', error);
      }
    });
  }

  // === MÉTHODES UTILITAIRES ===

  // 🔥 NOUVELLES MÉTHODES pour les types de cargo
  getCargoTypeDisplayName(code: string): string {
    const cargoType = this.cargoTypes.find(ct => ct.code === code);
    return cargoType?.designation || code;
  }

  getCargoTypeIcon(code: string): string {
    const cargoType = this.cargoTypes.find(ct => ct.code === code);
    return cargoType?.icon || '📦';
  }

  getStatusDisplayName(status: TerminalStatus): string {
    return this.terminalService.getStatusDisplayName(status);
  }

  getStatusColor(status: TerminalStatus): string {
    return this.terminalService.getStatusColor(status);
  }

  calculateVolume(): number {
    const longueur = this.terminalForm.get('longueur')?.value || 0;
    const largeur = this.terminalForm.get('largeur')?.value || 0;
    const profondeur = this.terminalForm.get('profondeur')?.value || 0;
    return longueur * largeur * profondeur;
  }

  formatVolume(volume: number): string {
    if (volume >= 1000000) {
      return `${(volume / 1000000).toFixed(2)}M m³`;
    } else if (volume >= 1000) {
      return `${(volume / 1000).toFixed(1)}K m³`;
    }
    return `${volume.toFixed(0)} m³`;
  }

  formatNumber(value: number): string {
    return new Intl.NumberFormat('fr-FR').format(value);
  }

  // === PRÉVISUALISATION ===

  get previewData() {
    const formValue = this.terminalForm.value;
    return {
      ...formValue,
      volume: this.calculateVolume(),
      portName: this.ports.find(p => p.id === formValue.portId)?.designation || 'Port non sélectionné'
    };
  }

  // === GESTION DES ERREURS DE CHAMPS SPÉCIFIQUES ===

  getCodeError(): string {
    const codeControl = this.terminalForm.get('code');
    if (!codeControl || !codeControl.errors) return '';

    if (codeControl.errors['codeExists']) {
      return 'Ce code est déjà utilisé par un autre terminal';
    }

    return this.getFieldError('code');
  }

  // === TITRE DYNAMIQUE ===

  get pageTitle(): string {
    return this.isEditMode ? 'Modifier le Terminal' : 'Nouveau Terminal';
  }

  get pageSubtitle(): string {
    if (this.isEditMode && this.terminalForm.get('designation')?.value) {
      return `Modification de "${this.terminalForm.get('designation')?.value}"`;
    }
    return 'Créer un nouveau terminal portuaire';
  }

  get submitButtonText(): string {
    if (this.isSaving) {
      return this.isEditMode ? 'Mise à jour...' : 'Création...';
    }
    return this.isEditMode ? 'Mettre à jour' : 'Créer le terminal';
  }

  // 🔥 NAVIGATION VERS LE DÉTAIL DU PORT SÉLECTIONNÉ
  viewSelectedPort(): void {
    const portId = this.terminalForm.get('portId')?.value;
    if (portId) {
      window.open(`/ports/${portId}`, '_blank');
    }
  }

  // 🔥 MÉTHODE POUR AFFICHER LE PORT SÉLECTIONNÉ
  getSelectedPortInfo(): PortOption | null {
    const portId = this.terminalForm.get('portId')?.value;
    return this.ports.find(p => p.id === portId) || null;
  }
}