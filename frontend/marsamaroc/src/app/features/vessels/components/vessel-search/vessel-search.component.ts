// src/app/features/vessels/components/vessel-search/vessel-search.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { Subject, takeUntil, debounceTime, distinctUntilChanged } from 'rxjs';
import { VesselService } from '../../services/vessel.service';
import { VesselDto} from '../../models/vessel-dto.model';
import { VesselSearchCriteria } from '../../models/vessel-search-criteria.model';

@Component({
  selector: 'app-vessel-search',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './vessel-search.component.html',
  styleUrls: ['./vessel-search.component.scss']
})
export class VesselSearchComponent implements OnInit, OnDestroy {
  searchForm: FormGroup;
  searchResults: VesselDto[] = [];
  loading = false;
  error: string | null = null;
  searchPerformed = false;
  
  // Catégories de taille
  sizeCategories = [
    { value: '', label: 'Toutes les catégories' },
    { value: 'SMALL', label: 'Petit (< 100m)' },
    { value: 'MEDIUM', label: 'Moyen (100-200m)' },
    { value: 'LARGE', label: 'Grand (200-300m)' },
    { value: 'EXTRA_LARGE', label: 'Très Grand (> 300m)' }
  ];

  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private vesselService: VesselService,
    private router: Router
  ) {
    this.searchForm = this.createSearchForm();
  }

  ngOnInit(): void {
    this.setupFormSubscriptions();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  createSearchForm(): FormGroup {
    return this.fb.group({
      name: [''],
      lloydNumber: [''],
      minLength: [''],
      maxLength: [''],
      category: [''],
      maxDraft: ['']
    });
  }

  setupFormSubscriptions(): void {
    // Recherche automatique avec debounce pour le nom et le numéro LLOYD
    this.searchForm.get('name')?.valueChanges
      .pipe(
        takeUntil(this.destroy$),
        debounceTime(300),
        distinctUntilChanged()
      )
      .subscribe(value => {
        if (value && value.length >= 2) {
          this.searchByName(value);
        } else if (value === '') {
          this.clearResults();
        }
      });

    this.searchForm.get('lloydNumber')?.valueChanges
      .pipe(
        takeUntil(this.destroy$),
        debounceTime(300),
        distinctUntilChanged()
      )
      .subscribe(value => {
        if (value && value.length >= 3) {
          this.searchByLloyd(value);
        } else if (value === '') {
          this.clearResults();
        }
      });
  }

  searchByName(name: string): void {
    this.loading = true;
    this.error = null;

    this.vesselService.searchVesselsByName(name)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (vessels) => {
          this.searchResults = vessels;
          this.searchPerformed = true;
          this.loading = false;
        },
        error: (error) => {
          this.error = error.message;
          this.loading = false;
        }
      });
  }

  searchByLloyd(lloydNumber: string): void {
    this.loading = true;
    this.error = null;

    this.vesselService.getVesselByLloydNumber(lloydNumber)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (vessel) => {
          this.searchResults = [vessel];
          this.searchPerformed = true;
          this.loading = false;
        },
        error: (error) => {
          this.searchResults = [];
          this.searchPerformed = true;
          this.loading = false;
          if (error.message.includes('404')) {
            this.error = 'Aucun navire trouvé avec ce numéro LLOYD';
          } else {
            this.error = error.message;
          }
        }
      });
  }

  onAdvancedSearch(): void {
    const criteria = this.buildSearchCriteria();
    
    if (this.isEmptySearch(criteria)) {
      this.error = 'Veuillez renseigner au moins un critère de recherche';
      return;
    }

    this.loading = true;
    this.error = null;

    this.vesselService.advancedSearchVessels(criteria)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (vessels) => {
          this.searchResults = vessels;
          this.searchPerformed = true;
          this.loading = false;
        },
        error: (error) => {
          this.error = error.message;
          this.loading = false;
        }
      });
  }

  onSearchByCategory(): void {
    const category = this.searchForm.get('category')?.value;
    
    if (!category) {
      this.loadAllVessels();
      return;
    }

    this.loading = true;
    this.error = null;

    this.vesselService.getVesselsByCategory(category)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (vessels) => {
          this.searchResults = vessels;
          this.searchPerformed = true;
          this.loading = false;
        },
        error: (error) => {
          this.error = error.message;
          this.loading = false;
        }
      });
  }

  onSearchByDraft(): void {
    const maxDraft = this.searchForm.get('maxDraft')?.value;
    
    if (!maxDraft) {
      this.error = 'Veuillez spécifier un tirant d\'eau maximum';
      return;
    }

    this.loading = true;
    this.error = null;

    this.vesselService.getVesselsByMaxDraft(maxDraft)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (vessels) => {
          this.searchResults = vessels;
          this.searchPerformed = true;
          this.loading = false;
        },
        error: (error) => {
          this.error = error.message;
          this.loading = false;
        }
      });
  }

  loadAllVessels(): void {
    this.loading = true;
    this.error = null;

    this.vesselService.getAllVessels()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (vessels) => {
          this.searchResults = vessels;
          this.searchPerformed = true;
          this.loading = false;
        },
        error: (error) => {
          this.error = error.message;
          this.loading = false;
        }
      });
  }

  buildSearchCriteria(): VesselSearchCriteria {
    const formValue = this.searchForm.value;
    const criteria: VesselSearchCriteria = {};

    if (formValue.name?.trim()) {
      criteria.name = formValue.name.trim();
    }
    if (formValue.lloydNumber?.trim()) {
      criteria.lloydNumber = formValue.lloydNumber.trim();
    }
    if (formValue.minLength) {
      criteria.minLength = parseFloat(formValue.minLength);
    }
    if (formValue.maxLength) {
      criteria.maxLength = parseFloat(formValue.maxLength);
    }
    if (formValue.category) {
      criteria.category = formValue.category;
    }
    if (formValue.maxDraft) {
      criteria.maxDraft = parseFloat(formValue.maxDraft);
    }

    return criteria;
  }

  isEmptySearch(criteria: VesselSearchCriteria): boolean {
    return Object.keys(criteria).length === 0;
  }

  clearResults(): void {
    this.searchResults = [];
    this.searchPerformed = false;
    this.error = null;
  }

  resetForm(): void {
    this.searchForm.reset();
    this.clearResults();
  }

  navigateToDetail(id: number): void {
    this.router.navigate(['/vessels', id]);
  }

  getSizeCategory(vessel: VesselDto): string {
    if (vessel.length < 100) return 'Petit';
    if (vessel.length < 200) return 'Moyen';
    if (vessel.length < 300) return 'Grand';
    return 'Très Grand';
  }

  getSizeCategoryClass(vessel: VesselDto): string {
    if (vessel.length < 100) return 'size-small';
    if (vessel.length < 200) return 'size-medium';
    if (vessel.length < 300) return 'size-large';
    return 'size-extra-large';
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('fr-FR');
  }

  // Méthodes utilitaires pour l'affichage
  get hasActiveFilters(): boolean {
    const formValue = this.searchForm.value;
    return Object.values(formValue).some(value => value !== '' && value !== null);
  }

  get resultsSummary(): string {
    if (!this.searchPerformed) return '';
    
    const count = this.searchResults.length;
    if (count === 0) return 'Aucun navire trouvé';
    if (count === 1) return '1 navire trouvé';
    return `${count} navires trouvés`;
  }
}