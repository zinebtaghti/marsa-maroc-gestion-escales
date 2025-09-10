// src/app/features/agent-maritime/components/agent-maritime-edit/agent-maritime-edit.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { AgentMaritimeService, AgentMaritimeDto, UpdateAgentMaritimeRequest } from '../../services/agent-maritime.service';

@Component({
  selector: 'app-agent-maritime-edit',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './agent-maritime-edit.component.html',
  styleUrls: ['./agent-maritime-edit.component.scss']
})
export class AgentMaritimeEditComponent implements OnInit, OnDestroy {
  editForm!: FormGroup;
  agent: AgentMaritimeDto | null = null;
  agentId: number | null = null;
  
  isLoading = true;
  isSubmitting = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;

  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private agentMaritimeService: AgentMaritimeService
  ) {}

  ngOnInit(): void {
    this.initializeForm();
    this.loadAgentFromRoute();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initializeForm(): void {
    this.editForm = this.fb.group({
      code: ['', [
        Validators.required, 
        Validators.maxLength(10),
        Validators.pattern(/^[A-Z0-9]+$/)
      ]],
      nom: ['', [
        Validators.required, 
        Validators.maxLength(100)
      ]],
      telephone: ['', [
        Validators.maxLength(15),
        Validators.pattern(/^[\+]?[0-9\s\-\(\)]+$/)
      ]],
      email: ['', [
        Validators.email,
        Validators.maxLength(100)
      ]],
      adresse: ['', [
        Validators.maxLength(255)
      ]],
      ville: ['', [
        Validators.maxLength(50)
      ]],
      codePostal: ['', [
        Validators.maxLength(10)
      ]],
      pays: ['', [
        Validators.maxLength(50)
      ]],
      actif: [true]
    });

    // Transformer le code en majuscules automatiquement
    this.editForm.get('code')?.valueChanges.subscribe(value => {
      if (value && typeof value === 'string') {
        const upperValue = value.toUpperCase();
        if (upperValue !== value) {
          this.editForm.get('code')?.setValue(upperValue, { emitEvent: false });
        }
      }
    });
  }

  private loadAgentFromRoute(): void {
    this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.agentId = parseInt(id, 10);
        this.loadAgent(this.agentId);
      } else {
        this.errorMessage = 'ID de l\'agent maritime non valide';
        this.isLoading = false;
      }
    });
  }

  private loadAgent(id: number): void {
    this.isLoading = true;
    this.errorMessage = null;

    this.agentMaritimeService.getAgentMaritimeById(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (agent) => {
          console.log('Agent maritime chargé pour édition:', agent);
          this.agent = agent;
          this.populateForm(agent);
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Erreur lors du chargement de l\'agent:', error);
          if (error.status === 404) {
            this.errorMessage = 'Agent maritime non trouvé';
          } else {
            this.errorMessage = 'Erreur lors du chargement de l\'agent maritime';
          }
          this.isLoading = false;
        }
      });
  }

  private populateForm(agent: AgentMaritimeDto): void {
    this.editForm.patchValue({
      code: agent.code || '',
      nom: agent.nom || '',
      telephone: agent.telephone || '',
      email: agent.email || '',
      adresse: agent.adresse || '',
      ville: agent.ville || '',
      codePostal: agent.codePostal || '',
      pays: agent.pays || '',
      actif: agent.actif
    });
  }

  onSubmit(): void {
    if (this.editForm.invalid) {
      this.markFormGroupTouched();
      return;
    }

    if (!this.agentId) {
      this.errorMessage = 'ID de l\'agent maritime non valide';
      return;
    }

    this.isSubmitting = true;
    this.errorMessage = null;
    this.successMessage = null;

    const formData = this.editForm.value;
    const request: UpdateAgentMaritimeRequest = {
      code: formData.code?.trim(),
      nom: formData.nom?.trim(),
      telephone: formData.telephone?.trim() || undefined,
      email: formData.email?.trim() || undefined,
      adresse: formData.adresse?.trim() || undefined,
      ville: formData.ville?.trim() || undefined,
      codePostal: formData.codePostal?.trim() || undefined,
      pays: formData.pays?.trim() || undefined,
      actif: formData.actif
    };

    this.agentMaritimeService.updateAgentMaritime(this.agentId, request)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (updatedAgent) => {
          console.log('Agent maritime mis à jour:', updatedAgent);
          this.successMessage = 'Agent maritime mis à jour avec succès';
          this.agent = updatedAgent;
          this.isSubmitting = false;
          
          // Rediriger vers le détail après 2 secondes
          setTimeout(() => {
            this.router.navigate(['/agent-maritime', this.agentId]);
          }, 2000);
        },
        error: (error) => {
          console.error('Erreur lors de la mise à jour:', error);
          this.isSubmitting = false;
          
          if (error.error?.message) {
            this.errorMessage = error.error.message;
          } else if (error.friendlyMessage) {
            this.errorMessage = error.friendlyMessage;
          } else {
            this.errorMessage = 'Erreur lors de la mise à jour de l\'agent maritime';
          }
        }
      });
  }

  onCancel(): void {
    if (this.agentId) {
      this.router.navigate(['/agent-maritime', this.agentId]);
    } else {
      this.router.navigate(['/agent-maritime/list']);
    }
  }

  onReset(): void {
    if (this.agent) {
      this.populateForm(this.agent);
      this.errorMessage = null;
      this.successMessage = null;
    }
  }

  navigateToDetail(): void {
    if (this.agentId) {
      this.router.navigate(['/agent-maritime', this.agentId]);
    }
  }

  navigateToList(): void {
    this.router.navigate(['/agent-maritime/list']);
  }

  private markFormGroupTouched(): void {
    Object.keys(this.editForm.controls).forEach(key => {
      const control = this.editForm.get(key);
      control?.markAsTouched();
    });
  }

  clearError(): void {
    this.errorMessage = null;
  }

  clearSuccess(): void {
    this.successMessage = null;
  }

  // Méthodes de validation
  isFieldInvalid(fieldName: string): boolean {
    const field = this.editForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  hasFieldChanged(fieldName: string): boolean {
    if (!this.agent) return false;
    const currentValue = this.editForm.get(fieldName)?.value;
    const originalValue = (this.agent as any)[fieldName];
    return currentValue !== originalValue;
  }

  getFieldError(fieldName: string): string {
    const field = this.editForm.get(fieldName);
    if (!field || !field.errors) return '';

    const errors = field.errors;

    if (errors['required']) {
      return `${this.getFieldLabel(fieldName)} est requis`;
    }
    if (errors['maxlength']) {
      return `${this.getFieldLabel(fieldName)} ne doit pas dépasser ${errors['maxlength'].requiredLength} caractères`;
    }
    if (errors['email']) {
      return 'Veuillez saisir une adresse email valide';
    }
    if (errors['pattern']) {
      if (fieldName === 'code') {
        return 'Le code doit contenir uniquement des lettres et des chiffres';
      }
      if (fieldName === 'telephone') {
        return 'Veuillez saisir un numéro de téléphone valide';
      }
    }

    return 'Valeur invalide';
  }

  private getFieldLabel(fieldName: string): string {
    const labels: { [key: string]: string } = {
      code: 'Code',
      nom: 'Nom',
      telephone: 'Téléphone',
      email: 'Email',
      adresse: 'Adresse',
      ville: 'Ville',
      codePostal: 'Code postal',
      pays: 'Pays'
    };
    return labels[fieldName] || fieldName;
  }

  // Getters pour faciliter l'accès aux champs dans le template
  get code() { return this.editForm.get('code'); }
  get nom() { return this.editForm.get('nom'); }
  get telephone() { return this.editForm.get('telephone'); }
  get email() { return this.editForm.get('email'); }
  get adresse() { return this.editForm.get('adresse'); }
  get ville() { return this.editForm.get('ville'); }
  get codePostal() { return this.editForm.get('codePostal'); }
  get pays() { return this.editForm.get('pays'); }
  get actif() { return this.editForm.get('actif'); }

  // Getters utilitaires
  get hasChanges(): boolean {
    return this.editForm.dirty;
  }

  get agentDisplayName(): string {
    if (!this.agent) return '';
    return this.agentMaritimeService.getFullName(this.agent);
  }

  formatDate(date: Date | string): string {
    if (!date) return '-';
    const d = new Date(date);
    return d.toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }
}