// src/app/features/visite-maritime/components/consulter-declaration/consulter-declaration.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Subject, Observable, of } from 'rxjs';
import { takeUntil, debounceTime, distinctUntilChanged, switchMap } from 'rxjs/operators';

import { 
  VisiteMaritimeService, 
  VisiteMaritimeDto, 
  VisiteMaritimeSearchCriteria,
  StatutVisiteMaritime, 
  TypeVisite,
  NavireDto,
  AgentMaritimeDto
} from '../../services/visite-maritime.service';

import {
  DeclarationMarchandiseService
} from '../../services/declaration-marchandise.service';
import { DeclarationMarchandiseDto,
  TypeContenant} from'../../models/declaration-marchandise.model';

interface VisiteAvecDeclaration extends VisiteMaritimeDto {
  declaration?: DeclarationMarchandiseDto;
  hasDeclaration: boolean;
  totalConnaissements: number;
  totalConteneurs: number;
  totalRoRos: number;
  totalDivers: number;
}

@Component({
  selector: 'app-consulter-declaration',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './consulter-declaration.component.html',
  styleUrls: ['./consulter-declaration.component.scss']
})
export class ConsulterDeclarationComponent implements OnInit, OnDestroy {
  searchForm!: FormGroup;
  visites: VisiteAvecDeclaration[] = [];
  filteredVisites: VisiteAvecDeclaration[] = [];
  
  isLoading = false;
  isSearching = false;
  errorMessage = '';
  
  // Options pour les filtres
  navireOptions: NavireDto[] = [];
  agentOptions: AgentMaritimeDto[] = [];
  filteredNavires$!: Observable<NavireDto[]>;
  filteredAgents$!: Observable<AgentMaritimeDto[]>;
  
  // Enums pour le template
  StatutVisiteMaritime = StatutVisiteMaritime;
  TypeVisite = TypeVisite;
  TypeContenant = TypeContenant;
  
  // Statuts disponibles pour les checkboxes (seulement les visites actives pour déclaration)
  statutsDisponibles = [
    { value: StatutVisiteMaritime.VALIDEE, label: 'Validée', color: '#3B82F6' },
    { value: StatutVisiteMaritime.ACTIVEE, label: 'Activée', color: '#10B981' },
    { value: StatutVisiteMaritime.CLOTUREE, label: 'Clôturée', color: '#8B5CF6' }
  ];

  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private visiteMaritimeService: VisiteMaritimeService,
    private declarationService: DeclarationMarchandiseService,
    private router: Router
  ) {
    this.initForm();
  }

  ngOnInit(): void {
    this.loadInitialData();
    this.setupAutocompletes();
    this.setupSearchForm();
    this.loadVisitesForDeclaration();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initForm(): void {
    this.searchForm = this.fb.group({
      numeroVisite: [''],
      numeroAd: [''],
      etaDebut: [''],
      etaFin: [''],
      etdDebut: [''],
      etdFin: [''],
      typeVisite: [''],
      navireSearch: [''],
      navireId: [''],
      agentSearch: [''],
      agentMaritimeId: [''],
      // Checkboxes pour les statuts (seulement ceux pertinents pour déclaration)
      statutValidee: [true], // Par défaut, on affiche les visites validées
      statutActivee: [true], // Par défaut, on affiche les visites activées
      statutCloturee: [false]
    });
  }

  private loadInitialData(): void {
    this.isLoading = true;
    
    // Charger les navires pour l'autocomplete
    this.visiteMaritimeService.getVessels()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (navires) => {
          this.navireOptions = navires;
          console.log('✅ Navires chargés pour recherche déclaration:', navires.length);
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
          console.log('✅ Agents maritimes chargés pour recherche déclaration:', agents.length);
        },
        error: (error) => {
          console.error('❌ Erreur chargement agents:', error);
        },
        complete: () => {
          this.isLoading = false;
        }
      });
  }

  private setupAutocompletes(): void {
    // Autocomplete pour les navires
    this.filteredNavires$ = this.searchForm.get('navireSearch')!.valueChanges.pipe(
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
    this.filteredAgents$ = this.searchForm.get('agentSearch')!.valueChanges.pipe(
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

  private setupSearchForm(): void {
    // Réagir aux changements dans le formulaire avec debounce
    this.searchForm.valueChanges
      .pipe(
        debounceTime(500),
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(() => {
        if (this.hasActiveFilters()) {
          this.performSearch();
        } else {
          this.filteredVisites = this.visites;
        }
      });
  }

  private filterNavires(searchTerm: string): NavireDto[] {
    const term = searchTerm.toLowerCase();
    return this.navireOptions.filter(navire => 
      navire.nom.toLowerCase().includes(term) ||
      navire.numeroLloyd.toLowerCase().includes(term)
    ).slice(0, 10);
  }

  private filterAgents(searchTerm: string): AgentMaritimeDto[] {
    const term = searchTerm.toLowerCase();
    return this.agentOptions.filter(agent => 
      agent.raisonSociale.toLowerCase().includes(term) ||
      agent.code.toLowerCase().includes(term)
    ).slice(0, 10);
  }

  private loadVisitesForDeclaration(): void {
    this.isLoading = true;
    
    // Rechercher les visites avec statuts appropriés pour déclaration
    const criteria: VisiteMaritimeSearchCriteria = {
      statuts: [StatutVisiteMaritime.VALIDEE, StatutVisiteMaritime.ACTIVEE, StatutVisiteMaritime.CLOTUREE]
    };
    
    this.visiteMaritimeService.searchVisitesMaritimes(criteria)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (visites) => {
          // Enrichir chaque visite avec les infos de déclaration
          this.enrichVisitesWithDeclaration(visites);
        },
        error: (error) => {
          console.error('❌ Erreur chargement visites pour déclaration:', error);
          this.errorMessage = 'Erreur lors du chargement des visites';
          this.isLoading = false;
        }
      });
  }

  private enrichVisitesWithDeclaration(visites: VisiteMaritimeDto[]): void {
    const visitesEnrichies: VisiteAvecDeclaration[] = [];
    let compteur = 0;
    
    if (visites.length === 0) {
      this.visites = [];
      this.filteredVisites = [];
      this.isLoading = false;
      return;
    }

    visites.forEach(visite => {
      // Essayer de récupérer la déclaration pour chaque visite
      this.declarationService.getDeclarationCompleteByVisiteMaritimeId(visite.id)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (declaration) => {
            const visiteEnrichie: VisiteAvecDeclaration = {
              ...visite,
              declaration,
              hasDeclaration: true,
              totalConnaissements: declaration.totalConnaissements,
              totalConteneurs: declaration.totalConteneurs,
              totalRoRos: declaration.totalRoRos,
              totalDivers: declaration.totalDivers
            };
            visitesEnrichies.push(visiteEnrichie);
            compteur++;
            
            if (compteur === visites.length) {
              this.finalizeVisitesList(visitesEnrichies);
            }
          },
          error: (error) => {
            // Si pas de déclaration, créer une visite sans déclaration
            const visiteEnrichie: VisiteAvecDeclaration = {
              ...visite,
              hasDeclaration: false,
              totalConnaissements: 0,
              totalConteneurs: 0,
              totalRoRos: 0,
              totalDivers: 0
            };
            visitesEnrichies.push(visiteEnrichie);
            compteur++;
            
            if (compteur === visites.length) {
              this.finalizeVisitesList(visitesEnrichies);
            }
          }
        });
    });
  }

  private finalizeVisitesList(visitesEnrichies: VisiteAvecDeclaration[]): void {
    // Trier par date ETA décroissante
    this.visites = visitesEnrichies.sort((a, b) => 
      new Date(b.dateEta).getTime() - new Date(a.dateEta).getTime()
    );
    
    this.filteredVisites = this.visites;
    this.isLoading = false;
    
    console.log('✅ Visites enrichies avec déclarations:', this.visites.length);
    console.log('📊 Visites avec déclaration:', this.visites.filter(v => v.hasDeclaration).length);
  }

  // === HANDLERS D'ÉVÉNEMENTS ===

  onNavireSelected(navire: NavireDto): void {
    this.searchForm.patchValue({
      navireId: navire.id,
      navireSearch: `${navire.nom} (${navire.numeroLloyd})`
    });
    console.log('🚢 Navire sélectionné pour recherche déclaration:', navire);
  }

  onAgentSelected(agent: AgentMaritimeDto): void {
    this.searchForm.patchValue({
      agentMaritimeId: agent.id,
      agentSearch: `${agent.raisonSociale} (${agent.code})`
    });
    console.log('👨‍💼 Agent sélectionné pour recherche déclaration:', agent);
  }

  onSearchClick(): void {
    this.performSearch();
  }

  onResetFilters(): void {
    this.searchForm.reset();
    // Remettre les valeurs par défaut
    this.searchForm.patchValue({
      statutValidee: true,
      statutActivee: true,
      statutCloturee: false
    });
    this.filteredVisites = this.visites;
    this.errorMessage = '';
  }

  onVisiteClick(visite: VisiteAvecDeclaration): void {
    if (visite.hasDeclaration) {
      // Naviguer vers la page de déclaration existante
      this.router.navigate(['/visite-maritime/declaration', visite.id]);
    } else {
      // Proposer de créer une déclaration
      this.createDeclaration(visite);
    }
  }

  createDeclaration(visite: VisiteAvecDeclaration): void {
    // Naviguer vers la création de déclaration
    this.router.navigate(['/visite-maritime/declaration/creer', visite.id]);
  }

  private performSearch(): void {
    this.isSearching = true;
    this.errorMessage = '';
    
    const criteria = this.buildSearchCriteria();
    console.log('🔍 Critères de recherche déclaration:', criteria);
    
    this.visiteMaritimeService.searchVisitesMaritimes(criteria)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (visites) => {
          this.enrichVisitesWithDeclaration(visites);
        },
        error: (error) => {
          console.error('❌ Erreur recherche déclarations:', error);
          this.errorMessage = 'Erreur lors de la recherche';
          this.isSearching = false;
        },
        complete: () => {
          this.isSearching = false;
        }
      });
  }

  private buildSearchCriteria(): VisiteMaritimeSearchCriteria {
    const formValue = this.searchForm.value;
    const criteria: VisiteMaritimeSearchCriteria = {};
    
    // Critères simples
    if (formValue.numeroVisite?.trim()) {
      criteria.numeroVisite = formValue.numeroVisite.trim();
    }
    
    if (formValue.numeroAd?.trim()) {
      criteria.numeroAd = formValue.numeroAd.trim();
    }
    
    if (formValue.etaDebut) {
      criteria.etaDebut = formValue.etaDebut;
    }
    
    if (formValue.etaFin) {
      criteria.etaFin = formValue.etaFin;
    }
    
    if (formValue.etdDebut) {
      criteria.etdDebut = formValue.etdDebut;
    }
    
    if (formValue.etdFin) {
      criteria.etdFin = formValue.etdFin;
    }
    
    if (formValue.typeVisite) {
      criteria.typeVisite = formValue.typeVisite;
    }
    
    if (formValue.navireId) {
      criteria.navireId = formValue.navireId;
    }
    
    if (formValue.agentMaritimeId) {
      criteria.agentMaritimeId = formValue.agentMaritimeId;
    }
    
    // Statuts (seulement ceux pertinents pour déclaration)
    const statuts: StatutVisiteMaritime[] = [];
    if (formValue.statutValidee) statuts.push(StatutVisiteMaritime.VALIDEE);
    if (formValue.statutActivee) statuts.push(StatutVisiteMaritime.ACTIVEE);
    if (formValue.statutCloturee) statuts.push(StatutVisiteMaritime.CLOTUREE);
    
    if (statuts.length > 0) {
      criteria.statuts = statuts;
    } else {
      // Si aucun statut sélectionné, chercher quand même les validées et activées
      criteria.statuts = [StatutVisiteMaritime.VALIDEE, StatutVisiteMaritime.ACTIVEE];
    }
    
    return criteria;
  }

  private hasActiveFilters(): boolean {
    const formValue = this.searchForm.value;
    
    return !!(
      formValue.numeroVisite?.trim() ||
      formValue.numeroAd?.trim() ||
      formValue.etaDebut ||
      formValue.etaFin ||
      formValue.etdDebut ||
      formValue.etdFin ||
      formValue.typeVisite ||
      formValue.navireId ||
      formValue.agentMaritimeId
    );
  }

  // === GETTERS POUR LE TEMPLATE ===

  get navireSearchControl() {
    return this.searchForm.get('navireSearch');
  }

  get agentSearchControl() {
    return this.searchForm.get('agentSearch');
  }

  get hasResults(): boolean {
    return this.filteredVisites.length > 0;
  }

  get totalResults(): number {
    return this.filteredVisites.length;
  }

  get totalWithDeclaration(): number {
    return this.filteredVisites.filter(v => v.hasDeclaration).length;
  }

  get totalWithoutDeclaration(): number {
    return this.filteredVisites.filter(v => !v.hasDeclaration).length;
  }

  get isFiltering(): boolean {
    return this.hasActiveFilters();
  }

  // === MÉTHODES UTILITAIRES POUR L'AFFICHAGE ===

  getStatutDisplayName(statut: StatutVisiteMaritime): string {
    return this.visiteMaritimeService.getStatutDisplayName(statut);
  }

  getStatutColor(statut: StatutVisiteMaritime): string {
    return this.visiteMaritimeService.getStatutColor(statut);
  }

  getTypeVisiteDisplayName(type: TypeVisite): string {
    return this.visiteMaritimeService.getTypeVisiteDisplayName(type);
  }

  getTypeVisiteIcon(type: TypeVisite): string {
    return type === TypeVisite.IMPORT ? '📥' : '📤';
  }

  getTypeContenantIcon(type: TypeContenant): string {
    return this.declarationService.getTypeContenantIcon(type);
  }

  getTypeContenantColor(type: TypeContenant): string {
    return this.declarationService.getTypeContenantColor(type);
  }

  formatDate(dateString: string | Date): string {
    const date = typeof dateString === 'string' ? new Date(dateString) : dateString;
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  formatDateShort(dateString: string | Date): string {
    const date = typeof dateString === 'string' ? new Date(dateString) : dateString;
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  getNavireDisplayName(visite: VisiteAvecDeclaration): string {
    if (visite.navire) {
      return `${visite.navire.nom} (${visite.navire.numeroLloyd})`;
    }
    return 'Navire non défini';
  }

  getAgentDisplayName(visite: VisiteAvecDeclaration): string {
    if (visite.agentMaritime) {
      return visite.agentMaritime.raisonSociale;
    }
    return 'Agent non défini';
  }

  getTerminalDisplayName(visite: VisiteAvecDeclaration): string {
    if (visite.terminal) {
      return `${visite.terminal.designation} (${visite.terminal.code})`;
    }
    return 'Terminal non défini';
  }

  getPortsSummary(visite: VisiteAvecDeclaration): string {
    if (visite.declaration) {
      return this.declarationService.getPortsSummary(
        visite.declaration.portProvenance,
        visite.declaration.portDestination
      );
    }
    
    // Fallback sur les ports de l'AD ou DAP
    if (visite.dap) {
      return this.declarationService.getPortsSummary(
        visite.dap.portChargement,
        visite.dap.portDechargement
      );
    } else if (visite.ad) {
      return this.declarationService.getPortsSummary(
        visite.ad.portChargement,
        visite.ad.portDechargement
      );
    }
    
    return 'Ports non définis';
  }

  getDeclarationStatus(visite: VisiteAvecDeclaration): string {
    if (!visite.hasDeclaration) {
      return 'Aucune déclaration';
    }
    
    const total = visite.totalConnaissements;
    if (total === 0) {
      return 'Déclaration vide';
    }
    
    return `${total} connaissement${total > 1 ? 's' : ''}`;
  }

  getDeclarationStatusIcon(visite: VisiteAvecDeclaration): string {
    if (!visite.hasDeclaration) {
      return '❌';
    }
    
    if (visite.totalConnaissements === 0) {
      return '⚠️';
    }
    
    return '✅';
  }

  getDeclarationStatusColor(visite: VisiteAvecDeclaration): string {
    if (!visite.hasDeclaration) {
      return '#EF4444'; // Rouge
    }
    
    if (visite.totalConnaissements === 0) {
      return '#F59E0B'; // Orange
    }
    
    return '#10B981'; // Vert
  }

  getActionButtonText(visite: VisiteAvecDeclaration): string {
    if (visite.hasDeclaration) {
      return 'Consulter';
    }
    return 'Créer déclaration';
  }

  getActionButtonIcon(visite: VisiteAvecDeclaration): string {
    if (visite.hasDeclaration) {
      return '👁️';
    }
    return '📝';
  }

  canCreateDeclaration(visite: VisiteAvecDeclaration): boolean {
    // Peut créer une déclaration si la visite est validée ou activée et a un DAP
    return (visite.statut === StatutVisiteMaritime.VALIDEE || 
            visite.statut === StatutVisiteMaritime.ACTIVEE) && 
           !!visite.dap;
  }

  // Méthodes de tri
  sortBy(field: keyof VisiteAvecDeclaration): void {
    this.filteredVisites.sort((a, b) => {
      const aValue = a[field];
      const bValue = b[field];
      
      if (aValue === bValue) return 0;
      if (aValue === null || aValue === undefined) return 1;
      if (bValue === null || bValue === undefined) return -1;
      
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return aValue.localeCompare(bValue);
      }
      
      if (aValue < bValue) return -1;
      if (aValue > bValue) return 1;
      
      return 0;
    });
  }

  // Filtres rapides
  showOnlyWithDeclaration(): void {
    this.filteredVisites = this.visites.filter(v => v.hasDeclaration);
  }

  showOnlyWithoutDeclaration(): void {
    this.filteredVisites = this.visites.filter(v => !v.hasDeclaration);
  }

  showAll(): void {
    this.filteredVisites = this.visites;
  }

  // Navigation
  navigateToCreerAD(): void {
    this.router.navigate(['/visite-maritime/creer-ad']);
  }

  // Export (pour future implémentation)
  exportResults(): void {
    console.log('🔄 Export des déclarations en cours...');
    // TODO: Implémenter l'export
  }

  // Refresh
  refreshDeclarations(): void {
    this.loadVisitesForDeclaration();
  }

  // Validation des dates
  getMinDate(): string {
    const date = new Date();
    date.setMonth(date.getMonth() - 6); // 6 mois dans le passé
    return date.toISOString().split('T')[0];
  }

  getMaxDate(): string {
    const date = new Date();
    date.setMonth(date.getMonth() + 12); // 12 mois dans le futur
    return date.toISOString().split('T')[0];
  }

  // TrackBy function pour optimiser le rendu
  trackByVisiteId(index: number, visite: VisiteAvecDeclaration): number {
    return visite.id;
  }

  // Méthodes pour les statistiques des types de marchandise
  getTotalConnaissementsConteuneur(): number {
    return this.filteredVisites.reduce((total, visite) => {
      if (visite.declaration) {
        return total + visite.declaration.connaissementsConteneur.length;
      }
      return total;
    }, 0);
  }

  getTotalConnaissementsRoRo(): number {
    return this.filteredVisites.reduce((total, visite) => {
      if (visite.declaration) {
        return total + visite.declaration.connaissementsRoRo.length;
      }
      return total;
    }, 0);
  }

  getTotalConnaissementsDivers(): number {
    return this.filteredVisites.reduce((total, visite) => {
      if (visite.declaration) {
        return total + visite.declaration.connaissementsDivers.length;
      }
      return total;
    }, 0);
  }

  // Méthode pour afficher le résumé des types de marchandises
  getMarchandisesSummary(visite: VisiteAvecDeclaration): string {
    if (!visite.declaration) {
      return 'Aucune marchandise déclarée';
    }

    const parts: string[] = [];
    
    if (visite.totalConteneurs > 0) {
      parts.push(`${visite.totalConteneurs} conteneur${visite.totalConteneurs > 1 ? 's' : ''}`);
    }
    
    if (visite.totalRoRos > 0) {
      parts.push(`${visite.totalRoRos} RoRo${visite.totalRoRos > 1 ? 's' : ''}`);
    }
    
    if (visite.totalDivers > 0) {
      parts.push(`${visite.totalDivers} divers`);
    }
    
    return parts.length > 0 ? parts.join(', ') : 'Aucune marchandise';
  }

  // Méthode pour obtenir les icônes des types présents
  getTypeIcons(visite: VisiteAvecDeclaration): string[] {
    const icons: string[] = [];
    
    if (visite.totalConteneurs > 0) {
      icons.push('📦');
    }
    
    if (visite.totalRoRos > 0) {
      icons.push('🚗');
    }
    
    if (visite.totalDivers > 0) {
      icons.push('📋');
    }
    
    return icons;
  }
}