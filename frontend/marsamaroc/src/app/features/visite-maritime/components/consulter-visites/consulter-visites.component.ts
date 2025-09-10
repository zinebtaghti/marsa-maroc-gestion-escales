// src/app/features/visite-maritime/components/consulter-visites/consulter-visites.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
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

@Component({
  selector: 'app-consulter-visites',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './consulter-visites.component.html',
  styleUrls: ['./consulter-visites.component.scss']
})
export class ConsulterVisitesComponent implements OnInit, OnDestroy {
  searchForm!: FormGroup;
  visites: VisiteMaritimeDto[] = [];
  filteredVisites: VisiteMaritimeDto[] = [];
  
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
  
  // Statuts disponibles pour les checkboxes
  statutsDisponibles = [
    { value: StatutVisiteMaritime.PREVUE, label: 'Prévue', color: '#6B7280' },
    { value: StatutVisiteMaritime.VALIDEE, label: 'Validée', color: '#3B82F6' },
    { value: StatutVisiteMaritime.ACTIVEE, label: 'Activée', color: '#10B981' },
    { value: StatutVisiteMaritime.CLOTUREE, label: 'Clôturée', color: '#8B5CF6' },
    { value: StatutVisiteMaritime.ANNULEE, label: 'Annulée', color: '#EF4444' }
  ];

  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private visiteMaritimeService: VisiteMaritimeService,
    private router: Router
  ) {
    this.initForm();
  }

  ngOnInit(): void {
    this.loadInitialData();
    this.setupAutocompletes();
    this.setupSearchForm();
    this.loadAllVisites();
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
      // Checkboxes pour les statuts
      statutPrevue: [false],
      statutValidee: [false],
      statutActivee: [false],
      statutCloturee: [false],
      statutAnnulee: [false]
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
          console.log('✅ Navires chargés pour recherche:', navires.length);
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
          console.log('✅ Agents maritimes chargés pour recherche:', agents.length);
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

  private loadAllVisites(): void {
    this.isLoading = true;
    
    this.visiteMaritimeService.searchVisitesMaritimes()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (visites) => {
          this.visites = visites;
          this.filteredVisites = visites;
          console.log('✅ Visites chargées:', visites.length);
        },
        error: (error) => {
          console.error('❌ Erreur chargement visites:', error);
          this.errorMessage = 'Erreur lors du chargement des visites';
        },
        complete: () => {
          this.isLoading = false;
        }
      });
  }

  // === HANDLERS D'ÉVÉNEMENTS ===

  onNavireSelected(navire: NavireDto): void {
    this.searchForm.patchValue({
      navireId: navire.id,
      navireSearch: `${navire.nom} (${navire.numeroLloyd})`
    });
    console.log('🚢 Navire sélectionné pour recherche:', navire);
  }

  onAgentSelected(agent: AgentMaritimeDto): void {
    this.searchForm.patchValue({
      agentMaritimeId: agent.id,
      agentSearch: `${agent.raisonSociale} (${agent.code})`
    });
    console.log('👨‍💼 Agent sélectionné pour recherche:', agent);
  }

  onSearchClick(): void {
    this.performSearch();
  }

  onResetFilters(): void {
    this.searchForm.reset();
    this.filteredVisites = this.visites;
    this.errorMessage = '';
  }

  onVisiteClick(visite: VisiteMaritimeDto): void {
    this.router.navigate(['/visite-maritime/consulter', visite.id]);
  }

  private performSearch(): void {
    this.isSearching = true;
    this.errorMessage = '';
    
    const criteria = this.buildSearchCriteria();
    console.log('🔍 Critères de recherche:', criteria);
    
    this.visiteMaritimeService.searchVisitesMaritimes(criteria)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (visites) => {
          this.filteredVisites = visites;
          console.log('✅ Résultats recherche:', visites.length);
        },
        error: (error) => {
          console.error('❌ Erreur recherche:', error);
          this.errorMessage = 'Erreur lors de la recherche';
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
    
    // Statuts (checkboxes)
    const statuts: StatutVisiteMaritime[] = [];
    if (formValue.statutPrevue) statuts.push(StatutVisiteMaritime.PREVUE);
    if (formValue.statutValidee) statuts.push(StatutVisiteMaritime.VALIDEE);
    if (formValue.statutActivee) statuts.push(StatutVisiteMaritime.ACTIVEE);
    if (formValue.statutCloturee) statuts.push(StatutVisiteMaritime.CLOTUREE);
    if (formValue.statutAnnulee) statuts.push(StatutVisiteMaritime.ANNULEE);
    
    if (statuts.length > 0) {
      criteria.statuts = statuts;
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
      formValue.agentMaritimeId ||
      formValue.statutPrevue ||
      formValue.statutValidee ||
      formValue.statutActivee ||
      formValue.statutCloturee ||
      formValue.statutAnnulee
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

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  formatDateShort(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  getNavireDisplayName(visite: VisiteMaritimeDto): string {
    if (visite.navire) {
      return `${visite.navire.nom} (${visite.navire.numeroLloyd})`;
    }
    return 'Navire non défini';
  }

  getAgentDisplayName(visite: VisiteMaritimeDto): string {
    if (visite.agentMaritime) {
      return visite.agentMaritime.raisonSociale;
    }
    return 'Agent non défini';
  }

  getTerminalDisplayName(visite: VisiteMaritimeDto): string {
    if (visite.terminal) {
      return `${visite.terminal.designation} (${visite.terminal.code})`;
    }
    return 'Terminal non défini';
  }

  // Vérifications pour l'affichage des badges
  hasAD(visite: VisiteMaritimeDto): boolean {
    return !!visite.ad;
  }

  hasDAP(visite: VisiteMaritimeDto): boolean {
    return !!visite.dap;
  }

  isComplete(visite: VisiteMaritimeDto): boolean {
    return this.hasAD(visite) && this.hasDAP(visite);
  }

  canModify(visite: VisiteMaritimeDto): boolean {
    return this.visiteMaritimeService.canModifyVisite(visite);
  }

  getVisiteStatusIcon(visite: VisiteMaritimeDto): string {
    switch (visite.statut) {
      case StatutVisiteMaritime.PREVUE: return '📅';
      case StatutVisiteMaritime.VALIDEE: return '✅';
      case StatutVisiteMaritime.ACTIVEE: return '🔄';
      case StatutVisiteMaritime.CLOTUREE: return '🏁';
      case StatutVisiteMaritime.ANNULEE: return '❌';
      default: return '❓';
    }
  }

  getCompletionBadge(visite: VisiteMaritimeDto): string {
    if (this.isComplete(visite)) {
      return 'Complète';
    } else if (this.hasAD(visite) && !this.hasDAP(visite)) {
      return 'AD seulement';
    } else if (!this.hasAD(visite) && this.hasDAP(visite)) {
      return 'DAP seulement';
    }
    return 'Incomplète';
  }

  getCompletionBadgeClass(visite: VisiteMaritimeDto): string {
    if (this.isComplete(visite)) {
      return 'badge-success';
    } else if (this.hasAD(visite) || this.hasDAP(visite)) {
      return 'badge-warning';
    }
    return 'badge-danger';
  }

  // Navigation
  navigateToCreerAD(): void {
    this.router.navigate(['/visite-maritime/creer-ad']);
  }

  // Tri des résultats
  sortBy(field: keyof VisiteMaritimeDto): void {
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
  showOnlyPrevues(): void {
    this.searchForm.patchValue({
      statutPrevue: true,
      statutValidee: false,
      statutActivee: false,
      statutCloturee: false,
      statutAnnulee: false
    });
  }

  showOnlyActive(): void {
    this.searchForm.patchValue({
      statutPrevue: false,
      statutValidee: true,
      statutActivee: true,
      statutCloturee: false,
      statutAnnulee: false
    });
  }

  showAll(): void {
    this.searchForm.patchValue({
      statutPrevue: false,
      statutValidee: false,
      statutActivee: false,
      statutCloturee: false,
      statutAnnulee: false
    });
  }

  // Export (pour future implémentation)
  exportResults(): void {
    console.log('🔄 Export des résultats en cours...');
    // TODO: Implémenter l'export
  }

  // Refresh
  refreshVisites(): void {
    this.loadAllVisites();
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
  trackByVisiteId(index: number, visite: VisiteMaritimeDto): number {
    return visite.id;
  }
}