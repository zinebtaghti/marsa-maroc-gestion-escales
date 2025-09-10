// src/app/features/visite-maritime/components/detail-visite/detail-visite.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { 
  VisiteMaritimeService, 
  VisiteMaritimeDto, 
  StatutVisiteMaritime, 
  TypeVisite,
  ChangeVisiteStatusRequest
} from '../../services/visite-maritime.service';

@Component({
  selector: 'app-detail-visite',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './detail-visite.component.html',
  styleUrls: ['./detail-visite.component.scss']
})
export class DetailVisiteComponent implements OnInit, OnDestroy {
  visite: VisiteMaritimeDto | null = null;
  isLoading = false;
  isUpdating = false;
  errorMessage = '';
  successMessage = '';
  
  // Onglet actuel
  currentTab: 'info' | 'ad' | 'dap' = 'info';
  
  // Enums pour le template
  StatutVisiteMaritime = StatutVisiteMaritime;
  TypeVisite = TypeVisite;
  
  private destroy$ = new Subject<void>();
  private visiteId!: number;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private visiteMaritimeService: VisiteMaritimeService
  ) {}

  ngOnInit(): void {
    this.route.params
      .pipe(takeUntil(this.destroy$))
      .subscribe(params => {
        this.visiteId = +params['id'];
        this.loadVisiteDetails();
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadVisiteDetails(): void {
    this.isLoading = true;
    this.errorMessage = '';
    
    this.visiteMaritimeService.getVisiteMaritimeById(this.visiteId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (visite) => {
          this.visite = visite;
          console.log('✅ Visite chargée:', visite);
          
          // Déterminer l'onglet par défaut selon le statut
          this.setDefaultTab();
        },
        error: (error) => {
          console.error('❌ Erreur chargement visite:', error);
          this.errorMessage = 'Erreur lors du chargement de la visite';
        },
        complete: () => {
          this.isLoading = false;
        }
      });
  }

  private setDefaultTab(): void {
    if (!this.visite) return;
    
    if (this.visite.statut === StatutVisiteMaritime.PREVUE) {
      this.currentTab = this.hasAD() ? 'ad' : 'info';
    } else if (this.visite.statut === StatutVisiteMaritime.VALIDEE || 
               this.visite.statut === StatutVisiteMaritime.ACTIVEE) {
      this.currentTab = this.hasDAP() ? 'dap' : 'ad';
    } else {
      this.currentTab = 'info';
    }
  }

  // === HANDLERS D'ÉVÉNEMENTS ===

  onTabClick(tab: 'info' | 'ad' | 'dap'): void {
    this.currentTab = tab;
  }

  onAjouterDAP(): void {
    this.router.navigate(['/visite-maritime/ajouter-dap', this.visiteId]);
  }

  onSupprimerAD(): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer l\'AD ? Cette action est irréversible.')) {
      this.supprimerAD();
    }
  }

  onSupprimerDAP(): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer le DAP ? Le statut de la visite redeviendra "Prévue".')) {
      this.supprimerDAP();
    }
  }

  onAnnulerVisite(): void {
    const motif = prompt('Motif d\'annulation (optionnel):');
    if (motif !== null) { // null si annulé, string vide si OK sans motif
      this.annulerVisite(motif);
    }
  }

  onActiverVisite(): void {
    this.changerStatut(StatutVisiteMaritime.ACTIVEE);
  }

  onDesactiverVisite(): void {
    this.changerStatut(StatutVisiteMaritime.VALIDEE);
  }

  onCloturerVisite(): void {
    const motif = prompt('Motif de clôture (optionnel):');
    if (motif !== null) {
      this.changerStatut(StatutVisiteMaritime.CLOTUREE, motif);
    }
  }

  // === ACTIONS BACKEND ===

  private supprimerAD(): void {
    this.isUpdating = true;
    this.errorMessage = '';
    
    this.visiteMaritimeService.deleteAD(this.visiteId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (visiteUpdated) => {
          this.visite = visiteUpdated;
          this.successMessage = 'AD supprimé avec succès';
          this.currentTab = 'info';
          setTimeout(() => this.successMessage = '', 3000);
        },
        error: (error) => {
          console.error('❌ Erreur suppression AD:', error);
          this.errorMessage = 'Erreur lors de la suppression de l\'AD';
        },
        complete: () => {
          this.isUpdating = false;
        }
      });
  }

  private supprimerDAP(): void {
    this.isUpdating = true;
    this.errorMessage = '';
    
    this.visiteMaritimeService.deleteDAP(this.visiteId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (visiteUpdated) => {
          this.visite = visiteUpdated;
          this.successMessage = 'DAP supprimé avec succès';
          this.currentTab = 'ad';
          setTimeout(() => this.successMessage = '', 3000);
        },
        error: (error) => {
          console.error('❌ Erreur suppression DAP:', error);
          this.errorMessage = 'Erreur lors de la suppression du DAP';
        },
        complete: () => {
          this.isUpdating = false;
        }
      });
  }

  private annulerVisite(motif: string): void {
    this.isUpdating = true;
    this.errorMessage = '';
    
    this.visiteMaritimeService.annulerVisite(this.visiteId, motif)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (visiteUpdated) => {
          this.visite = visiteUpdated;
          this.successMessage = 'Visite annulée avec succès';
          setTimeout(() => this.successMessage = '', 3000);
        },
        error: (error) => {
          console.error('❌ Erreur annulation visite:', error);
          this.errorMessage = 'Erreur lors de l\'annulation de la visite';
        },
        complete: () => {
          this.isUpdating = false;
        }
      });
  }

  private changerStatut(nouveauStatut: StatutVisiteMaritime, motif?: string): void {
    this.isUpdating = true;
    this.errorMessage = '';
    
    const request: ChangeVisiteStatusRequest = {
      nouveauStatut,
      motif
    };
    
    this.visiteMaritimeService.changeStatus(this.visiteId, request)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (visiteUpdated) => {
          this.visite = visiteUpdated;
          this.successMessage = `Statut changé vers "${this.getStatutDisplayName(nouveauStatut)}" avec succès`;
          setTimeout(() => this.successMessage = '', 3000);
        },
        error: (error) => {
          console.error('❌ Erreur changement statut:', error);
          this.errorMessage = 'Erreur lors du changement de statut';
        },
        complete: () => {
          this.isUpdating = false;
        }
      });
  }

  // === GETTERS POUR LE TEMPLATE ===

  get isVisiteLoaded(): boolean {
    return !!this.visite;
  }

  hasAD(): boolean {
    return !!this.visite?.ad;
  }

  hasDAP(): boolean {
    return !!this.visite?.dap;
  }

  isComplete(): boolean {
    return this.hasAD() && this.hasDAP();
  }

  canModify(): boolean {
    if (!this.visite) return false;
    return this.visiteMaritimeService.canModifyVisite(this.visite);
  }

  canActivate(): boolean {
    if (!this.visite) return false;
    return this.visiteMaritimeService.canActivateVisite(this.visite);
  }

  canClose(): boolean {
    if (!this.visite) return false;
    return this.visiteMaritimeService.canCloseVisite(this.visite);
  }

  isStatusPrevue(): boolean {
    return this.visite?.statut === StatutVisiteMaritime.PREVUE;
  }

  isStatusValidee(): boolean {
    return this.visite?.statut === StatutVisiteMaritime.VALIDEE;
  }

  isStatusActivee(): boolean {
    return this.visite?.statut === StatutVisiteMaritime.ACTIVEE;
  }

  // Affichage des onglets selon le statut
  shouldShowADTab(): boolean {
    if (!this.visite) return false;
    
    // Toujours montrer l'onglet AD s'il existe
    return this.hasAD();
  }

  shouldShowDAPTab(): boolean {
    if (!this.visite) return false;
    
    // Montrer l'onglet DAP s'il existe OU si le statut permet de l'ajouter
    return this.hasDAP() || this.isStatusValidee() || this.isStatusActivee();
  }

  isDAPTabDisabled(): boolean {
    return !this.hasDAP() && this.isStatusPrevue();
  }

  // === MÉTHODES UTILITAIRES POUR L'AFFICHAGE ===

  getStatutDisplayName(statut?: StatutVisiteMaritime): string {
    if (!statut) return '';
    return this.visiteMaritimeService.getStatutDisplayName(statut);
  }

  getStatutColor(statut?: StatutVisiteMaritime): string {
    if (!statut) return '#6B7280';
    return this.visiteMaritimeService.getStatutColor(statut);
  }

  getTypeVisiteDisplayName(type?: TypeVisite): string {
    if (!type) return '';
    return this.visiteMaritimeService.getTypeVisiteDisplayName(type);
  }

  getTypeVisiteIcon(type?: TypeVisite): string {
    if (!type) return '';
    return type === TypeVisite.IMPORT ? '' : '';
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

  formatDateShort(dateString?: string): string {
    if (!dateString) return '—';
    
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  getNavireDisplayName(): string {
    if (this.visite?.navire) {
      return `${this.visite.navire.nom} (${this.visite.navire.numeroLloyd})`;
    }
    return 'Navire non défini';
  }

  getAgentDisplayName(): string {
    if (this.visite?.agentMaritime) {
      return this.visite.agentMaritime.raisonSociale;
    }
    return 'Agent non défini';
  }

  getTerminalDisplayName(): string {
    if (this.visite?.terminal) {
      return `${this.visite.terminal.designation} (${this.visite.terminal.code})`;
    }
    return 'Terminal non défini';
  }

  getPortDisplayName(isChargement: boolean): string {
    const port = isChargement ? 
      (this.visite?.ad?.portChargement || this.visite?.dap?.portChargement) :
      (this.visite?.ad?.portDechargement || this.visite?.dap?.portDechargement);
      
    if (port) {
      return `${port.designation} (${port.code})`;
    }
    return 'Port non défini';
  }

  getDureePreyue(): string {
    if (!this.visite?.dateEta || !this.visite?.dateEtd) {
      return 'Non calculable';
    }
    
    const eta = new Date(this.visite.dateEta);
    const etd = new Date(this.visite.dateEtd);
    const diffMs = etd.getTime() - eta.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    if (diffHours > 0) {
      return `${diffHours}h${diffMinutes > 0 ? ` ${diffMinutes}min` : ''}`;
    } else {
      return `${diffMinutes}min`;
    }
  }

  getVisiteStatusIcon(): string {
    if (!this.visite) return '❓';
    
    switch (this.visite.statut) {
      case StatutVisiteMaritime.PREVUE: return '';
      case StatutVisiteMaritime.VALIDEE: return '';
      case StatutVisiteMaritime.ACTIVEE: return '';
      case StatutVisiteMaritime.CLOTUREE: return '';
      case StatutVisiteMaritime.ANNULEE: return '';
      default: return '❓';
    }
  }

  // === NAVIGATION ===

  goBack(): void {
    this.router.navigate(['/visite-maritime/consulter']);
  }

 goToEditDAP(): void {
  if (!this.visite || !this.visite.dap) {
    this.errorMessage = 'Impossible de modifier le DAP : DAP non trouvé';
    setTimeout(() => this.errorMessage = '', 3000);
    return;
  }
  
  console.log('🔧 Navigation vers modification DAP pour la visite:', this.visiteId);
  console.log('🔧 DAP ID:', this.visite.dap.id);
  
  // ✅ CORRECTION: Navigation avec queryParams pour indiquer le mode modification
  this.router.navigate(['/visite-maritime/ajouter-dap', this.visiteId], {
    queryParams: { 
      mode: 'modification',
      dapId: this.visite.dap.id 
    }
  });
}

// ✅ GARDER la méthode goToEditAD() aussi pour cohérence
goToEditAD(): void {
  if (!this.visite || !this.visite.ad) {
    this.errorMessage = 'Impossible de modifier l\'AD : AD non trouvé';
    setTimeout(() => this.errorMessage = '', 3000);
    return;
  }
  
  console.log('🔧 Navigation vers modification AD pour la visite:', this.visiteId);
  console.log('🔧 AD ID:', this.visite.ad.id);
  
  // ✅ Navigation vers le composant de création d'AD en mode modification
  this.router.navigate(['/visite-maritime/creer-ad'], {
    queryParams: { 
      mode: 'modification',
      visiteId: this.visiteId,
      adId: this.visite.ad.id
    }
  });
}

  // === HELPERS ===

  isCurrentTabActive(tab: 'info' | 'ad' | 'dap'): boolean {
    return this.currentTab === tab;
  }

  getTabClass(tab: 'info' | 'ad' | 'dap'): string {
    let classes = 'tab-button';
    
    if (this.isCurrentTabActive(tab)) {
      classes += ' active';
    }
    
    if (tab === 'dap' && this.isDAPTabDisabled()) {
      classes += ' disabled';
    }
    
    return classes;
  }

  getCompletionPercentage(): number {
    if (!this.visite) return 0;
    
    let completion = 33; // Base: visite créée
    
    if (this.hasAD()) completion += 33;
    if (this.hasDAP()) completion += 34;
    
    return completion;
  }
}