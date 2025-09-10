// src/app/features/agent-maritime/components/agent-maritime-list/agent-maritime-list.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { Subject, takeUntil, debounceTime, distinctUntilChanged } from 'rxjs';
import { AgentMaritimeService, AgentMaritimeDto, AgentMaritimeStatistics } from '../../services/agent-maritime.service';

interface SortConfig {
  field: keyof AgentMaritimeDto | null;
  direction: 'asc' | 'desc';
}

@Component({
  selector: 'app-agent-maritime-list',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterModule],
  templateUrl: './agent-maritime-list.component.html',
  styleUrls: ['./agent-maritime-list.component.scss']
})
export class AgentMaritimeListComponent implements OnInit, OnDestroy {
  agents: AgentMaritimeDto[] = [];
  filteredAgents: AgentMaritimeDto[] = [];
  statistics: AgentMaritimeStatistics | null = null;
  
  isLoading = true;
  errorMessage: string | null = null;
  
  searchForm: FormGroup;
  
  // Pagination
  currentPage = 1;
  itemsPerPage = 10;
  totalPages = 0;
  
  // Tri
  sortConfig: SortConfig = { field: 'nom', direction: 'asc' };
  
  // Filtres
  showOnlyActive = false;
  
  // Exposer Math pour le template
  Math = Math;
  
  private destroy$ = new Subject<void>();

  constructor(
    private agentMaritimeService: AgentMaritimeService,
    private router: Router,
    private fb: FormBuilder
  ) {
    this.searchForm = this.fb.group({
      searchTerm: ['']
    });
  }

  ngOnInit(): void {
    this.setupSearch();
    this.loadAgents();
    this.loadStatistics();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private setupSearch(): void {
    this.searchForm.get('searchTerm')?.valueChanges
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(term => {
        this.filterAgents();
      });
  }

  loadAgents(): void {
    this.isLoading = true;
    this.errorMessage = null;

    this.agentMaritimeService.getAllAgentsMaritimes()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (agents) => {
          console.log('Agents chargés:', agents);
          this.agents = agents;
          this.filterAgents();
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Erreur lors du chargement des agents:', error);
          this.errorMessage = 'Erreur lors du chargement des agents maritimes';
          this.isLoading = false;
        }
      });
  }

  loadStatistics(): void {
    this.agentMaritimeService.getStatistics()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (stats) => {
          this.statistics = stats;
        },
        error: (error) => {
          console.error('Erreur lors du chargement des statistiques:', error);
        }
      });
  }

  filterAgents(): void {
    let filtered = [...this.agents];
    
    // Filtre par statut actif
    if (this.showOnlyActive) {
      filtered = filtered.filter(agent => agent.actif);
    }
    
    // Filtre par terme de recherche
    const searchTerm = this.searchForm.get('searchTerm')?.value?.toLowerCase() || '';
    if (searchTerm) {
      filtered = filtered.filter(agent => 
        agent.nom.toLowerCase().includes(searchTerm) ||
        agent.code.toLowerCase().includes(searchTerm) ||
        (agent.email && agent.email.toLowerCase().includes(searchTerm)) ||
        (agent.ville && agent.ville.toLowerCase().includes(searchTerm))
      );
    }
    
    // Tri
    if (this.sortConfig.field) {
      filtered.sort((a, b) => {
        const aValue = a[this.sortConfig.field!];
        const bValue = b[this.sortConfig.field!];
        
        if (aValue === null || aValue === undefined) return 1;
        if (bValue === null || bValue === undefined) return -1;
        
        const comparison = aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
        return this.sortConfig.direction === 'asc' ? comparison : -comparison;
      });
    }
    
    this.filteredAgents = filtered;
    this.calculatePagination();
  }

  calculatePagination(): void {
    this.totalPages = Math.ceil(this.filteredAgents.length / this.itemsPerPage);
    if (this.currentPage > this.totalPages) {
      this.currentPage = 1;
    }
  }

  get paginatedAgents(): AgentMaritimeDto[] {
    const start = (this.currentPage - 1) * this.itemsPerPage;
    const end = start + this.itemsPerPage;
    return this.filteredAgents.slice(start, end);
  }

  get pageNumbers(): number[] {
    const pages: number[] = [];
    const maxVisiblePages = 5;
    
    let startPage = Math.max(1, this.currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(this.totalPages, startPage + maxVisiblePages - 1);
    
    if (endPage - startPage < maxVisiblePages - 1) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }
    
    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }
    
    return pages;
  }

  // Méthode helper pour la pagination (alternative à Math dans le template)
  getPaginationEnd(): number {
    return Math.min(this.currentPage * this.itemsPerPage, this.filteredAgents.length);
  }

  sortBy(field: keyof AgentMaritimeDto): void {
    if (this.sortConfig.field === field) {
      this.sortConfig.direction = this.sortConfig.direction === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortConfig.field = field;
      this.sortConfig.direction = 'asc';
    }
    this.filterAgents();
  }

  getSortIcon(field: keyof AgentMaritimeDto): string {
    if (this.sortConfig.field !== field) return '↕️';
    return this.sortConfig.direction === 'asc' ? '↑' : '↓';
  }

  toggleActiveFilter(): void {
    this.showOnlyActive = !this.showOnlyActive;
    this.filterAgents();
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
    }
  }

  previousPage(): void {
    this.goToPage(this.currentPage - 1);
  }

  nextPage(): void {
    this.goToPage(this.currentPage + 1);
  }

  // Actions
  navigateToCreate(): void {
    this.router.navigate(['/agent-maritime/create']);
  }

  navigateToDetail(agent: AgentMaritimeDto): void {
    this.router.navigate(['/agent-maritime', agent.id]);
  }

  navigateToEdit(agent: AgentMaritimeDto, event: Event): void {
    event.stopPropagation();
    this.router.navigate(['/agent-maritime', agent.id, 'edit']);
  }

  toggleAgentStatus(agent: AgentMaritimeDto, event: Event): void {
    event.stopPropagation();
    
    const action = agent.actif ? 'désactiver' : 'activer';
    if (!confirm(`Êtes-vous sûr de vouloir ${action} cet agent maritime ?`)) {
      return;
    }

    const operation = agent.actif 
      ? this.agentMaritimeService.deactivateAgentMaritime(agent.id)
      : this.agentMaritimeService.activateAgentMaritime(agent.id);

    operation.pipe(takeUntil(this.destroy$)).subscribe({
      next: (updatedAgent) => {
        const index = this.agents.findIndex(a => a.id === agent.id);
        if (index !== -1) {
          this.agents[index] = updatedAgent;
          this.filterAgents();
        }
        this.loadStatistics(); // Recharger les stats
      },
      error: (error) => {
        console.error(`Erreur lors de la modification du statut:`, error);
        this.errorMessage = `Erreur lors de la modification du statut de l'agent`;
      }
    });
  }

  deleteAgent(agent: AgentMaritimeDto, event: Event): void {
    event.stopPropagation();
    
    if (!confirm(`Êtes-vous sûr de vouloir supprimer définitivement l'agent maritime "${agent.nom}" ?`)) {
      return;
    }

    this.agentMaritimeService.deleteAgentMaritime(agent.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.agents = this.agents.filter(a => a.id !== agent.id);
          this.filterAgents();
          this.loadStatistics();
        },
        error: (error) => {
          console.error('Erreur lors de la suppression:', error);
          this.errorMessage = 'Erreur lors de la suppression de l\'agent maritime';
        }
      });
  }

  clearSearch(): void {
    this.searchForm.patchValue({ searchTerm: '' });
  }

  clearError(): void {
    this.errorMessage = null;
  }

  // Méthodes utilitaires
  getAgentDisplayName(agent: AgentMaritimeDto): string {
    return this.agentMaritimeService.getFullName(agent);
  }

  getAgentAddress(agent: AgentMaritimeDto): string {
    return this.agentMaritimeService.getAdresseComplete(agent);
  }

  hasContactInfo(agent: AgentMaritimeDto): boolean {
    return this.agentMaritimeService.hasContactInfo(agent);
  }

  formatDate(date: Date | string): string {
    if (!date) return '-';
    const d = new Date(date);
    return d.toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
  }

  getStatusBadgeClass(agent: AgentMaritimeDto): string {
    return agent.actif ? 'status-active' : 'status-inactive';
  }

  getStatusText(agent: AgentMaritimeDto): string {
    return agent.actif ? 'Actif' : 'Inactif';
  }

  trackByAgentId(index: number, agent: AgentMaritimeDto): number {
    return agent.id;
  }
}