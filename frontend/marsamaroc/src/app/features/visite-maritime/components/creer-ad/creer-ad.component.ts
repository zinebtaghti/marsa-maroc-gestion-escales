// src/app/features/visite-maritime/components/creer-ad/creer-ad.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, Observable, of } from 'rxjs';
import { takeUntil, debounceTime, distinctUntilChanged, switchMap, catchError } from 'rxjs/operators';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../../environments/environment';

import { 
  VisiteMaritimeService, 
  CreateADRequest, 
  TypeVisite, 
  NavireDto, 
  TerminalDto, 
  AgentMaritimeDto, 
  PortDto,
  ADDto,
  VisiteMaritimeDto
} from '../../services/visite-maritime.service';

// Import de votre VesselService existant
import { VesselService } from '../../../vessels/services/vessel.service';
import { VesselDto } from '../../../vessels/models/vessel-dto.model';

@Component({
  selector: 'app-creer-ad',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './creer-ad.component.html',
  styleUrls: ['./creer-ad.component.scss']
})
export class CreerADComponent implements OnInit, OnDestroy {
  adForm!: FormGroup;
  isLoading = false;
  isSubmitting = false;
  errorMessage = '';
  successMessage = '';

  // ✅ AJOUT: Propriétés pour la gestion de la modification
  isEditMode = false;
  visiteId?: number;
  adId?: number;
  originalAD?: ADDto;
  visiteExistante?: VisiteMaritimeDto;
  environment = environment; // Pour le template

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

  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private visiteMaritimeService: VisiteMaritimeService,
    private router: Router,
    private http: HttpClient,
    private vesselService: VesselService
  ) {
    this.initForm();
  }

  ngOnInit(): void {
    // ✅ AJOUT: Vérifier si on est en mode modification via queryParams
    this.route.queryParams
      .pipe(takeUntil(this.destroy$))
      .subscribe(queryParams => {
        this.isEditMode = queryParams['mode'] === 'modification';
        this.visiteId = queryParams['visiteId'] ? +queryParams['visiteId'] : undefined;
        this.adId = queryParams['adId'] ? +queryParams['adId'] : undefined;
        
        console.log('🔧 Mode AD:', this.isEditMode ? 'Modification' : 'Création');
        console.log('🔧 Visite ID:', this.visiteId);
        console.log('🔧 AD ID:', this.adId);
        
        if (this.isEditMode && this.visiteId) {
          this.loadVisiteForEdit();
        } else {
          this.loadInitialData();
        }
        
        this.setupAutocompletes();
        this.setupFormValidation();
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initForm(): void {
    this.adForm = this.fb.group({
      // ✅ AJOUT: Champ numeroAd 
      numeroAd: ['', Validators.required],
      // Correction: Simplifier la validation des champs autocomplete
      navireId: ['', Validators.required],
      navireSearch: [''], // Pas obligatoire pour la validation, juste pour l'affichage
      terminalId: ['', Validators.required],
      agentMaritimeId: ['', Validators.required],
      agentSearch: [''], // Pas obligatoire pour la validation, juste pour l'affichage
      dateEta: ['', Validators.required],
      typeVisite: [TypeVisite.IMPORT, Validators.required],
      portChargementId: ['', Validators.required],
      portDechargementId: ['', Validators.required]
    });

    // Par défaut, générer un numéro AD et sélectionner IMPORT
    this.adForm.patchValue({
      numeroAd: this.generateNumeroAD(),
      typeVisite: TypeVisite.IMPORT
    });

    // Ajouter des logs pour debug
    this.adForm.valueChanges.subscribe(value => {
      console.log('🔍 Form values changed:', value);
      console.log('🔍 Form valid:', this.adForm.valid);
    });
  }

  // ✅ NOUVELLE MÉTHODE: Charger la visite pour modification
  private loadVisiteForEdit(): void {
    if (!this.visiteId) return;

    this.isLoading = true;
    
    this.visiteMaritimeService.getVisiteMaritimeById(this.visiteId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (visite) => {
          this.visiteExistante = visite;
          console.log('✅ Visite chargée pour modification AD:', visite);
          
          if (!visite.ad) {
            this.errorMessage = 'Aucun AD trouvé pour cette visite.';
            this.isLoading = false;
            return;
          }
          
          this.originalAD = visite.ad;
          console.log('🔧 AD original:', this.originalAD);
          
          // Pré-remplir le formulaire avec les données de l'AD existant
          this.prefillFormWithAD(visite.ad);
          this.loadReferenceData();
        },
        error: (error) => {
          console.error('❌ Erreur chargement visite pour modification AD:', error);
          this.errorMessage = 'Erreur lors du chargement de la visite';
          this.isLoading = false;
        }
      });
  }

  // ✅ NOUVELLE MÉTHODE: Pré-remplir le formulaire avec les données de l'AD existant
  private prefillFormWithAD(ad: ADDto): void {
    console.log('🔧 Pré-remplissage du formulaire avec AD existant:', ad);
    
    // ✅ CORRECTION: Pré-remplir d'abord, puis charger les données de référence
    this.adForm.patchValue({
      numeroAd: ad.numeroAd,
      navireId: ad.navireId,
      navireSearch: ad.navire ? `${ad.navire.nom} (${ad.navire.numeroLloyd})` : '',
      terminalId: ad.terminalId,
      agentMaritimeId: ad.agentMaritimeId,
      agentSearch: ad.agentMaritime ? `${ad.agentMaritime.raisonSociale} (${ad.agentMaritime.code})` : '',
      dateEta: this.formatDateForInput(ad.dateEta),
      typeVisite: ad.typeVisite,
      // ✅ NE PAS pré-remplir les ports ici, attendre que les ports soient chargés
    });
    
    console.log('✅ Formulaire pré-rempli avec AD existant (sans les ports)');
  }

  // ✅ NOUVELLE MÉTHODE: Pré-remplir les ports après chargement
  private prefillPortsFromAD(): void {
    if (!this.originalAD) return;
    
    console.log('🔧 Pré-remplissage des ports depuis AD:', this.originalAD);
    
    // Attendre un tick pour que les ports soient bien chargés
    setTimeout(() => {
      this.adForm.patchValue({
        portChargementId: this.originalAD!.portChargementId,
        portDechargementId: this.originalAD!.portDechargementId
      });
      console.log('✅ Ports pré-remplis:', {
        portChargementId: this.originalAD!.portChargementId,
        portDechargementId: this.originalAD!.portDechargementId
      });
    }, 100);
  }

  private loadInitialData(): void {
    this.isLoading = true;
    this.loadReferenceData();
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
          this.errorMessage = 'Erreur lors du chargement des terminaux';
        }
      });

    // ✅ CORRECTION: Charger les ports selon le type de visite de l'AD existant
    const typeVisite = this.isEditMode && this.originalAD ? this.originalAD.typeVisite : TypeVisite.IMPORT;
    
    this.visiteMaritimeService.getAvailablePorts(typeVisite)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (ports) => {
          this.ports = ports;
          console.log('✅ Ports chargés pour', typeVisite, ':', ports.length);
          
          // ✅ CORRECTION: Pré-remplir les ports après leur chargement
          if (this.isEditMode && this.originalAD) {
            this.prefillPortsFromAD();
          }
        },
        error: (error) => {
          console.error('❌ Erreur chargement ports:', error);
          this.errorMessage = 'Erreur lors du chargement des ports';
        }
      });

    // Charger les navires
    this.loadNavires();

    // Charger les agents maritimes
    this.visiteMaritimeService.getAgentsMaritimes()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (agents) => {
          // Filtrer les agents avec des données valides
          this.agentOptions = agents.filter(agent => 
            agent && agent.id && (agent.raisonSociale || agent.code)
          );
          console.log('✅ Agents maritimes chargés:', this.agentOptions.length, 'sur', agents.length, 'agents');
        },
        error: (error) => {
          console.error('❌ Erreur chargement agents:', error);
        },
        complete: () => {
          this.isLoading = false;
        }
      });
  }

  // Chargement des navires avec votre VesselDto
  private loadNavires(): void {
    console.log('🚢 Chargement des navires via VesselService...');
    
    this.vesselService.getAllVessels()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (vessels: VesselDto[]) => {
          console.log('✅ Vessels reçus:', vessels.length, vessels);
          
          // MAPPING: Convertir VesselDto vers NavireDto selon votre structure
          const navires: NavireDto[] = vessels.map(vessel => ({
            id: vessel.id,
            nom: vessel.name || '',
            numeroLloyd: vessel.lloydNumber || '',
            longueur: vessel.length,
            largeur: vessel.width,
            tirantEau: vessel.maxDraft,
            portAttache: '' // Non disponible dans VesselDto
          }));
          
          this.processNavires(navires);
        },
        error: (error) => {
          console.error('❌ Erreur chargement navires depuis VesselService:', error);
          this.loadNaviresFallback();
        }
      });
  }

  private loadNaviresFallback(): void {
    console.warn('⚠️ Utilisation de données de test pour les navires');
    
    const testNavires: NavireDto[] = [
      {
        id: 1,
        nom: 'NAVIRE ATLAS',
        numeroLloyd: '1234567',
        longueur: 200,
        largeur: 30,
        tirantEau: 12,
        portAttache: 'Casablanca'
      },
      {
        id: 2,
        nom: 'OCEAN STAR',
        numeroLloyd: '7654321',
        longueur: 180,
        largeur: 28,
        tirantEau: 10,
        portAttache: 'Tanger'
      }
    ];
    
    this.processNavires(testNavires);
  }

  private processNavires(navires: NavireDto[]): void {
    console.log('🔍 Traitement des navires reçus:', navires.length);
    
    // Filtrer les navires avec des données valides
    this.navireOptions = navires.filter(navire => 
      navire && navire.id && (navire.nom || navire.numeroLloyd)
    );
    
    console.log('✅ Navires valides chargés:', this.navireOptions.length);
  }

  private setupAutocompletes(): void {
    // Autocomplete pour les navires
    this.filteredNavires$ = this.adForm.get('navireSearch')!.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(value => {
        if (!value || value.length < 2) {
          return of([]);
        }
        const filtered = this.filterNavires(value);
        return of(filtered);
      })
    );

    // Autocomplete pour les agents maritimes
    this.filteredAgents$ = this.adForm.get('agentSearch')!.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(value => {
        if (!value || value.length < 2) {
          return of([]);
        }
        const filtered = this.filterAgents(value);
        return of(filtered);
      })
    );
  }

  private setupFormValidation(): void {
    // ✅ CORRECTION: Éviter de recharger les ports en mode modification
    this.adForm.get('typeVisite')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(typeVisite => {
        // ✅ NE PAS recharger les ports si on est en mode modification et que c'est le premier changement
        if (this.isEditMode && this.originalAD && typeVisite === this.originalAD.typeVisite) {
          console.log('🔧 Mode modification: éviter le rechargement des ports pour le type de visite initial');
          return;
        }
        
        this.onTypeVisiteChange(typeVisite);
      });
  }

  private filterNavires(searchTerm: string): NavireDto[] {
    const term = searchTerm.toLowerCase();
    const filtered = this.navireOptions.filter(navire => {
      const nom = navire.nom || '';
      const numeroLloyd = navire.numeroLloyd || '';
      
      return nom.toLowerCase().includes(term) || numeroLloyd.toLowerCase().includes(term);
    }).slice(0, 10);
    
    return filtered;
  }

  private filterAgents(searchTerm: string): AgentMaritimeDto[] {
    const term = searchTerm.toLowerCase();
    return this.agentOptions.filter(agent => {
      const raisonSociale = agent.raisonSociale || '';
      const code = agent.code || '';
      
      return raisonSociale.toLowerCase().includes(term) ||
             code.toLowerCase().includes(term);
    }).slice(0, 10);
  }

  // === HANDLERS D'ÉVÉNEMENTS ===

  onNavireSelected(navire: NavireDto): void {
    const nom = navire.nom || 'Nom inconnu';
    const numeroLloyd = navire.numeroLloyd || 'Lloyd inconnu';
    
    this.adForm.patchValue({
      navireId: navire.id,
      navireSearch: `${nom} (${numeroLloyd})`
    });
    console.log('🚢 Navire sélectionné:', navire);
  }

  onAgentSelected(agent: AgentMaritimeDto): void {
    const raisonSociale = agent.raisonSociale || 'Raison sociale inconnue';
    const code = agent.code || 'Code inconnu';
    
    this.adForm.patchValue({
      agentMaritimeId: agent.id,
      agentSearch: `${raisonSociale} (${code})`
    });
    console.log('👨‍💼 Agent sélectionné:', agent);
  }

  onTypeVisiteChange(typeVisite: TypeVisite): void {
    console.log('📋 Type de visite changé:', typeVisite);
    
    // ✅ CORRECTION: Sauvegarder les valeurs actuelles des ports avant de les réinitialiser
    const currentPortChargement = this.adForm.get('portChargementId')?.value;
    const currentPortDechargement = this.adForm.get('portDechargementId')?.value;
    
    console.log('🔧 Ports actuels avant rechargement:', {
      chargement: currentPortChargement,
      dechargement: currentPortDechargement
    });
    
    // Réinitialiser les ports sélectionnés
    this.adForm.patchValue({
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
          
          // ✅ CORRECTION: Restaurer les ports si ils sont toujours valides dans la nouvelle liste
          setTimeout(() => {
            const validPortChargement = ports.find(p => p.id === currentPortChargement);
            const validPortDechargement = ports.find(p => p.id === currentPortDechargement);
            
            if (validPortChargement && validPortDechargement) {
              console.log('🔧 Restauration des ports valides:', {
                chargement: validPortChargement.designation,
                dechargement: validPortDechargement.designation
              });
              
              this.adForm.patchValue({
                portChargementId: currentPortChargement,
                portDechargementId: currentPortDechargement
              });
            } else {
              console.log('⚠️ Ports non compatibles avec le nouveau type de visite');
            }
          }, 50);
        },
        error: (error) => {
          console.error('❌ Erreur chargement ports par type:', error);
        }
      });
  }

  onSubmit(): void {
    console.log('🚀 Tentative de soumission du formulaire AD');
    console.log('🔍 Form valid:', this.adForm.valid);
    console.log('🔍 Form values:', this.adForm.value);

    if (this.adForm.valid) {
      this.createOrUpdateAD();
    } else {
      this.markFormGroupTouched();
      this.errorMessage = 'Veuillez corriger les erreurs dans le formulaire';
      console.log('❌ Formulaire invalide');
    }
  }

  // ✅ MÉTHODE MODIFIÉE pour gérer création ET modification
  private createOrUpdateAD(): void {
    this.isSubmitting = true;
    this.errorMessage = '';
    this.successMessage = '';

    const formValue = this.adForm.value;
    console.log('📋 Valeurs brutes du formulaire AD:', formValue);
    
    const request: CreateADRequest = {
      numeroAd: formValue.numeroAd,
      navireId: Number(formValue.navireId),
      terminalId: Number(formValue.terminalId),
      agentMaritimeId: Number(formValue.agentMaritimeId),
      dateEta: formValue.dateEta,
      typeVisite: formValue.typeVisite,
      portChargementId: Number(formValue.portChargementId),
      portDechargementId: Number(formValue.portDechargementId)
    };

    console.log('📤 Requête CreateAD finale:', request);
    console.log('🔧 Mode:', this.isEditMode ? 'Modification' : 'Création');

    if (this.isEditMode && this.visiteId) {
      // ✅ Mode modification : utiliser updateAD
      console.log('🔧 Appel updateAD pour visite:', this.visiteId);
      
      this.visiteMaritimeService.updateAD(this.visiteId, request)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (visiteUpdated) => {
            console.log('✅ AD modifié avec succès:', visiteUpdated);
            this.successMessage = `AD modifié avec succès`;
            
            // Rediriger vers le détail de la visite
            setTimeout(() => {
              this.router.navigate(['/visite-maritime/consulter', this.visiteId]);
            }, 2000);
          },
          error: (error) => {
            console.error('❌ Erreur modification AD:', error);
            this.errorMessage = this.getDetailedErrorMessage(error);
            this.isSubmitting = false;
          }
        });
    } else {
      // ✅ Mode création : utiliser createAD
      console.log('🔧 Appel createAD');
      
      this.visiteMaritimeService.createAD(request)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (visiteCreated) => {
            console.log('✅ AD créé avec succès:', visiteCreated);
            this.successMessage = `AD créé avec succès. Numéro de visite: ${visiteCreated.numeroVisite}`;
            
            // Rediriger vers le détail de la visite créée
            setTimeout(() => {
              this.router.navigate(['/visite-maritime/consulter', visiteCreated.id]);
            }, 2000);
          },
          error: (error) => {
            console.error('❌ Erreur création AD:', error);
            this.errorMessage = this.getDetailedErrorMessage(error);
            this.isSubmitting = false;
          }
        });
    }
  }

  private markFormGroupTouched(): void {
    Object.keys(this.adForm.controls).forEach(key => {
      const control = this.adForm.get(key);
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
    return `Une erreur inattendue s'est produite lors de ${this.isEditMode ? 'la modification' : 'la création'} de l'AD`;
  }

  // Méthode pour générer un numéro AD automatiquement
  private generateNumeroAD(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    
    const numeroAD = `AD-${year}${month}${day}-${hours}${minutes}${seconds}`;
    console.log('🔢 Numéro AD généré:', numeroAD);
    return numeroAD;
  }

  // ✅ MÉTHODE CORRIGÉE: Générer un nouveau numéro AD seulement en mode création
  generateNewNumeroAD(): void {
    if (!this.isEditMode) { // Seulement en mode création
      const newNumero = this.generateNumeroAD();
      this.adForm.patchValue({
        numeroAd: newNumero
      });
      console.log('🔢 Nouveau numéro AD généré:', newNumero);
    }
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

  // ✅ AJOUT: Méthode publique pour l'affichage des dates dans le template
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

  private isValidDateFormat(dateString: string): boolean {
    if (!dateString) return false;
    
    const datetimeLocalRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
    if (datetimeLocalRegex.test(dateString)) {
      const date = new Date(dateString);
      return !isNaN(date.getTime());
    }
    
    const isoRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;
    if (isoRegex.test(dateString)) {
      const date = new Date(dateString);
      return !isNaN(date.getTime());
    }
    
    return false;
  }

  // Fonction pour permettre la sélection manuelle
  createNavireFromSearch(): void {
    const searchValue = this.adForm.get('navireSearch')?.value;
    if (searchValue && searchValue.trim()) {
      const foundNavire = this.navireOptions.find(navire => {
        const nom = navire.nom || '';
        const numeroLloyd = navire.numeroLloyd || '';
        return nom.toLowerCase().includes(searchValue.toLowerCase()) || 
               numeroLloyd.toLowerCase().includes(searchValue.toLowerCase());
      });
      
      if (foundNavire) {
        console.log('🚢 Navire trouvé manuellement:', foundNavire);
        this.onNavireSelected(foundNavire);
      }
    }
  }

  createAgentFromSearch(): void {
    const searchValue = this.adForm.get('agentSearch')?.value;
    if (searchValue && searchValue.trim()) {
      const foundAgent = this.agentOptions.find(agent => {
        const raisonSociale = agent.raisonSociale || '';
        const code = agent.code || '';
        return raisonSociale.toLowerCase().includes(searchValue.toLowerCase()) || 
               code.toLowerCase().includes(searchValue.toLowerCase());
      });
      
      if (foundAgent) {
        console.log('👨‍💼 Agent trouvé manuellement:', foundAgent);
        this.onAgentSelected(foundAgent);
      }
    }
  }

  // === GETTERS POUR LE TEMPLATE ===

  get isFormValid(): boolean {
    return this.adForm.valid;
  }

  get navireSearchControl() {
    return this.adForm.get('navireSearch');
  }

  get agentSearchControl() {
    return this.adForm.get('agentSearch');
  }

  // ✅ AJOUT des getters pour le template
  get pageTitle(): string {
    return this.isEditMode ? 'Modifier l\'Autorisation de Départ (AD)' : 'Créer une Autorisation de Départ (AD)';
  }

  get submitButtonText(): string {
    if (this.isSubmitting) {
      return this.isEditMode ? 'Modification en cours...' : 'Création en cours...';
    }
    return this.isEditMode ? 'Modifier l\'AD' : 'Créer l\'AD';
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.adForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  getFieldError(fieldName: string): string {
    const field = this.adForm.get(fieldName);
    if (field?.errors) {
      if (field.errors['required']) {
        return this.getRequiredErrorMessage(fieldName);
      }
    }
    return '';
  }

  private getRequiredErrorMessage(fieldName: string): string {
    const messages: { [key: string]: string } = {
      'numeroAd': 'Le numéro AD est obligatoire',
      'navireId': 'Le navire est obligatoire',
      'terminalId': 'Le terminal est obligatoire',
      'agentMaritimeId': 'L\'agent maritime est obligatoire',
      'dateEta': 'La date ETA est obligatoire',
      'typeVisite': 'Le type de visite est obligatoire',
      'portChargementId': 'Le port de chargement est obligatoire',
      'portDechargementId': 'Le port de déchargement est obligatoire'
    };
    return messages[fieldName] || 'Ce champ est obligatoire';
  }

  // === MÉTHODES UTILITAIRES ===

  resetForm(): void {
    this.adForm.reset();
    this.adForm.patchValue({
      numeroAd: this.generateNumeroAD(),
      typeVisite: TypeVisite.IMPORT
    });
    this.errorMessage = '';
    this.successMessage = '';
  }

  // ✅ MÉTHODE MODIFIÉE: Navigation selon le mode
  goBack(): void {
    if (this.isEditMode && this.visiteId) {
      // En mode modification, retourner au détail de la visite
      this.router.navigate(['/visite-maritime/consulter', this.visiteId]);
    } else {
      // En mode création, retourner à la liste
      this.router.navigate(['/visite-maritime/consulter']);
    }
  }

  // Méthodes pour l'affichage
  getPortDisplayName(port: PortDto): string {
    const designation = port.designation || 'Nom inconnu';
    const code = port.code || 'Code inconnu';
    return `${designation} (${code})`;
  }

  getTerminalDisplayName(terminal: TerminalDto): string {
    const designation = terminal.designation || 'Nom inconnu';
    const code = terminal.code || 'Code inconnu';
    return `${designation} (${code})`;
  }

  getNavireDisplayName(navire: NavireDto): string {
    const nom = navire.nom || 'Nom inconnu';
    const numeroLloyd = navire.numeroLloyd || 'Lloyd inconnu';
    return `${nom} (${numeroLloyd})`;
  }

  getAgentDisplayName(agent: AgentMaritimeDto): string {
    const raisonSociale = agent.raisonSociale || 'Raison sociale inconnue';
    const code = agent.code || 'Code inconnu';
    return `${raisonSociale} (${code})`;
  }

  getMinDate(): string {
    const today = new Date();
    return today.toISOString().split('T')[0];
  }

  // Debug du formulaire
  debugForm(): void {
    console.log('🔧 DEBUG FORM AD:');
    console.log('- Form valid:', this.adForm.valid);
    console.log('- Form values:', this.adForm.value);
    console.log('- Mode:', this.isEditMode ? 'Modification' : 'Création');
    
    Object.keys(this.adForm.controls).forEach(key => {
      const control = this.adForm.get(key);
      console.log(`  - ${key}: value="${control?.value}", valid=${control?.valid}, errors=`, control?.errors);
    });
  }
}