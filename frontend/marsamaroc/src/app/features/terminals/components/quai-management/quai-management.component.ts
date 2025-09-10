// src/app/features/terminals/components/quai-management/quai-management.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subscription, forkJoin } from 'rxjs';

import { QuaiService } from '../../services/quai.service';
import { ParcService } from '../../services/parc.service';
import { TerminalService } from '../../services/terminal.service';
import { AuthService } from '../../../../auth/services/auth.service';

import {  CreateQuaiRequest, UpdateQuaiRequest } from '../../models/terminal.model';
import {QuaiDto} from '../../models/quai.model';
import { ParcDto } from '../../models/parc.model';
import { TerminalDto } from '../../models/terminal.model';

@Component({
  selector: 'app-quai-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, FormsModule],
  templateUrl: './quai-management.component.html',
  styleUrls: ['./quai-management.component.scss']
})
export class QuaiManagementComponent implements OnInit, OnDestroy {
  // Properties
  terminal: TerminalDto | null = null;
  quais: QuaiDto[] = [];
  filteredQuais: QuaiDto[] = [];
  parcs: ParcDto[] = [];
  terminalId: number = 0;
  loading = false;
  error: string | null = null;

  // Modal state
  showModal = false;
  isEditMode = false;
  isSubmitting = false;
  selectedQuai: QuaiDto | null = null;

  // Form
  quaiForm: FormGroup;

  // Filters
  searchTerm = '';
  
  // Permissions
  canCreate = false;
  canEdit = false;
  canDelete = false;

  private subscriptions = new Subscription();

  constructor(
    private fb: FormBuilder,
    private quaiService: QuaiService,
    private parcService: ParcService,
    private terminalService: TerminalService,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.quaiForm = this.createForm();
  }

  ngOnInit(): void {
    this.getTerminalIdFromRoute();
    this.checkPermissions();
    if (this.terminalId) {
      this.loadData();
    }
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  private createForm(): FormGroup {
    return this.fb.group({
      code: ['', [Validators.required, Validators.pattern(/^Q\d{2,3}$/)]],
      designation: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]]
    });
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
    if (!this.searchTerm.trim()) {
      this.filteredQuais = [...this.quais];
    } else {
      const term = this.searchTerm.toLowerCase();
      this.filteredQuais = this.quais.filter(quai =>
        quai.code.toLowerCase().includes(term) ||
        quai.designation.toLowerCase().includes(term)
      );
    }
  }

  onSearchChange(): void {
    this.applyFilters();
  }

  clearSearch(): void {
    this.searchTerm = '';
    this.applyFilters();
  }

  // === ACTIONS MODAL ===

  openCreateModal(): void {
    if (!this.canCreate) {
      alert('Vous n\'avez pas les permissions nécessaires');
      return;
    }

    this.isEditMode = false;
    this.selectedQuai = null;
    this.quaiForm.reset();
    
    // Générer automatiquement le prochain code
    const existingCodes = this.quais.map(q => q.code);
    const nextCode = this.generateNextQuaiCode(existingCodes);
    this.quaiForm.patchValue({ code: nextCode });
    
    this.showModal = true;
  }

  editQuai(quai: QuaiDto): void {
    if (!this.canEdit) {
      alert('Vous n\'avez pas les permissions nécessaires');
      return;
    }

    this.isEditMode = true;
    this.selectedQuai = quai;
    this.quaiForm.patchValue({
      code: quai.code,
      designation: quai.designation
    });
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
    this.isEditMode = false;
    this.selectedQuai = null;
    this.quaiForm.reset();
    this.isSubmitting = false;
  }

  // === CRUD OPERATIONS ===

  onSubmit(): void {
    if (this.quaiForm.invalid || this.isSubmitting) return;

    this.isSubmitting = true;

    if (this.isEditMode && this.selectedQuai) {
      this.updateQuai();
    } else {
      this.createQuai();
    }
  }

  private createQuai(): void {
    const request: CreateQuaiRequest = this.quaiForm.value;

    const subscription = this.quaiService.createQuai(this.terminalId, request).subscribe({
      next: (createdQuai) => {
        console.log('✅ Quai créé:', createdQuai);
        this.loadData();
        this.closeModal();
        alert(`Quai "${createdQuai.designation}" créé avec succès`);
      },
      error: (error) => {
        console.error('❌ Erreur création quai:', error);
        this.handleError(error);
        this.isSubmitting = false;
      }
    });

    this.subscriptions.add(subscription);
  }

  private updateQuai(): void {
    if (!this.selectedQuai) return;

    const request: UpdateQuaiRequest = {
      code: this.quaiForm.value.code,
      designation: this.quaiForm.value.designation
    };

    const subscription = this.quaiService.updateQuai(this.selectedQuai.id, request).subscribe({
      next: (updatedQuai) => {
        console.log('✅ Quai mis à jour:', updatedQuai);
        this.loadData();
        this.closeModal();
        alert(`Quai "${updatedQuai.designation}" mis à jour avec succès`);
      },
      error: (error) => {
        console.error('❌ Erreur mise à jour quai:', error);
        this.handleError(error);
        this.isSubmitting = false;
      }
    });

    this.subscriptions.add(subscription);
  }

  deleteQuai(quai: QuaiDto): void {
    if (!this.canDelete) {
      alert('Vous n\'avez pas les permissions nécessaires');
      return;
    }

    const parcCount = this.getParcsCountForQuai(quai.id);
    let confirmMessage = `Êtes-vous sûr de vouloir supprimer le quai "${quai.designation}" ?`;
    
    if (parcCount > 0) {
      confirmMessage += `\n\nAttention: Ce quai contient ${parcCount} parc(s) qui seront également supprimés.`;
    }
    
    confirmMessage += '\n\nCette action est irréversible.';

    if (confirm(confirmMessage)) {
      const subscription = this.quaiService.deleteQuai(quai.id).subscribe({
        next: () => {
          console.log('✅ Quai supprimé:', quai.id);
          this.loadData();
          alert(`Quai "${quai.designation}" supprimé avec succès`);
        },
        error: (error) => {
          console.error('❌ Erreur suppression quai:', error);
          this.handleError(error);
        }
      });

      this.subscriptions.add(subscription);
    }
  }

  private handleError(error: any): void {
    if (error.status === 409) {
      alert('Un quai avec ce code existe déjà dans ce terminal');
    } else if (error.status === 403) {
      alert('Vous n\'avez pas les permissions nécessaires');
    } else if (error.status === 404) {
      alert('Quai non trouvé');
    } else {
      alert('Une erreur est survenue. Veuillez réessayer.');
    }
  }

  // === MÉTHODES UTILITAIRES ===

  generateNextQuaiCode(existingCodes: string[]): string {
    return this.quaiService.generateNextQuaiCode(existingCodes);
  }

  getTotalParcs(): number {
    return this.parcs.length;
  }

  getParcsCountForQuai(quaiId: number): number {
    return this.parcs.filter(parc => parc.quaiId === quaiId).length;
  }

  // === NAVIGATION ===

  goToTerminal(): void {
    this.router.navigate(['/terminals', this.terminalId]);
  }

  goToParcManagement(): void {
    this.router.navigate(['/terminals', this.terminalId, 'parcs']);
  }

  manageParcsForQuai(quai: QuaiDto): void {
    this.router.navigate(['/terminals', this.terminalId, 'parcs'], {
      queryParams: { quaiId: quai.id }
    });
  }

  // === VALIDATION ===

  isFieldInvalid(fieldName: string): boolean {
    const field = this.quaiForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  getFieldError(fieldName: string): string {
    const field = this.quaiForm.get(fieldName);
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
    return this.isEditMode ? 'Modifier le Quai' : 'Nouveau Quai';
  }

  get submitButtonText(): string {
    if (this.isSubmitting) {
      return this.isEditMode ? 'Mise à jour...' : 'Création...';
    }
    return this.isEditMode ? 'Mettre à jour' : 'Créer';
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