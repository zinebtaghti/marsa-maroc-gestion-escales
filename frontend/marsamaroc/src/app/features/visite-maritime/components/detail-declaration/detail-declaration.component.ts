// src/app/features/visite-maritime/components/detail-declaration/detail-declaration.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { VisiteMaritimeService, VisiteMaritimeDto } from '../../services/visite-maritime.service';
import {
  DeclarationMarchandiseService
} from '../../services/declaration-marchandise.service';
import {  
  DeclarationMarchandiseDto,
  ConnaissementDto,
  ConteneurDto,
  RoRoDto,
  DiversDto,
  TypeContenant,
  DeclarationMarchandiseUtils
} from '../../models/declaration-marchandise.model';

@Component({
  selector: 'app-detail-declaration',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './detail-declaration.component.html',
  styleUrls: ['./detail-declaration.component.scss']
})
export class DetailDeclarationComponent implements OnInit, OnDestroy {
  visiteMaritimeId!: number;
  visite?: VisiteMaritimeDto;
  declaration?: DeclarationMarchandiseDto;
  
  isLoading = false;
  errorMessage = '';
  
  // Onglet actif
  activeTab: 'connaissements' | 'conteneurs' | 'roros' | 'divers' = 'connaissements';
  
  // Enums pour le template
  TypeContenant = TypeContenant;
  
  // Utilitaires
  utils = DeclarationMarchandiseUtils;

  private destroy$ = new Subject<void>();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private visiteMaritimeService: VisiteMaritimeService,
    private declarationService: DeclarationMarchandiseService
  ) {}

  ngOnInit(): void {
    this.route.params.pipe(takeUntil(this.destroy$)).subscribe(params => {
      this.visiteMaritimeId = +params['visiteId'];
      if (this.visiteMaritimeId) {
        this.loadDeclarationData();
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadDeclarationData(): void {
    this.isLoading = true;
    this.errorMessage = '';
    
    // Charger les informations de la visite maritime
    this.visiteMaritimeService.getVisiteMaritimeById(this.visiteMaritimeId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (visite) => {
          this.visite = visite;
          console.log('✅ Visite maritime chargée:', visite);
          
          // Charger la déclaration marchandise
          this.loadDeclaration();
        },
        error: (error) => {
          console.error('❌ Erreur chargement visite:', error);
          this.errorMessage = 'Visite maritime non trouvée';
          this.isLoading = false;
        }
      });
  }

  private loadDeclaration(): void {
    this.declarationService.getDeclarationCompleteByVisiteMaritimeId(this.visiteMaritimeId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (declaration) => {
          this.declaration = declaration;
          console.log('✅ DETAIL-DECLARATION - Déclaration chargée:', declaration);
          
          // 🔍 DEBUG SPÉCIFIQUE POUR DIVERS
          console.log('🔍 DETAIL-DECLARATION - Debug Divers:');
          console.log('  - totalDivers:', declaration.totalDivers);
          console.log('  - connaissementsDivers:', declaration.connaissementsDivers);
          console.log('  - connaissementsDivers.length:', declaration.connaissementsDivers?.length);
          
          this.determineDefaultTab();
        },
        error: (error) => {
          console.error('❌ Erreur chargement déclaration:', error);
          this.errorMessage = 'Déclaration marchandise non trouvée';
        },
        complete: () => {
          this.isLoading = false;
        }
      });
  }

  private determineDefaultTab(): void {
    if (!this.declaration) return;
    
    // Choisir l'onglet avec le plus d'éléments
    if (this.declaration.totalConnaissements > 0) {
      this.activeTab = 'connaissements';
    } else if (this.declaration.totalConteneurs > 0) {
      this.activeTab = 'conteneurs';
    } else if (this.declaration.totalRoRos > 0) {
      this.activeTab = 'roros';
    } else if (this.declaration.totalDivers > 0) {
      this.activeTab = 'divers';
    }
  }

  // === GESTION DES ONGLETS ===

  setActiveTab(tab: 'connaissements' | 'conteneurs' | 'roros' | 'divers'): void {
    this.activeTab = tab;
    console.log('🎯 DETAIL-DECLARATION - Onglet activé:', tab);
    
    if (tab === 'divers') {
      console.log('🔍 DETAIL-DECLARATION - Données Divers:');
      console.log('  - hasTabContent("divers"):', this.hasTabContent('divers'));
      console.log('  - getTabCount("divers"):', this.getTabCount('divers'));
      console.log('  - getAllDivers():', this.getAllDivers());
      console.log('  - getConnaissementsByType(DIVERS):', this.getConnaissementsByType(TypeContenant.DIVERS));
    }
  }

  // === MÉTHODES DE NAVIGATION VERS LES PAGES DE GESTION ===

  navigateToGestionConnaissement(): void {
    this.router.navigate(['/visite-maritime/declaration', this.visiteMaritimeId, 'connaissement']);
  }

  navigateToGestionConteneur(): void {
    this.router.navigate(['/visite-maritime/declaration', this.visiteMaritimeId, 'conteneur']);
  }

  navigateToGestionRoRo(): void {
    this.router.navigate(['/visite-maritime/declaration', this.visiteMaritimeId, 'roro']);
  }

  navigateToGestionDivers(): void {
    this.router.navigate(['/visite-maritime/declaration', this.visiteMaritimeId, 'divers']);
  }

  // === MÉTHODES POUR AFFICHAGE DÉTAILLÉ ===

  viewConteneurDetails(conteneur: ConteneurDto): void {
    console.log('Affichage détails conteneur:', conteneur);
    this.router.navigate(['/visite-maritime/declaration', this.visiteMaritimeId, 'conteneur'], {
      queryParams: { view: conteneur.id }
    });
  }

  viewRoRoDetails(roro: RoRoDto): void {
    console.log('Affichage détails RoRo:', roro);
    this.router.navigate(['/visite-maritime/declaration', this.visiteMaritimeId, 'roro'], {
      queryParams: { view: roro.id }
    });
  }

  viewDiversDetails(divers: DiversDto): void {
    console.log('Affichage détails divers:', divers);
    this.router.navigate(['/visite-maritime/declaration', this.visiteMaritimeId, 'divers'], {
      queryParams: { view: divers.id }
    });
  }

  // === ACTIONS CRUD ===

  editConnaissement(connaissement: ConnaissementDto): void {
    // Pour l'instant, rediriger vers la page de gestion
    this.router.navigate(['/visite-maritime/declaration', this.visiteMaritimeId, 'connaissement'], {
      queryParams: { edit: connaissement.id }
    });
  }

  deleteConnaissement(connaissement: ConnaissementDto): void {
    if (confirm(`Êtes-vous sûr de vouloir supprimer le connaissement ${connaissement.numeroConnaissement} ?`)) {
      this.declarationService.deleteConnaissement(connaissement.id)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            console.log('✅ Connaissement supprimé');
            this.loadDeclaration(); // Recharger les données
          },
          error: (error) => {
            console.error('❌ Erreur suppression connaissement:', error);
            alert('Erreur lors de la suppression du connaissement');
          }
        });
    }
  }

  editConteneur(conteneur: ConteneurDto): void {
    this.router.navigate(['/visite-maritime/declaration', this.visiteMaritimeId, 'conteneur'], {
      queryParams: { edit: conteneur.id }
    });
  }

  deleteConteneur(conteneur: ConteneurDto): void {
    if (confirm(`Êtes-vous sûr de vouloir supprimer le conteneur ${conteneur.numeroConteneur} ?`)) {
      this.declarationService.deleteConteneur(conteneur.id)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            console.log('✅ Conteneur supprimé');
            this.loadDeclaration();
          },
          error: (error) => {
            console.error('❌ Erreur suppression conteneur:', error);
            alert('Erreur lors de la suppression du conteneur');
          }
        });
    }
  }

  editRoRo(roro: RoRoDto): void {
    this.router.navigate(['/visite-maritime/declaration', this.visiteMaritimeId, 'roro'], {
      queryParams: { edit: roro.id }
    });
  }

  deleteRoRo(roro: RoRoDto): void {
    if (confirm(`Êtes-vous sûr de vouloir supprimer le RoRo ${roro.numeroVNM} ?`)) {
      this.declarationService.deleteRoRo(roro.id)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            console.log('✅ RoRo supprimé');
            this.loadDeclaration();
          },
          error: (error) => {
            console.error('❌ Erreur suppression RoRo:', error);
            alert('Erreur lors de la suppression du RoRo');
          }
        });
    }
  }

  editDivers(divers: DiversDto): void {
    this.router.navigate(['/visite-maritime/declaration', this.visiteMaritimeId, 'divers'], {
      queryParams: { edit: divers.id }
    });
  }

  deleteDivers(divers: DiversDto): void {
    if (confirm(`Êtes-vous sûr de vouloir supprimer la marchandise diverse ${divers.codeMarchandise} ?`)) {
      this.declarationService.deleteDivers(divers.id)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            console.log('✅ Divers supprimé');
            this.loadDeclaration();
          },
          error: (error) => {
            console.error('❌ Erreur suppression divers:', error);
            alert('Erreur lors de la suppression de la marchandise diverse');
          }
        });
    }
  }

  // === MÉTHODES UTILITAIRES POUR L'AFFICHAGE ===

  getVisiteTitle(): string {
    if (!this.visite) return 'Déclaration Marchandise';
    return `Déclaration Marchandise - Visite ${this.visite.numeroVisite}`;
  }

  getVisiteSubtitle(): string {
    if (!this.visite) return '';
    
    const navire = this.visite.navire ? this.visite.navire.nom : 'Navire non défini';
    const agent = this.visite.agentMaritime ? this.visite.agentMaritime.raisonSociale : 'Agent non défini';
    
    return `${navire} - ${agent}`;
  }

  getTypeVisiteIcon(): string {
    if (!this.visite) return '⚓';
    return this.visite.typeVisite === 'IMPORT' ? '' : '';
  }

  getTypeVisiteLabel(): string {
    if (!this.visite) return 'N/A';
    return this.visiteMaritimeService.getTypeVisiteDisplayName(this.visite.typeVisite);
  }

  getStatutColor(): string {
    if (!this.visite) return '#6B7280';
    return this.visiteMaritimeService.getStatutColor(this.visite.statut);
  }

  getStatutLabel(): string {
    if (!this.visite) return 'N/A';
    return this.visiteMaritimeService.getStatutDisplayName(this.visite.statut);
  }

  getPortsSummary(): string {
    if (!this.declaration) return 'Ports non définis';
    return this.declarationService.getPortsSummary(
      this.declaration.portProvenance,
      this.declaration.portDestination
    );
  }

  formatDate(dateString: string | Date): string {
    if (!dateString) return 'N/A';
    const date = typeof dateString === 'string' ? new Date(dateString) : dateString;
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  // === MÉTHODES POUR LES ONGLETS ===

  getTabClass(tab: string): string {
    return this.activeTab === tab ? 'tab-button active' : 'tab-button';
  }

  getTabCount(tab: 'connaissements' | 'conteneurs' | 'roros' | 'divers'): number {
    if (!this.declaration) return 0;
    
    switch (tab) {
      case 'connaissements':
        return this.declaration.totalConnaissements;
      case 'conteneurs':
        return this.declaration.totalConteneurs;
      case 'roros':
        return this.declaration.totalRoRos;
      case 'divers':
        return this.declaration.totalDivers;
      default:
        return 0;
    }
  }

  hasTabContent(tab: 'connaissements' | 'conteneurs' | 'roros' | 'divers'): boolean {
    return this.getTabCount(tab) > 0;
  }

  // === MÉTHODES POUR L'AFFICHAGE DES ÉLÉMENTS ===

  getTypeContenantIcon(type: TypeContenant): string {
    return this.declarationService.getTypeContenantIcon(type);
  }

  getTypeContenantColor(type: TypeContenant): string {
    return this.declarationService.getTypeContenantColor(type);
  }

  getTypeContenantLabel(type: TypeContenant): string {
    return this.declarationService.getTypeContenantDisplayName(type);
  }

  getQuantiteDisplay(connaissement: ConnaissementDto): string {
    const valeur = this.utils.getValeurSelonType(connaissement);
    const unite = this.utils.getUniteSelonType(connaissement.typeContenant);
    
    if (valeur === null || valeur === undefined) {
      return 'N/A';
    }
    
    return `${valeur} ${unite}`;
  }

  getConteneurPoidsNet(conteneur: ConteneurDto): string {
    const poidsNet = this.utils.calculatePoidsNet(conteneur);
    return poidsNet ? `${poidsNet} T` : 'N/A';
  }

  getQuodISOLabel(conteneur: ConteneurDto): string {
    return this.declarationService.getQuodISODisplayName(conteneur.quodISO);
  }

  getEtatChargementLabel(conteneur: ConteneurDto): string {
    return this.declarationService.getEtatChargementDisplayName(conteneur.etatChargement);
  }

  getVehiculeDescription(roro: RoRoDto): string {
    return this.utils.getVehiculeDescription(roro);
  }

  getNatureMarchandiseLabel(divers: DiversDto): string {
    return this.declarationService.getNatureMarchandiseDisplayName(divers.natureMarchandise);
  }

  getNatureMarchandiseColor(divers: DiversDto): string {
    return this.declarationService.getNatureMarchandiseColor(divers.natureMarchandise);
  }

  getNatureMarchandiseIcon(divers: DiversDto): string {
    return this.declarationService.getNatureMarchandiseIcon(divers.natureMarchandise);
  }

  // === MÉTHODES DE VALIDATION ===

  canEdit(): boolean {
    if (!this.visite) return false;
    return this.visiteMaritimeService.canModifyVisite(this.visite);
  }

  canAddElements(): boolean {
    return this.canEdit() && !!this.declaration;
  }

  // === MÉTHODES DE NAVIGATION ===

  goBack(): void {
    this.router.navigate(['/visite-maritime/declaration']);
  }

  goToVisite(): void {
    this.router.navigate(['/visite-maritime/consulter', this.visiteMaritimeId]);
  }

  // === MÉTHODES D'EXPORT/IMPRESSION ===

  exportDeclaration(): void {
    console.log('🔄 Export de la déclaration en cours...');
    // TODO: Implémenter l'export
    alert('Fonctionnalité d\'export en cours de développement');
  }

  printDeclaration(): void {
    window.print();
  }

  // === MÉTHODES DE STATISTIQUES ===

  getTotalPoids(): number {
    if (!this.declaration) return 0;
    
    let total = 0;
    
    // Poids des conteneurs (poids brut)
    this.declaration.connaissementsConteneur.forEach(conn => {
      conn.conteneurs?.forEach(conteneur => {
        if (conteneur.poidsBrut) {
          total += conteneur.poidsBrut;
        }
      });
    });
    
    // Poids des RoRo
    this.declaration.connaissementsRoRo.forEach(conn => {
      conn.roRos?.forEach(roro => {
        if (roro.poids) {
          total += roro.poids;
        }
      });
    });
    
    // Poids des divers
    this.declaration.connaissementsDivers.forEach(conn => {
      conn.divers?.forEach(divers => {
        if (divers.poids) {
          total += divers.poids;
        }
      });
    });
    
    return total;
  }

  getTotalVolume(): number {
    if (!this.declaration) return 0;
    
    let total = 0;
    
    // Volume des marchandises diverses
    this.declaration.connaissementsDivers.forEach(conn => {
      conn.divers?.forEach(divers => {
        if (divers.volume) {
          total += divers.volume;
        }
      });
    });
    
    return total;
  }

  getTotalTonnage(): number {
    if (!this.declaration) return 0;
    
    let total = 0;
    
    // Tonnage des conteneurs
    this.declaration.connaissementsConteneur.forEach(conn => {
      conn.conteneurs?.forEach(conteneur => {
        if (conteneur.tonnage) {
          total += conteneur.tonnage;
        }
      });
    });
    
    return total;
  }

  getTotalUnites(): number {
    if (!this.declaration) return 0;
    
    let total = 0;
    
    // Unités des RoRo
    this.declaration.connaissementsRoRo.forEach(conn => {
      conn.roRos?.forEach(roro => {
        if (roro.nombreUnite) {
          total += roro.nombreUnite;
        }
      });
    });
    
    return total;
  }

  // === MÉTHODES DE FILTRAGE ===

  getConnaissementsByType(type: TypeContenant): ConnaissementDto[] {
    if (!this.declaration) return [];
    
    switch (type) {
      case TypeContenant.CONTENEUR:
        return this.declaration.connaissementsConteneur;
      case TypeContenant.RORO:
        return this.declaration.connaissementsRoRo;
      case TypeContenant.DIVERS:
        return this.declaration.connaissementsDivers;
      default:
        return [];
    }
  }

  getAllConteneurs(): ConteneurDto[] {
    if (!this.declaration) return [];
    
    const conteneurs: ConteneurDto[] = [];
    this.declaration.connaissementsConteneur.forEach(conn => {
      if (conn.conteneurs) {
        conteneurs.push(...conn.conteneurs);
      }
    });
    
    return conteneurs;
  }

  getAllRoRos(): RoRoDto[] {
    if (!this.declaration) return [];
    
    const roros: RoRoDto[] = [];
    this.declaration.connaissementsRoRo.forEach(conn => {
      if (conn.roRos) {
        roros.push(...conn.roRos);
      }
    });
    
    return roros;
  }

  getAllDivers(): DiversDto[] {
    if (!this.declaration) return [];
    
    const divers: DiversDto[] = [];
    this.declaration.connaissementsDivers.forEach(conn => {
      if (conn.divers) {
        divers.push(...conn.divers);
      }
    });
    
    return divers;
  }

  // === TRACKBY FUNCTIONS ===

  trackByConnaissement(index: number, item: ConnaissementDto): number {
    return item.id;
  }

  trackByConteneur(index: number, item: ConteneurDto): number {
    return item.id;
  }

  trackByRoRo(index: number, item: RoRoDto): number {
    return item.id;
  }

  trackByDivers(index: number, item: DiversDto): number {
    return item.id;
  }

  // === MÉTHODES DE VALIDATION DES DONNÉES ===

  hasInvalidElements(): boolean {
    if (!this.declaration) return false;
    
    // Vérifier les conteneurs avec numéros invalides
    const conteneurs = this.getAllConteneurs();
    const invalidConteneurs = conteneurs.filter(c => 
      !this.utils.isValidNumeroConteneur(c.numeroConteneur)
    );
    
    return invalidConteneurs.length > 0;
  }

  getValidationErrors(): string[] {
    const errors: string[] = [];
    
    if (!this.declaration) return errors;
    
    // Vérifier les conteneurs
    const conteneurs = this.getAllConteneurs();
    conteneurs.forEach(conteneur => {
      if (!this.utils.isValidNumeroConteneur(conteneur.numeroConteneur)) {
        errors.push(`Conteneur ${conteneur.numeroConteneur}: format de numéro invalide`);
      }
    });
    
    return errors;
  }
}