// src/app/features/terminals/components/terminal-detail/terminal-detail.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router, ActivatedRoute } from '@angular/router';
import { forkJoin, Subscription } from 'rxjs';
import { TerminalService } from '../../services/terminal.service';
import { AuthService } from '../../../../auth/services/auth.service';
import { TerminalDto, TerminalStatus } from '../../models/terminal.model';
import { ParcDto } from '../../models/parc.model';
import { QuaiDto } from '../../models/quai.model';
import { QuaiService } from '../../services/quai.service';
import { ParcService } from '../../services/parc.service';
import { PortOption } from '../../models/terminal.model'; // Ajoutez cette import

@Component({
  selector: 'app-terminal-detail',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './terminal-detail.component.html',
  styleUrls: ['./terminal-detail.component.scss']
})
export class TerminalDetailComponent implements OnInit, OnDestroy {
  terminal: TerminalDto | null = null;
  loading = false;
  error: string | null = null;
  terminalId: number | null = null;

  private subscriptions = new Subscription();
  quais: QuaiDto[] = [];
  parcs: ParcDto[] = [];
  ports: PortOption[] = []; // Ajoutez cette propriété pour stocker les ports locaux

  constructor(
    private quaiService: QuaiService,
    private parcService: ParcService,
    public terminalService: TerminalService,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.getTerminalIdFromRoute();
    if (this.terminalId) {
      this.loadTerminal();
    }
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  private getTerminalIdFromRoute(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.terminalId = parseInt(idParam, 10);
      if (isNaN(this.terminalId)) {
        this.error = 'ID de terminal invalide';
        this.terminalId = null;
      }
    } else {
      this.error = 'Aucun ID de terminal fourni';
    }
  }

  private loadTerminal(): void {
    if (!this.terminalId) return;

    this.loading = true;
    this.error = null;

    const loadOperations = {
      terminal: this.terminalService.getTerminalById(this.terminalId),
      quais: this.quaiService.getQuaisByTerminalId(this.terminalId),
      parcs: this.parcService.getParcsByTerminalId(this.terminalId)
    };

    forkJoin(loadOperations).subscribe({
      next: ({ terminal, quais, parcs }) => {
        this.terminal = terminal;
        this.quais = quais;
        this.parcs = parcs;
        this.loading = false;
        console.log('✅ Terminal + quais + parcs chargés:', {
          terminal: terminal.designation,
          port: terminal.portDesignation,
          quais: quais.length,
          parcs: parcs.length
        });
      },
      error: (error) => {
        console.error('❌ Erreur lors du chargement:', error);
        this.error = this.getErrorMessage(error);
        this.loading = false;
      }
    });
  }

  manageQuais(): void {
    this.router.navigate(['/terminals', this.terminalId, 'quais']);
  }

  manageParcs(): void {
    this.router.navigate(['/terminals', this.terminalId, 'parcs']);
  }

  // 🔥 NOUVELLES MÉTHODES pour les statistiques
  getQuaisCount(): number {
    return this.quais.length;
  }

  getParcsCount(): number {
    return this.parcs.length;
  }

  getParcsCountForQuai(quaiId: number): number {
    return this.parcs.filter(parc => parc.quaiId === quaiId).length;
  }

  getTopQuais(limit: number = 3): QuaiDto[] {
    return [...this.quais]
      .sort((a, b) => {
        const parcsA = this.getParcsCountForQuai(a.id);
        const parcsB = this.getParcsCountForQuai(b.id);
        if (parcsA !== parcsB) {
          return parcsB - parcsA;
        }
        return a.designation.localeCompare(b.designation);
      })
      .slice(0, limit);
  }

  getTopParcs(limit: number = 5): ParcDto[] {
    return [...this.parcs]
      .sort((a, b) => a.designation.localeCompare(b.designation))
      .slice(0, limit);
  }

  getQuaiName(quaiId: number): string {
    const quai = this.quais.find(q => q.id === quaiId);
    return quai ? `${quai.designation} (${quai.code})` : 'Quai inconnu';
  }

  private getErrorMessage(error: any): string {
    if (error.status === 404) {
      return 'Terminal non trouvé';
    }
    if (error.status === 403) {
      return 'Vous n\'avez pas l\'autorisation d\'accéder à ce terminal';
    }
    return 'Impossible de charger les informations du terminal';
  }

  // === NAVIGATION ===

  editTerminal(): void {
    if (this.terminal) {
      this.router.navigate(['/terminals', this.terminal.id, 'edit']);
    }
  }

  goBackToList(): void {
    this.router.navigate(['/terminals']);
  }

  deleteTerminal(): void {
    if (!this.terminal) return;

    const confirmation = confirm(
      `Êtes-vous sûr de vouloir supprimer le terminal "${this.terminal.designation}" ?\n\n` +
      'Cette action est irréversible.'
    );

    if (confirmation) {
      this.terminalService.deleteTerminal(this.terminal.id).subscribe({
        next: () => {
          console.log('✅ Terminal supprimé avec succès');
          this.router.navigate(['/terminals']);
        },
        error: (error) => {
          console.error('❌ Erreur lors de la suppression:', error);
          this.error = 'Impossible de supprimer le terminal';
        }
      });
    }
  }

  // === MÉTHODES UTILITAIRES ===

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

  formatDimensions(): string {
    if (!this.terminal) return '';
    return `${this.terminal.longueur}m × ${this.terminal.largeur}m × ${this.terminal.profondeur}m`;
  }

  calculateVolume(): number {
    if (!this.terminal) return 0;
    return this.terminal.longueur * this.terminal.largeur * this.terminal.profondeur;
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

  formatDate(dateString: string): string {
    try {
      const date = new Date(dateString);
      return new Intl.DateTimeFormat('fr-FR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }).format(date);
    } catch {
      return dateString;
    }
  }

  // === AUTORISATIONS ===

  canEditTerminal(): boolean {
    return this.authService.hasRole('ADMINISTRATOR');
  }

  canDeleteTerminal(): boolean {
    return this.authService.hasRole('ADMINISTRATOR');
  }

  // === PROPRIÉTÉS CALCULÉES ===

  get terminalAge(): string {
    if (!this.terminal?.dateCreation) return '';
    
    const creationDate = new Date(this.terminal.dateCreation);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - creationDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 7) {
      return `${diffDays} jour(s)`;
    } else if (diffDays < 30) {
      const weeks = Math.floor(diffDays / 7);
      return `${weeks} semaine(s)`;
    } else if (diffDays < 365) {
      const months = Math.floor(diffDays / 30);
      return `${months} mois`;
    } else {
      const years = Math.floor(diffDays / 365);
      return `${years} an(s)`;
    }
  }

  get isTerminalActive(): boolean {
    return this.terminal?.statut === TerminalStatus.ACTIF;
  }

  get terminalEfficiency(): number {
    if (!this.terminal) return 0;
    
    const volume = this.calculateVolume();
    const efficiency = volume > 0 ? (this.terminal.capaciteMaximale / volume) * 100 : 0;
    return Math.min(efficiency, 100);
  }

  getEfficiencyColor(efficiency: number): string {
    if (efficiency >= 80) return '#10B981'; // Vert
    if (efficiency >= 60) return '#F59E0B'; // Orange
    return '#EF4444'; // Rouge
  }

  // === ACTIONS SECONDAIRES ===

  refreshTerminal(): void {
    this.loadTerminal();
  }

  shareTerminal(): void {
    if (navigator.share && this.terminal) {
      navigator.share({
        title: `Terminal ${this.terminal.designation}`,
        text: `Détails du terminal ${this.terminal.code} - ${this.terminal.designation}`,
        url: window.location.href
      }).catch(err => console.log('Erreur partage:', err));
    } else {
      navigator.clipboard.writeText(window.location.href).then(() => {
        alert('Lien copié dans le presse-papiers');
      });
    }
  }

  printTerminal(): void {
    window.print();
  }

  exportTerminalData(): void {
    if (!this.terminal) return;

    const data = {
      terminal: this.terminal,
      exportDate: new Date().toISOString(),
      exportedBy: this.authService.getCurrentUser()?.username
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { 
      type: 'application/json' 
    });
    
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `terminal-${this.terminal.code}-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    window.URL.revokeObjectURL(url);
  }

  // === NAVIGATION CONTEXTUELLE ===

  viewPortDetails(): void {
    if (this.terminal?.portId) {
      this.router.navigate(['/ports', this.terminal.portId]);
    }
  }

  viewSimilarTerminals(): void {
    if (this.terminal?.cargoTypeCode) {
      this.router.navigate(['/terminals'], {
        queryParams: { cargoType: this.terminal.cargoTypeCode }
      });
    }
  }

  viewTerminalsInSamePort(): void {
    if (this.terminal?.portId) {
      this.router.navigate(['/terminals'], {
        queryParams: { portId: this.terminal.portId }
      });
    }
  }

  // === NOUVELLE MÉTHODE ===
  getPortDisplayName(): string {
    if (!this.terminal) return 'Port non défini';
    
    // 1. Priorité : portDesignation enrichi depuis le backend
    if (this.terminal.portDesignation && this.terminal.portDesignation.trim()) {
      return this.terminal.portDesignation;
    }
    
    // 2. Fallback : objet port complet depuis le backend
    if (this.terminal.port && this.terminal.port.name) {
      return this.terminal.port.name;
    }
    
    // 3. Fallback : recherche dans le cache local par code (si ports est rempli)
    if (this.terminal.portCode && this.ports.length > 0) {
      const port = this.ports.find(p => p.code === this.terminal!.portCode);
      if (port) return port.designation;
      return `Port ${this.terminal.portCode}`;
    }
    
    // 4. Fallback : recherche dans le cache local par ID (si ports est rempli)
    if (this.terminal.portId && this.ports.length > 0) {
      const port = this.ports.find(p => p.id === this.terminal!.portId);
      if (port) return port.designation;
      
      // Mapping par défaut des ports marocains
      const portMapping: { [key: number]: string } = {
        1: 'Port de Casablanca',
        2: 'Port de Tanger Med',
        3: 'Port d\'Agadir',
        4: 'Port d\'Essaouira',
        5: 'Port de Nador',
        6: 'Port de Jorf Lasfar'
      };
      return portMapping[this.terminal.portId] || `Port ID: ${this.terminal.portId}`;
    }
    
    // 5. Dernière option
    return 'Port non défini';
  }
}