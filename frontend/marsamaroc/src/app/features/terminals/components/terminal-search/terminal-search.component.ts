// src/app/features/terminals/components/terminal-search/terminal-search.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { TerminalService } from '../../services/terminal.service';
import { PortService } from '../../../ports/services/port.service';
import { AuthService } from '../../../../auth/services/auth.service';
import { 
  TerminalDto, 
  TerminalStatus,
  TerminalSearchCriteria,
  CargoTypeDto
} from '../../models/terminal.model';

interface PortOption {
  id: number;
  code: string;
  designation: string;
}

@Component({
  selector: 'app-terminal-search',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './terminal-search.component.html',
  styleUrls: ['./terminal-search.component.scss']
})
export class TerminalSearchComponent implements OnInit, OnDestroy {
  searchForm: FormGroup;
  searchResults: TerminalDto[] = [];
  isSearching = false;
  hasSearched = false;
  error: string | null = null;

  // Options pour les filtres
  ports: PortOption[] = [];
  cargoTypes: CargoTypeDto[] = []; // 🔥 Maintenant CargoTypeDto[]
  terminalStatuses = Object.values(TerminalStatus);
  
  loadingPorts = false;
  loadingCargoTypes = false; // 🔥 Nouvel état de chargement

  private subscriptions = new Subscription();

  constructor(
    private fb: FormBuilder,
    public terminalService: TerminalService, // 🔥 PUBLIC pour le template
    private portService: PortService,
    private authService: AuthService,
    private router: Router
  ) {
    this.searchForm = this.createSearchForm();
  }

  ngOnInit(): void {
    this.loadPorts();
    this.loadCargoTypes(); // 🔥 Charger les types de cargo
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  private createSearchForm(): FormGroup {
    return this.fb.group({
      designation: [''],
      portId: [null],
      cargoTypeCode: [null], // 🔥 Reste string
      statut: [null],
      capaciteMin: [null],
      capaciteMax: [null],
      longueurMin: [null],
      longueurMax: [null],
      largeurMin: [null],
      largeurMax: [null],
      profondeurMin: [null],
      profondeurMax: [null]
    });
  }

  private loadPorts(): void {
    this.loadingPorts = true;

    const portsSubscription = this.portService.getAllPorts().subscribe({
      next: (ports) => {
        this.ports = ports.map(port => ({
          id: port.id,
          code: port.code,
          designation: port.designation
        }));
        this.loadingPorts = false;
      },
      error: (error) => {
        console.error('Erreur lors du chargement des ports:', error);
        this.loadingPorts = false;
      }
    });

    this.subscriptions.add(portsSubscription);
  }

  // 🔥 NOUVELLE MÉTHODE pour charger les types de cargo
  private loadCargoTypes(): void {
    this.loadingCargoTypes = true;

    const cargoTypesSubscription = this.terminalService.getAvailableCargoTypes().subscribe({
      next: (cargoTypes) => {
        this.cargoTypes = cargoTypes;
        console.log('✅ Types de cargo chargés pour la recherche:', this.cargoTypes.length);
        this.loadingCargoTypes = false;
      },
      error: (error) => {
        console.error('❌ Erreur lors du chargement des types de cargo:', error);
        this.loadingCargoTypes = false;
        
        // Fallback: types par défaut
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

  // === RECHERCHE ===

  onSearch(): void {
    this.isSearching = true;
    this.error = null;

    const criteria = this.buildSearchCriteria();

    this.terminalService.searchTerminals(criteria).subscribe({
      next: (results) => {
        this.searchResults = results;
        this.hasSearched = true;
        this.isSearching = false;
        console.log('🔍 Résultats de recherche:', results.length);
      },
      error: (error) => {
        console.error('Erreur lors de la recherche:', error);
        this.error = 'Erreur lors de la recherche des terminaux';
        this.isSearching = false;
        this.hasSearched = true;
      }
    });
  }

  private buildSearchCriteria(): TerminalSearchCriteria {
    const formValue = this.searchForm.value;
    const criteria: TerminalSearchCriteria = {};

    if (formValue.designation?.trim()) {
      criteria.designation = formValue.designation.trim();
    }
    if (formValue.portId) {
      criteria.portId = formValue.portId;
    }
    if (formValue.cargoTypeCode) {
      criteria.cargoTypeCode = formValue.cargoTypeCode;
    }
    if (formValue.statut) {
      criteria.statut = formValue.statut;
    }

    return criteria;
  }

  onReset(): void {
    this.searchForm.reset();
    this.searchResults = [];
    this.hasSearched = false;
    this.error = null;
  }

  // === NAVIGATION ===

  viewTerminal(id: number): void {
    this.router.navigate(['/terminals', id]);
  }

  editTerminal(id: number): void {
    this.router.navigate(['/terminals', id, 'edit']);
  }

  goBackToList(): void {
    this.router.navigate(['/terminals']);
  }

  // === MÉTHODES UTILITAIRES ===

  // 🔥 NOUVELLES MÉTHODES pour les types de cargo
  getCargoTypeDisplayName(code: string): string {
    return this.terminalService.getCargoTypeDisplayName(code);
  }

  getCargoTypeIcon(code: string): string {
    return this.terminalService.getCargoTypeIcon(code);
  }

  getStatusDisplayName(status: TerminalStatus): string {
    return this.terminalService.getStatusDisplayName(status);
  }

  getStatusColor(status: TerminalStatus): string {
    return this.terminalService.getStatusColor(status);
  }

  formatCapacity(capacity: number): string {
    if (capacity >= 1000000) {
      return `${(capacity / 1000000).toFixed(1)}M tonnes`;
    } else if (capacity >= 1000) {
      return `${(capacity / 1000).toFixed(1)}K tonnes`;
    }
    return `${capacity} tonnes`;
  }

  formatDimensions(terminal: TerminalDto): string {
    return `${terminal.longueur}m × ${terminal.largeur}m × ${terminal.profondeur}m`;
  }

  // === AUTORISATIONS ===

  canEditTerminal(): boolean {
    return this.authService.hasRole('ADMINISTRATOR');
  }

  // === RECHERCHE RAPIDE ===

  // 🔥 MISE À JOUR des méthodes de recherche rapide
  searchByCargoType(cargoTypeCode: string): void {
    this.searchForm.patchValue({ cargoTypeCode: cargoTypeCode });
    this.onSearch();
  }

  searchByStatus(status: TerminalStatus): void {
    this.searchForm.patchValue({ statut: status });
    this.onSearch();
  }

  searchByPort(portId: number): void {
    this.searchForm.patchValue({ portId: portId });
    this.onSearch();
  }

  // === EXPORT ===

  exportResults(): void {
    if (this.searchResults.length === 0) {
      alert('Aucun résultat à exporter');
      return;
    }

    const csvData = this.searchResults.map(terminal => ({
      Code: terminal.code,
      Designation: terminal.designation,
      Port: terminal.portDesignation,
      TypeCargo: terminal.cargoTypeCode,
      Statut: this.getStatusDisplayName(terminal.statut),
      Capacite: terminal.capaciteMaximale,
      Dimensions: this.formatDimensions(terminal)
    }));

    const headers = Object.keys(csvData[0]).join(',');
    const rows = csvData.map(row => Object.values(row).join(','));
    const csvContent = [headers, ...rows].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `recherche-terminaux-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  }

  // === SUGGESTIONS ===

  get searchSuggestions(): string[] {
    const suggestions: string[] = [];
    
    if (this.searchResults.length === 0 && this.hasSearched) {
      suggestions.push('Essayez d\'élargir vos critères de recherche');
      suggestions.push('Vérifiez l\'orthographe des termes saisis');
      suggestions.push('Utilisez des termes plus généraux');
    }

    return suggestions;
  }

  // === STATISTIQUES DES RÉSULTATS ===

  get resultStats() {
    if (this.searchResults.length === 0) return null;

    const stats = {
      total: this.searchResults.length,
      byStatus: {} as { [key: string]: number },
      byCargoType: {} as { [key: string]: number },
      totalCapacity: 0,
      averageCapacity: 0
    };

    this.searchResults.forEach(terminal => {
      stats.byStatus[terminal.statut] = (stats.byStatus[terminal.statut] || 0) + 1;
      stats.byCargoType[terminal.cargoTypeCode] = (stats.byCargoType[terminal.cargoTypeCode] || 0) + 1;
      stats.totalCapacity += terminal.capaciteMaximale;
    });

    stats.averageCapacity = stats.totalCapacity / stats.total;

    return stats;
  }
}