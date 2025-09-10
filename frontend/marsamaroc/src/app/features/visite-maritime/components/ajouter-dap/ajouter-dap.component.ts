// src/app/features/visite-maritime/components/ajouter-dap/ajouter-dap.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, AbstractControl } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, Observable, of } from 'rxjs';
import { takeUntil, debounceTime, distinctUntilChanged, switchMap } from 'rxjs/operators';
import { environment } from '../../../../../environments/environment';

import { 
  VisiteMaritimeService, 
  CreateDAPRequest, 
  VisiteMaritimeDto,
  TypeVisite, 
  NavireDto, 
  TerminalDto, 
  AgentMaritimeDto, 
  PortDto,
  DAPDto
} from '../../services/visite-maritime.service';

@Component({
  selector: 'app-ajouter-dap',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './ajouter-dap.component.html',
  styleUrls: ['./ajouter-dap.component.scss']
})
export class AjouterDAPComponent implements OnInit, OnDestroy {
  dapForm!: FormGroup;
  visite: VisiteMaritimeDto | null = null;
  isLoading = false;
  isSubmitting = false;
  errorMessage = '';
  successMessage = '';

  // ✅ AJOUT: Propriétés pour la gestion de la modification
  isEditMode = false;
  dapId?: number;
  originalDAP?: DAPDto;

  // Options pour les dropdowns et autocompletes
  terminals: TerminalDto[] = [];
  ports: PortDto[] = [];
  
  // Autocomplete options
  navireOptions: NavireDto[] = [];
  agentOptions: AgentMaritimeDto[] = [];
  filteredNavires$!: Observable<NavireDto[]>;
  filteredAgents$!: Observable<AgentMaritimeDto[]>;

  // Enum pour le template
  TypeVisite = TypeVisite;
  environment = environment; // ✅ AJOUT: Pour le template

  private destroy$ = new Subject<void>();
  private visiteId!: number;

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private visiteMaritimeService: VisiteMaritimeService
  ) {
    this.initForm();
  }

  ngOnInit(): void {
    // Récupérer l'ID de la visite depuis les paramètres de route
    this.route.params
      .pipe(takeUntil(this.destroy$))
      .subscribe(params => {
        this.visiteId = +params['visiteId'];
      });

    // ✅ AJOUT: Vérifier si on est en mode modification via queryParams
    this.route.queryParams
      .pipe(takeUntil(this.destroy$))
      .subscribe(queryParams => {
        this.isEditMode = queryParams['mode'] === 'modification';
        this.dapId = queryParams['dapId'] ? +queryParams['dapId'] : undefined;
        
        console.log('🔧 Mode DAP:', this.isEditMode ? 'Modification' : 'Ajout');
        console.log('🔧 DAP ID:', this.dapId);
        
        // Charger les données selon le mode
        this.loadVisiteAndInitialize();
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initForm(): void {
    this.dapForm = this.fb.group({
      // ✅ Champ numeroDap obligatoire
      numeroDap: ['', Validators.required],
      // Champs obligatoires
      navireId: ['', Validators.required],
      navireSearch: ['', Validators.required], // Pour l'autocomplete
      terminalId: ['', Validators.required],
      agentMaritimeId: ['', Validators.required],
      agentSearch: ['', Validators.required], // Pour l'autocomplete
      dateEta: ['', Validators.required],
      dateEtd: ['', Validators.required], // DAP a toujours une ETD
      typeVisite: [TypeVisite.IMPORT, Validators.required],
      portChargementId: ['', Validators.required],
      portDechargementId: ['', Validators.required]
    });

    // Par défaut, générer un numéro DAP
    this.dapForm.patchValue({
      numeroDap: this.generateNumeroDap()
    });

    // Validation personnalisée: ETD doit être après ETA
    this.dapForm.addValidators(this.dateOrderValidator.bind(this));
  }

  private generateNumeroDap(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    
    // Format: DAP-YYYYMMDD-HHMMSS
    const numeroDap = `DAP-${year}${month}${day}-${hours}${minutes}${seconds}`;
    console.log('🔢 Numéro DAP généré:', numeroDap);
    return numeroDap;
  }

  generateNewNumeroDap(): void {
    if (!this.isEditMode) { // ✅ Seulement en mode ajout
      const newNumero = this.generateNumeroDap();
      this.dapForm.patchValue({
        numeroDap: newNumero
      });
      console.log('🔢 Nouveau numéro DAP généré:', newNumero);
    }
  }

  private dateOrderValidator(control: AbstractControl): { [key: string]: any } | null {
    if (!(control instanceof FormGroup)) {
      return null;
    }
    
    const eta = control.get('dateEta')?.value;
    const etd = control.get('dateEtd')?.value;
    
    if (eta && etd && new Date(eta) >= new Date(etd)) {
      return { dateOrder: true };
    }
    
    return null;
  }

  private loadVisiteAndInitialize(): void {
    this.isLoading = true;
    
    this.visiteMaritimeService.getVisiteMaritimeById(this.visiteId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (visite) => {
          this.visite = visite;
          console.log('✅ Visite chargée pour DAP:', visite);
          
          if (this.isEditMode) {
            // ✅ Mode modification : vérifier qu'il y a un DAP
            if (!visite.dap) {
              this.errorMessage = 'Aucun DAP trouvé pour cette visite.';
              this.isLoading = false;
              return;
            }
            
            this.originalDAP = visite.dap;
            console.log('🔧 DAP original:', this.originalDAP);
            
            // Pré-remplir avec les données du DAP existant
            this.prefillFormFromDAP(visite.dap);
          } else {
            // ✅ Mode ajout : vérifier qu'il y a un AD
            if (!visite.ad) {
              this.errorMessage = 'Cette visite n\'a pas d\'AD. Impossible d\'ajouter un DAP.';
              this.isLoading = false;
              return;
            }
            
            // Pré-remplir avec les données de l'AD
            this.prefillFormFromAD();
          }
          
          this.loadReferenceData();
        },
        error: (error) => {
          console.error('❌ Erreur chargement visite:', error);
          this.errorMessage = 'Erreur lors du chargement de la visite';
          this.isLoading = false;
        }
      });
  }

  // ✅ NOUVELLE MÉTHODE: Pré-remplir le formulaire avec les données du DAP existant
  private prefillFormFromDAP(dap: DAPDto): void {
    console.log('🔧 Pré-remplissage du formulaire avec DAP existant:', dap);
    
    this.dapForm.patchValue({
      numeroDap: dap.numeroDap,
      navireId: dap.navireId,
      navireSearch: dap.navire ? `${dap.navire.nom} (${dap.navire.numeroLloyd})` : '',
      terminalId: dap.terminalId,
      agentMaritimeId: dap.agentMaritimeId,
      agentSearch: dap.agentMaritime ? `${dap.agentMaritime.raisonSociale} (${dap.agentMaritime.code})` : '',
      dateEta: this.formatDateForInput(dap.dateEta),
      dateEtd: this.formatDateForInput(dap.dateEtd),
      typeVisite: dap.typeVisite,
      portChargementId: dap.portChargementId,
      portDechargementId: dap.portDechargementId
    });
    
    console.log('✅ Formulaire pré-rempli avec DAP existant');
  }

  private prefillFormFromAD(): void {
    if (!this.visite?.ad) {
      console.warn('⚠️ Aucun AD disponible pour pré-remplir le formulaire');
      return;
    }

    const ad = this.visite.ad;
    
    // Vérifier que les propriétés existent avant de les utiliser
    this.dapForm.patchValue({
      // ✅ GARDER le numeroDap généré, ne pas l'écraser
      navireId: ad.navireId || '',
      navireSearch: ad.navire ? `${ad.navire.nom} (${ad.navire.numeroLloyd})` : '',
      terminalId: ad.terminalId || '',
      agentMaritimeId: ad.agentMaritimeId || '',
      agentSearch: ad.agentMaritime ? `${ad.agentMaritime.raisonSociale} (${ad.agentMaritime.code})` : '',
      dateEta: ad.dateEta ? this.formatDateForInput(ad.dateEta) : '',
      dateEtd: ad.dateEta ? this.calculateDefaultETD(ad.dateEta) : '', // Calculer une ETD par défaut
      typeVisite: ad.typeVisite || TypeVisite.IMPORT,
      portChargementId: ad.portChargementId || '',
      portDechargementId: ad.portDechargementId || ''
    });

    console.log('✅ Formulaire pré-rempli avec les données AD');
  }

  private formatDateForInput(dateString: string | undefined): string {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return '';
      return date.toISOString().slice(0, 16); // Format YYYY-MM-DDTHH:MM
    } catch (error) {
      console.error('Erreur de formatage de date:', error);
      return '';
    }
  }

  private calculateDefaultETD(etaString: string | undefined): string {
    if (!etaString) return '';
    try {
      const eta = new Date(etaString);
      if (isNaN(eta.getTime())) return '';
      // Ajouter 24 heures par défaut
      const etd = new Date(eta.getTime() + 24 * 60 * 60 * 1000);
      return this.formatDateForInput(etd.toISOString());
    } catch (error) {
      console.error('Erreur de calcul ETD:', error);
      return '';
    }
  }

  private loadReferenceData(): void {
    // Charger les terminaux accessibles
    this.visiteMaritimeService.getAccessibleTerminals()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (terminals) => {
          this.terminals = terminals;
          console.log('✅ Terminaux chargés:', terminals.length);
        },
        error: (error) => {
          console.error('❌ Erreur chargement terminaux:', error);
        }
      });

    // Charger les ports disponibles selon le type de visite
    const typeVisite = this.dapForm.get('typeVisite')?.value;
    this.visiteMaritimeService.getAvailablePorts(typeVisite)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (ports) => {
          this.ports = ports;
          console.log('✅ Ports chargés:', ports.length);
        },
        error: (error) => {
          console.error('❌ Erreur chargement ports:', error);
        }
      });

    // Charger les navires pour l'autocomplete
    this.visiteMaritimeService.getVessels()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (navires) => {
          this.navireOptions = navires;
          console.log('✅ Navires chargés:', navires.length);
        },
        error: (error) => {
          console.error('❌ Erreur chargement navires:', error);
        }
      });

    // Charger les agents maritimes pour l'autocomplete
    this.visiteMaritimeService.getAgentsMaritimes()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (agents) => {
          this.agentOptions = agents;
          console.log('✅ Agents maritimes chargés:', agents.length);
        },
        error: (error) => {
          console.error('❌ Erreur chargement agents:', error);
        },
        complete: () => {
          this.setupAutocompletes();
          this.setupFormValidation();
          this.isLoading = false;
        }
      });
  }

  private setupAutocompletes(): void {
    // Autocomplete pour les navires
    this.filteredNavires$ = this.dapForm.get('navireSearch')!.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(value => {
        if (!value || value.length < 2) {
          return of([]);
        }
        return of(this.filterNavires(value));
      })
    );

    // Autocomplete pour les agents maritimes
    this.filteredAgents$ = this.dapForm.get('agentSearch')!.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(value => {
        if (!value || value.length < 2) {
          return of([]);
        }
        return of(this.filterAgents(value));
      })
    );
  }

  private setupFormValidation(): void {
    // Validation des ports selon le type de visite
    this.dapForm.get('typeVisite')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(typeVisite => {
        this.onTypeVisiteChange(typeVisite);
      });

    // Validation de l'ordre des dates
    this.dapForm.get('dateEta')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.validateDateOrder());

    this.dapForm.get('dateEtd')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.validateDateOrder());
  }

  private validateDateOrder(): void {
    const eta = this.dapForm.get('dateEta')?.value;
    const etd = this.dapForm.get('dateEtd')?.value;
    
    if (eta && etd) {
      const etaDate = new Date(eta);
      const etdDate = new Date(etd);
      
      if (etaDate >= etdDate) {
        this.dapForm.get('dateEtd')?.setErrors({ dateOrder: true });
      } else {
        const currentErrors = this.dapForm.get('dateEtd')?.errors;
        if (currentErrors?.['dateOrder']) {
          delete currentErrors['dateOrder'];
          const hasOtherErrors = Object.keys(currentErrors).length > 0;
          this.dapForm.get('dateEtd')?.setErrors(hasOtherErrors ? currentErrors : null);
        }
      }
    }
  }

  private filterNavires(searchTerm: string): NavireDto[] {
    const term = searchTerm.toLowerCase();
    return this.navireOptions.filter(navire => {
      const nom = navire.nom || '';
      const numeroLloyd = navire.numeroLloyd || '';
      return nom.toLowerCase().includes(term) || numeroLloyd.toLowerCase().includes(term);
    }).slice(0, 10);
  }

  private filterAgents(searchTerm: string): AgentMaritimeDto[] {
    const term = searchTerm.toLowerCase();
    return this.agentOptions.filter(agent => {
      const raisonSociale = agent.raisonSociale || '';
      const code = agent.code || '';
      return raisonSociale.toLowerCase().includes(term) || code.toLowerCase().includes(term);
    }).slice(0, 10);
  }

  // === HANDLERS D'ÉVÉNEMENTS ===

  onNavireSelected(navire: NavireDto): void {
    this.dapForm.patchValue({
      navireId: navire.id,
      navireSearch: `${navire.nom} (${navire.numeroLloyd})`
    });
    console.log('🚢 Navire sélectionné:', navire);
  }

  onAgentSelected(agent: AgentMaritimeDto): void {
    this.dapForm.patchValue({
      agentMaritimeId: agent.id,
      agentSearch: `${agent.raisonSociale} (${agent.code})`
    });
    console.log('👨‍💼 Agent sélectionné:', agent);
  }

  onTypeVisiteChange(typeVisite: TypeVisite): void {
    console.log('📋 Type de visite changé:', typeVisite);
    
    // Réinitialiser les ports sélectionnés
    this.dapForm.patchValue({
      portChargementId: '',
      portDechargementId: ''
    });

    // Recharger les ports selon le type de visite
    this.visiteMaritimeService.getAvailablePorts(typeVisite)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (ports) => {
          this.ports = ports;
          console.log(`✅ Ports pour ${typeVisite} chargés:`, ports.length);
        },
        error: (error) => {
          console.error('❌ Erreur chargement ports par type:', error);
        }
      });
  }

  onSubmit(): void {
    console.log('🚀 Tentative de soumission du formulaire DAP');
    console.log('🔍 Form valid:', this.dapForm.valid);
    console.log('🔍 Form values:', this.dapForm.value);
    console.log('🔍 numeroDap dans le formulaire:', this.dapForm.get('numeroDap')?.value);
    
    if (this.dapForm.valid) {
      this.createDAP();
    } else {
      this.markFormGroupTouched();
      this.errorMessage = 'Veuillez corriger les erreurs dans le formulaire';
      console.log('❌ Formulaire DAP invalide');
      
      // Afficher les erreurs de validation
      Object.keys(this.dapForm.controls).forEach(key => {
        const control = this.dapForm.get(key);
        if (control?.errors) {
          console.log(`❌ Erreur sur ${key}:`, control.errors);
        }
      });
    }
  }

  // ✅ MÉTHODE MODIFIÉE pour gérer les deux modes
  private createDAP(): void {
    this.isSubmitting = true;
    this.errorMessage = '';
    this.successMessage = '';

    const formValue = this.dapForm.value;
    console.log('📋 Valeurs brutes du formulaire DAP:', formValue);
    
    const request: CreateDAPRequest = {
      numeroDap: formValue.numeroDap,
      navireId: Number(formValue.navireId),
      terminalId: Number(formValue.terminalId),
      agentMaritimeId: Number(formValue.agentMaritimeId),
      dateEta: formValue.dateEta,
      dateEtd: formValue.dateEtd,
      typeVisite: formValue.typeVisite,
      portChargementId: Number(formValue.portChargementId),
      portDechargementId: Number(formValue.portDechargementId)
    };

    console.log('📤 Requête DAP:', request);
    console.log('🔧 Mode:', this.isEditMode ? 'Modification' : 'Ajout');

    if (this.isEditMode) {
      // ✅ Mode modification : utiliser updateDAP
      console.log('🔧 Appel updateDAP pour visite:', this.visiteId);
      
      this.visiteMaritimeService.updateDAP(this.visiteId, request)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (visiteUpdated) => {
            console.log('✅ DAP modifié avec succès:', visiteUpdated);
            this.successMessage = `DAP modifié avec succès. Statut: ${visiteUpdated.statut}`;
            
            // Rediriger vers le détail de la visite
            setTimeout(() => {
              this.router.navigate(['/visite-maritime/consulter', this.visiteId]);
            }, 2000);
          },
          error: (error) => {
            console.error('❌ Erreur modification DAP:', error);
            this.errorMessage = this.getDetailedErrorMessage(error);
            this.isSubmitting = false;
          }
        });
    } else {
      // ✅ Mode ajout : utiliser addDAP
      console.log('🔧 Appel addDAP pour visite:', this.visiteId);
      
      this.visiteMaritimeService.addDAP(this.visiteId, request)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (visiteUpdated) => {
            console.log('✅ DAP ajouté avec succès:', visiteUpdated);
            this.successMessage = `DAP ajouté avec succès. Statut: ${visiteUpdated.statut}`;
            
            // Rediriger vers le détail de la visite
            setTimeout(() => {
              this.router.navigate(['/visite-maritime/consulter', this.visiteId]);
            }, 2000);
          },
          error: (error) => {
            console.error('❌ Erreur ajout DAP:', error);
            this.errorMessage = this.getDetailedErrorMessage(error);
            this.isSubmitting = false;
          }
        });
    }
  }

  private markFormGroupTouched(): void {
    Object.keys(this.dapForm.controls).forEach(key => {
      const control = this.dapForm.get(key);
      control?.markAsTouched();
    });
  }

  private getDetailedErrorMessage(error: any): string {
    if (error?.error?.message) {
      return `Erreur serveur: ${error.error.message}`;
    }
    if (error?.error?.details) {
      return `Erreur serveur: ${error.error.details}`;
    }
    if (error?.error && typeof error.error === 'string') {
      return `Erreur serveur: ${error.error}`;
    }
    if (error?.message) {
      return `Erreur: ${error.message}`;
    }
    if (error?.status === 400) {
      return 'Données invalides envoyées au serveur. Vérifiez la console pour plus de détails.';
    }
    return `Une erreur inattendue s'est produite lors de ${this.isEditMode ? 'la modification' : 'l\'ajout'} du DAP`;
  }

  private isValidDateFormat(dateString: string): boolean {
    if (!dateString) return false;
    
    // Vérifier le format datetime-local (YYYY-MM-DDTHH:MM)
    const datetimeLocalRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
    if (datetimeLocalRegex.test(dateString)) {
      const date = new Date(dateString);
      return !isNaN(date.getTime());
    }
    
    // Vérifier le format ISO (YYYY-MM-DDTHH:MM:SS.sssZ)
    const isoRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;
    if (isoRegex.test(dateString)) {
      const date = new Date(dateString);
      return !isNaN(date.getTime());
    }
    
    return false;
  }

  // === GETTERS POUR LE TEMPLATE ===

  get isFormValid(): boolean {
    return this.dapForm.valid;
  }

  get navireSearchControl() {
    return this.dapForm.get('navireSearch');
  }

  get agentSearchControl() {
    return this.dapForm.get('agentSearch');
  }

  get hasDateOrderError(): boolean {
    return this.dapForm.errors?.['dateOrder'] || this.dapForm.get('dateEtd')?.errors?.['dateOrder'];
  }

  // ✅ AJOUT des getters pour le template
  get pageTitle(): string {
    return this.isEditMode ? 'Modifier le DAP' : 'Ajouter une Demande d\'Autorisation de Port (DAP)';
  }

  get submitButtonText(): string {
    if (this.isSubmitting) {
      return this.isEditMode ? 'Modification en cours...' : 'Ajout en cours...';
    }
    return this.isEditMode ? 'Modifier le DAP' : 'Ajouter le DAP';
  }

  get breadcrumbText(): string {
    return this.isEditMode ? 'Modifier DAP' : 'Ajouter DAP';
  }

  // Getters pour validation des champs
  isFieldInvalid(fieldName: string): boolean {
    const field = this.dapForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  getFieldError(fieldName: string): string {
    const field = this.dapForm.get(fieldName);
    if (field?.errors) {
      if (field.errors['required']) {
        return this.getRequiredErrorMessage(fieldName);
      }
      if (field.errors['dateOrder']) {
        return 'La date ETD doit être postérieure à la date ETA';
      }
    }
    return '';
  }

  private getRequiredErrorMessage(fieldName: string): string {
    const messages: { [key: string]: string } = {
      'numeroDap': 'Le numéro DAP est obligatoire',
      'navireSearch': 'Le navire est obligatoire',
      'terminalId': 'Le terminal est obligatoire',
      'agentSearch': 'L\'agent maritime est obligatoire',
      'dateEta': 'La date ETA est obligatoire',
      'dateEtd': 'La date ETD est obligatoire',
      'typeVisite': 'Le type de visite est obligatoire',
      'portChargementId': 'Le port de chargement est obligatoire',
      'portDechargementId': 'Le port de déchargement est obligatoire'
    };
    return messages[fieldName] || 'Ce champ est obligatoire';
  }

  // === MÉTHODES UTILITAIRES ===

  resetForm(): void {
    this.dapForm.reset();
    // Regénérer un nouveau numéro DAP
    this.dapForm.patchValue({
      numeroDap: this.generateNumeroDap()
    });
    if (this.visite?.ad && !this.isEditMode) {
      this.prefillFormFromAD();
    }
    this.errorMessage = '';
    this.successMessage = '';
  }

  goBack(): void {
    this.router.navigate(['/visite-maritime/consulter', this.visiteId]);
  }

  // Méthodes pour l'affichage
  getPortDisplayName(port: PortDto): string {
    return `${port.designation} (${port.code})`;
  }

  getTerminalDisplayName(terminal: TerminalDto): string {
    return `${terminal.designation} (${terminal.code})`;
  }

  getNavireDisplayName(navire: NavireDto): string {
    return `${navire.nom} (${navire.numeroLloyd})`;
  }

  getAgentDisplayName(agent: AgentMaritimeDto): string {
    return `${agent.raisonSociale} (${agent.code})`;
  }

  // Validation de date
  getMinDate(): string {
    const today = new Date();
    return today.toISOString().slice(0, 16);
  }

  getMinETDDate(): string {
    const eta = this.dapForm.get('dateEta')?.value;
    if (eta) {
      const etaDate = new Date(eta);
      etaDate.setHours(etaDate.getHours() + 1); // Minimum 1 heure après ETA
      return etaDate.toISOString().slice(0, 16);
    }
    return this.getMinDate();
  }

  getDuration(): string {
    const eta = this.dapForm.get('dateEta')?.value;
    const etd = this.dapForm.get('dateEtd')?.value;
    
    if (eta && etd) {
      const etaDate = new Date(eta);
      const etdDate = new Date(etd);
      const diffMs = etdDate.getTime() - etaDate.getTime();
      
      if (diffMs > 0) {
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
        
        if (diffHours > 0) {
          return `${diffHours}h${diffMinutes > 0 ? ` ${diffMinutes}min` : ''}`;
        } else {
          return `${diffMinutes}min`;
        }
      }
    }
    
    return '';
  }

  // Debug du formulaire DAP
  debugFormDAP(): void {
    console.log('🔧 DEBUG FORM DAP:');
    console.log('- Form valid:', this.dapForm.valid);
    console.log('- Form values:', this.dapForm.value);
    console.log('- Form errors:', this.getFormErrors());
    console.log('- numeroDap value:', this.dapForm.get('numeroDap')?.value);
    console.log('- navireId value:', this.dapForm.get('navireId')?.value);
    console.log('- agentMaritimeId value:', this.dapForm.get('agentMaritimeId')?.value);
    console.log('- All controls status:');
    
    Object.keys(this.dapForm.controls).forEach(key => {
      const control = this.dapForm.get(key);
      console.log(`  - ${key}: value="${control?.value}", valid=${control?.valid}, errors=`, control?.errors);
    });
    
    // Test de création de la requête
    if (this.dapForm.valid) {
      const formValue = this.dapForm.value;
      const testRequest: CreateDAPRequest = {
        numeroDap: formValue.numeroDap,
        navireId: Number(formValue.navireId),
        terminalId: Number(formValue.terminalId),
        agentMaritimeId: Number(formValue.agentMaritimeId),
        dateEta: formValue.dateEta,
        dateEtd: formValue.dateEtd,
        typeVisite: formValue.typeVisite,
        portChargementId: Number(formValue.portChargementId),
        portDechargementId: Number(formValue.portDechargementId)
      };
      console.log('🧪 Test request object:', testRequest);
      console.log('🧪 Test request JSON:', JSON.stringify(testRequest, null, 2));
    } else {
      console.log('❌ Formulaire invalide, impossible de créer la requête de test');
    }
  }

  private getFormErrors(): any {
    let formErrors: any = {};
    
    Object.keys(this.dapForm.controls).forEach(key => {
      const controlErrors = this.dapForm.get(key)?.errors;
      if (controlErrors) {
        formErrors[key] = controlErrors;
      }
    });
    
    return formErrors;
  }

  getTypeVisiteDisplayName(type?: TypeVisite): string {
    if (!type) return 'Non défini';
    return this.visiteMaritimeService.getTypeVisiteDisplayName(type);
  }

  getStatutDisplayName(statut?: any): string {
    if (!statut) return 'Non défini';
    return this.visiteMaritimeService.getStatutDisplayName(statut);
  }

  getStatutColor(statut?: any): string {
    if (!statut) return '#6B7280';
    return this.visiteMaritimeService.getStatutColor(statut);
  }

  formatDate(dateString?: string): string {
    if (!dateString) return 'Non défini';
    
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
}