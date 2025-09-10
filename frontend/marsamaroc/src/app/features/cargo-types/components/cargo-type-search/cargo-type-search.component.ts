// src/app/features/cargo-types/components/cargo-type-search/cargo-type-search.component.ts

import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subject, takeUntil, debounceTime, distinctUntilChanged } from 'rxjs';

import { CargoTypeService } from '../../services/cargo-type.service';
import { AuthService } from '../../../../auth/services/auth.service';
import { 
  CargoType, 
  CargoTypeCode, 
  getCargoTypeLabel, 
  getCargoTypeIcon, 
  getCargoTypeColor 
} from '../../models/cargo-type.model';

interface SearchFilters {
  searchTerm: string;
  selectedCode: CargoTypeCode | 'ALL';
  createdByFilter: string;
  dateFromFilter: string;
  dateToFilter: string;
}

@Component({
  selector: 'app-cargo-type-search',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './cargo-type-search.component.html',
  styleUrls: ['./cargo-type-search.component.scss']
})
export class CargoTypeSearchComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private searchSubject$ = new Subject<string>();
  
  // Données
  allCargoTypes: CargoType[] = [];
  filteredCargoTypes: CargoType[] = [];
  searchResults: CargoType[] = [];
  
  // États
  loading = false;
  searching = false;
  error: string | null = null;
  hasSearched = false;
  
  // Filtres de recherche
  filters: SearchFilters = {
    searchTerm: '',
    selectedCode: 'ALL',
    createdByFilter: '',
    dateFromFilter: '',
    dateToFilter: ''
  };
  
  // Options de filtrage
  readonly cargoTypeCodes = Object.values(CargoTypeCode);
  availableCreators: string[] = [];
  
  // Pagination des résultats
  currentPage = 1;
  itemsPerPage = 12;
  
  // Tri
  sortField: keyof CargoType = 'designation';
  sortDirection: 'asc' | 'desc' = 'asc';
  
  // Permissions
  canView = true;
  
  // Exposer Math pour le template
  readonly Math = Math;

  constructor(
    private router: Router,
    private cargoTypeService: CargoTypeService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loadAllCargoTypes();
    this.setupSearchDebounce();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // === CHARGEMENT DES DONNÉES ===

  private loadAllCargoTypes(): void {
    this.loading = true;
    
    this.cargoTypeService.getAllCargoTypes()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (cargoTypes) => {
          this.allCargoTypes = cargoTypes;
          this.extractAvailableCreators();
          this.loading = false;
        },
        error: (error) => {
          this.error = 'Erreur lors du chargement des types de cargaison';
          this.loading = false;
          console.error('Erreur:', error);
        }
      });
  }

  private extractAvailableCreators(): void {
    const creators = new Set<string>();
    this.allCargoTypes.forEach(cargoType => {
      creators.add(cargoType.createdBy);
      if (cargoType.updatedBy) {
        creators.add(cargoType.updatedBy);
      }
    });
    this.availableCreators = Array.from(creators).sort();
  }

  // === CONFIGURATION DE LA RECHERCHE ===

  private setupSearchDebounce(): void {
    this.searchSubject$.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      takeUntil(this.destroy$)
    ).subscribe(() => {
      this.performSearch();
    });
  }

  // === RECHERCHE ET FILTRAGE ===

  onSearchChange(): void {
    this.searchSubject$.next(this.filters.searchTerm);
  }

  onFilterChange(): void {
    this.currentPage = 1;
    this.performSearch();
  }

  performSearch(): void {
    if (!this.allCargoTypes.length) return;
    
    this.searching = true;
    this.hasSearched = true;
    
    // Simulation d'un délai de recherche pour l'UX
    setTimeout(() => {
      let results = [...this.allCargoTypes];
      
      // Filtre par terme de recherche
      if (this.filters.searchTerm.trim()) {
        const term = this.filters.searchTerm.toLowerCase();
        results = results.filter(cargoType =>
          cargoType.designation.toLowerCase().includes(term) ||
          cargoType.code.toLowerCase().includes(term) ||
          (cargoType.description && cargoType.description.toLowerCase().includes(term))
        );
      }
      
      // Filtre par code
      if (this.filters.selectedCode !== 'ALL') {
        results = results.filter(cargoType => cargoType.code === this.filters.selectedCode);
      }
      
      // Filtre par créateur
      if (this.filters.createdByFilter) {
        results = results.filter(cargoType => 
          cargoType.createdBy.toLowerCase().includes(this.filters.createdByFilter.toLowerCase())
        );
      }
      
      // Filtre par date de création
      if (this.filters.dateFromFilter) {
        const fromDate = new Date(this.filters.dateFromFilter);
        results = results.filter(cargoType => 
          new Date(cargoType.createdAt) >= fromDate
        );
      }
      
      if (this.filters.dateToFilter) {
        const toDate = new Date(this.filters.dateToFilter);
        toDate.setHours(23, 59, 59, 999); // Inclure toute la journée
        results = results.filter(cargoType => 
          new Date(cargoType.createdAt) <= toDate
        );
      }
      
      // Application du tri
      this.applySorting(results);
      
      this.searchResults = results;
      this.searching = false;
    }, 500);
  }

  private applySorting(results: CargoType[]): void {
    results.sort((a, b) => {
      const aValue = a[this.sortField];
      const bValue = b[this.sortField];
      
      if (aValue === null || aValue === undefined) return 1;
      if (bValue === null || bValue === undefined) return -1;
      
      const comparison = aValue.toString().localeCompare(bValue.toString());
      return this.sortDirection === 'asc' ? comparison : -comparison;
    });
  }

  // === TRI ===

  sortBy(field: keyof CargoType): void {
    if (this.sortField === field) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortField = field;
      this.sortDirection = 'asc';
    }
    
    if (this.hasSearched) {
      this.performSearch();
    }
  }

  getSortIcon(field: keyof CargoType): string {
    if (this.sortField !== field) return '↕️';
    return this.sortDirection === 'asc' ? '↑' : '↓';
  }

  // === ACTIONS ===

  clearAllFilters(): void {
    this.filters = {
      searchTerm: '',
      selectedCode: 'ALL',
      createdByFilter: '',
      dateFromFilter: '',
      dateToFilter: ''
    };
    this.currentPage = 1;
    this.hasSearched = false;
    this.searchResults = [];
  }

  clearSearchTerm(): void {
    this.filters.searchTerm = '';
    this.onSearchChange();
  }

  // === PAGINATION ===

  get paginatedResults(): CargoType[] {
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    const endIndex = startIndex + this.itemsPerPage;
    return this.searchResults.slice(startIndex, endIndex);
  }

  get totalPages(): number {
    return Math.ceil(this.searchResults.length / this.itemsPerPage);
  }

  onPageChange(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
    }
  }

  // === UTILITAIRES ===

  getCargoTypeLabel(code: CargoTypeCode): string {
    return getCargoTypeLabel(code);
  }

  getCargoTypeIcon(code: CargoTypeCode): string {
    return getCargoTypeIcon(code);
  }

  getCargoTypeColor(code: CargoTypeCode): string {
    return getCargoTypeColor(code);
  }

  formatDate(date: string): string {
    return new Date(date).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  // === STATISTIQUES DE RECHERCHE ===

  get searchStats() {
    const total = this.allCargoTypes.length;
    const found = this.searchResults.length;
    const activeFiltersCount = this.getActiveFiltersCount();
    
    return {
      total,
      found,
      activeFiltersCount,
      hasActiveFilters: activeFiltersCount > 0
    };
  }

  private getActiveFiltersCount(): number {
    let count = 0;
    if (this.filters.searchTerm.trim()) count++;
    if (this.filters.selectedCode !== 'ALL') count++;
    if (this.filters.createdByFilter.trim()) count++;
    if (this.filters.dateFromFilter) count++;
    if (this.filters.dateToFilter) count++;
    return count;
  }

  // === EXPORT DES RÉSULTATS ===

  exportSearchResults(): void {
    if (!this.searchResults.length) {
      alert('Aucun résultat à exporter');
      return;
    }

    const headers = ['Code', 'Désignation', 'Description', 'Créé par', 'Créé le'];
    const data = this.searchResults.map(ct => [
      ct.code,
      ct.designation,
      ct.description || '',
      ct.createdBy,
      this.formatDate(ct.createdAt)
    ]);

    const csvContent = [headers, ...data]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `cargo-types-search-results-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  }

  // === GESTION DES CLICS SUR LES CARTES ===

  onResultCardClick(event: Event, cargoType: CargoType): void {
    // Vérifier si le clic provient des actions de la carte
    const target = event.target as HTMLElement;
    if (target.closest('.card-actions')) {
      return; // Ne pas naviguer si c'est un clic sur les actions
    }
    
    // Naviguer vers les détails
    this.router.navigate(['/cargo-types/view', cargoType.id]);
  }

  getSearchSuggestions(): string[] {
    if (!this.filters.searchTerm.trim()) return [];
    
    const term = this.filters.searchTerm.toLowerCase();
    const suggestions = new Set<string>();
    
    this.allCargoTypes.forEach(cargoType => {
      if (cargoType.designation.toLowerCase().includes(term)) {
        suggestions.add(cargoType.designation);
      }
      if (cargoType.description && cargoType.description.toLowerCase().includes(term)) {
        suggestions.add(cargoType.description);
      }
    });
    
    return Array.from(suggestions).slice(0, 5);
  }
}