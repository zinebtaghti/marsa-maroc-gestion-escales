// src/app/features/terminals/components/parc-management/parc-management.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subscription, forkJoin } from 'rxjs';

import { ParcService } from '../../services/parc.service';
import { QuaiService } from '../../services/quai.service';
import { TerminalService } from '../../services/terminal.service';
import { AuthService } from '../../../../auth/services/auth.service';

import { CreateParcRequest, UpdateParcRequest } from '../../models/terminal.model';
import { ParcDto} from '../../models/parc.model';
import { QuaiDto } from '../../models/quai.model';
import { TerminalDto } from '../../models/terminal.model';

@Component({
  selector: 'app-parc-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, FormsModule],
  templateUrl: './parc-management.component.html',
  styleUrls: ['./parc-management.component.scss']
})
export class ParcManagementComponent implements OnInit, OnDestroy {
  // Properties
  terminal: TerminalDto | null = null;
  quais: QuaiDto[] = [];
  parcs: ParcDto[] = [];
  filteredParcs: ParcDto[] = [];
  terminalId: number = 0;
  loading = false;
  error: string | null = null;

  // Modal state
  showModal = false;
  isEditMode = false;
  isSubmitting = false;
  selectedParc: ParcDto | null = null;

  // Form
  parcForm: FormGroup;

  // Filters
  searchTerm = '';
  selectedQuaiId: number | null = null;
  
  // Permissions
  canCreate = false;
  canEdit = false;
  canDelete = false;

  private subscriptions = new Subscription();

  constructor(
    private fb: FormBuilder,
    private parcService: ParcService,
    private quaiService: QuaiService,
    private terminalService: TerminalService,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.parcForm = this.createForm();
  }

  ngOnInit(): void {
    this.getTerminalIdFromRoute();
    this.checkPermissions();
    this.getQuaiIdFromQuery();
    if (this.terminalId) {
      this.loadData();
    }
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

private createForm(): FormGroup {
  return this.fb.group({
    // ✅ CORRECTION: Pattern pour exactement 3 caractères après P
    code: ['', [
      Validators.required, 
      Validators.pattern(/^[A-Z0-9]{3}$/)  // 3 caractères alphanumériques majuscules
    ]],
    designation: ['', [
      Validators.required, 
      Validators.minLength(3), 
      Validators.maxLength(100)
    ]],
    quaiId: [null, [Validators.required]]
  });
}

// ✅ AJOUTEZ cette méthode pour générer des codes à 3 caractères
private generateAndSetNextParcCode(): void {
  const selectedQuaiId = this.parcForm.value.quaiId;
  if (!selectedQuaiId) return;

  const existingCodes = this.parcs
    .filter(p => p.quaiId === selectedQuaiId)
    .map(p => p.code);
  
  // ✅ Génération de codes à 3 caractères : P01, P02, P03, etc.
  let counter = 1;
  let nextCode: string;
  
  do {
    nextCode = `P${counter.toString().padStart(2, '0')}`; // P01, P02, P03...
    counter++;
  } while (existingCodes.includes(nextCode) && counter <= 99);
  
  // Si on dépasse 99, utiliser des lettres : PA1, PA2, etc.
  if (counter > 99) {
    let letterIndex = 0;
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    do {
      const letter = letters[Math.floor(letterIndex / 10)];
      const number = letterIndex % 10;
      nextCode = `P${letter}${number}`;
      letterIndex++;
    } while (existingCodes.includes(nextCode) && letterIndex < 260);
  }
  
  this.parcForm.patchValue({ code: nextCode });
}

  private getTerminalIdFromRoute(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.terminalId = parseInt(idParam, 10);
      if (isNaN(this.terminalId)) {
        this.error = 'ID de terminal invalide';
        this.terminalId = 0;
      }
    } else {
      this.error = 'Aucun ID de terminal fourni';
    }
  }

  private getQuaiIdFromQuery(): void {
    const quaiIdParam = this.route.snapshot.queryParamMap.get('quaiId');
    if (quaiIdParam) {
      this.selectedQuaiId = parseInt(quaiIdParam, 10);
    }
  }

  private checkPermissions(): void {
    this.canCreate = this.authService.hasRole('OPERATOR');
    this.canEdit = this.authService.hasRole('OPERATOR');
    this.canDelete = this.authService.hasRole('OPERATOR');
  }

 public loadData(): void {
  this.loading = true;
  this.error = null;

  const loadOperations = {
    terminal: this.terminalService.getTerminalById(this.terminalId),
    quais: this.quaiService.getQuaisByTerminalId(this.terminalId),
    parcs: this.parcService.getParcsByTerminalId(this.terminalId)
  };

  const subscription = forkJoin(loadOperations).subscribe({
    next: ({ terminal, quais, parcs }) => {
      this.terminal = terminal;
      this.quais = quais;
      this.parcs = parcs;
      this.applyFilters();
      this.loading = false;
    },
    error: (error) => {
      console.error('❌ Erreur lors du chargement:', error);
      this.error = this.getErrorMessage(error);
      this.loading = false;
    }
  });

  this.subscriptions.add(subscription);
}

  private getErrorMessage(error: any): string {
    if (error.status === 404) {
      return 'Terminal non trouvé';
    }
    if (error.status === 403) {
      return 'Vous n\'avez pas l\'autorisation d\'accéder à ces données';
    }
    return 'Impossible de charger les données';
  }

  // === FILTRAGE ===

  applyFilters(): void {
    let filtered = [...this.parcs];

    // Filtrage par recherche textuelle
    if (this.searchTerm.trim()) {
      const term = this.searchTerm.toLowerCase();
      filtered = filtered.filter(parc =>
        parc.code.toLowerCase().includes(term) ||
        parc.designation.toLowerCase().includes(term)
      );
    }

    // Filtrage par quai sélectionné
    if (this.selectedQuaiId) {
      filtered = filtered.filter(parc => parc.quaiId === this.selectedQuaiId);
    }

    this.filteredParcs = filtered;
  }

  onSearchChange(): void {
    this.applyFilters();
  }

  onQuaiFilterChange(): void {
    this.applyFilters();
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.selectedQuaiId = null;
    this.applyFilters();
  }

  // === ACTIONS MODAL ===

  openCreateModal(): void {
    if (!this.canCreate) {
      alert('Vous n\'avez pas les permissions nécessaires');
      return;
    }

    if (this.quais.length === 0) {
      alert('Aucun quai disponible. Veuillez d\'abord créer des quais.');
      return;
    }

    this.isEditMode = false;
    this.selectedParc = null;
    this.parcForm.reset();
    
    // Sélectionner automatiquement le quai si filtré
    if (this.selectedQuaiId) {
      this.parcForm.patchValue({ quaiId: this.selectedQuaiId });
    } else if (this.quais.length === 1) {
      this.parcForm.patchValue({ quaiId: this.quais[0].id });
    }
    
    // Générer automatiquement le prochain code
    this.generateAndSetNextParcCode();
    
    this.showModal = true;
  }

  editParc(parc: ParcDto): void {
    if (!this.canEdit) {
      alert('Vous n\'avez pas les permissions nécessaires');
      return;
    }

    this.isEditMode = true;
    this.selectedParc = parc;
    this.parcForm.patchValue({
      code: parc.code,
      designation: parc.designation,
      quaiId: parc.quaiId
    });
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
    this.isEditMode = false;
    this.selectedParc = null;
    this.parcForm.reset();
    this.isSubmitting = false;
  }

  // === CRUD OPERATIONS ===

  onSubmit(): void {
    if (this.parcForm.invalid || this.isSubmitting) return;

    this.isSubmitting = true;

    if (this.isEditMode && this.selectedParc) {
      this.updateParc();
    } else {
      this.createParc();
    }
  }

private createParc(): void {
  const formValue = this.parcForm.value;
  
  // ✅ Vérification que quaiId existe
  if (!formValue.quaiId) {
    console.error('❌ QuaiId manquant');
    alert('Erreur: Quai non sélectionné');
    this.isSubmitting = false;
    return;
  }

  const request: CreateParcRequest = {
    code: formValue.code,
    designation: formValue.designation
  };

  console.log('🚀 Création parc - QuaiId:', formValue.quaiId, 'Request:', request);

  // ✅ Activation du loading
  this.isSubmitting = true;

  const subscription = this.parcService.createParc(formValue.quaiId, request).subscribe({
    next: (createdParc) => {
      console.log('✅ Parc créé:', createdParc);
      this.loadData();
      this.closeModal();
      this.isSubmitting = false; // ✅ Désactiver le loading
      alert(`Parc "${createdParc.designation}" créé avec succès`);
    },
    error: (error) => {
      console.error('❌ Erreur création parc:', error);
      this.handleError(error);
      this.isSubmitting = false; // ✅ Désactiver le loading même en cas d'erreur
    }
  });

  this.subscriptions.add(subscription);
}

  private updateParc(): void {
    if (!this.selectedParc) return;

    const formValue = this.parcForm.value;
    const request: UpdateParcRequest = {
      code: formValue.code,
      designation: formValue.designation,
      quaiId: formValue.quaiId
    };

    const subscription = this.parcService.updateParc(this.selectedParc.id, request).subscribe({
      next: (updatedParc) => {
        console.log('✅ Parc mis à jour:', updatedParc);
        this.loadData();
        this.closeModal();
        alert(`Parc "${updatedParc.designation}" mis à jour avec succès`);
      },
      error: (error) => {
        console.error('❌ Erreur mise à jour parc:', error);
        this.handleError(error);
        this.isSubmitting = false;
      }
    });

    this.subscriptions.add(subscription);
  }

  deleteParc(parc: ParcDto): void {
    if (!this.canDelete) {
      alert('Vous n\'avez pas les permissions nécessaires');
      return;
    }

    const confirmMessage = `Êtes-vous sûr de vouloir supprimer le parc "${parc.designation}" ?\n\nCette action est irréversible.`;

    if (confirm(confirmMessage)) {
      const subscription = this.parcService.deleteParc(parc.id).subscribe({
        next: () => {
          console.log('✅ Parc supprimé:', parc.id);
          this.loadData();
          alert(`Parc "${parc.designation}" supprimé avec succès`);
        },
        error: (error) => {
          console.error('❌ Erreur suppression parc:', error);
          this.handleError(error);
        }
      });

      this.subscriptions.add(subscription);
    }
  }

  private handleError(error: any): void {
    if (error.status === 409) {
      alert('Un parc avec ce code existe déjà dans ce quai');
    } else if (error.status === 403) {
      alert('Vous n\'avez pas les permissions nécessaires');
    } else if (error.status === 404) {
      alert('Parc non trouvé');
    } else {
      alert('Une erreur est survenue. Veuillez réessayer.');
    }
  }

  // === MÉTHODES UTILITAIRES ===



  onQuaiSelectionChange(): void {
    this.generateAndSetNextParcCode();
  }

  getQuaiName(quaiId: number): string {
    const quai = this.quais.find(q => q.id === quaiId);
    return quai ? `${quai.designation} (${quai.code})` : 'Quai inconnu';
  }

  getParcsCountByQuai(quaiId: number): number {
    return this.parcs.filter(parc => parc.quaiId === quaiId).length;
  }

  // === NAVIGATION ===

  goToTerminal(): void {
    this.router.navigate(['/terminals', this.terminalId]);
  }

  goToQuaiManagement(): void {
    this.router.navigate(['/terminals', this.terminalId, 'quais']);
  }

  // === VALIDATION ===

  isFieldInvalid(fieldName: string): boolean {
    const field = this.parcForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  getFieldError(fieldName: string): string {
    const field = this.parcForm.get(fieldName);
    if (!field || !field.errors) return '';

    const errors = field.errors;
    
    if (errors['required']) return `${fieldName} est requis`;
    if (errors['minlength']) return `${fieldName} doit contenir au moins ${errors['minlength'].requiredLength} caractères`;
    if (errors['maxlength']) return `${fieldName} ne peut pas dépasser ${errors['maxlength'].requiredLength} caractères`;
    if (errors['pattern']) return `Format de ${fieldName} invalide`;

    return 'Valeur invalide';
  }

  // === GETTERS POUR LE TEMPLATE ===

  get modalTitle(): string {
    return this.isEditMode ? 'Modifier le Parc' : 'Nouveau Parc';
  }

  get submitButtonText(): string {
    if (this.isSubmitting) {
      return this.isEditMode ? 'Mise à jour...' : 'Création...';
    }
    return this.isEditMode ? 'Mettre à jour' : 'Créer';
  }

  get hasQuaisFilter(): boolean {
    return this.quais.length > 1;
  }

  // === MÉTHODES DE FORMATAGE ===

  formatDate(dateString: string): string {
    try {
      const date = new Date(dateString);
      return new Intl.DateTimeFormat('fr-FR', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }).format(date);
    } catch {
      return dateString;
    }
  }
}