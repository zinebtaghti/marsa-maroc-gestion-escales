// src/app/features/agent-maritime/components/agent-maritime-create/agent-maritime-create.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { AgentMaritimeService, CreateAgentMaritimeRequest } from '../../services/agent-maritime.service';

@Component({
  selector: 'app-agent-maritime-create',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './agent-maritime-create.component.html',
  styleUrls: ['./agent-maritime-create.component.scss']
})
export class AgentMaritimeCreateComponent implements OnInit, OnDestroy {
  createForm!: FormGroup; // Utilisation de l'assertion definite assignment
  isSubmitting = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;

  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private agentMaritimeService: AgentMaritimeService,
    private router: Router
  ) {
    // Suppression de l'assignation erronée
  }

  ngOnInit(): void {
    this.initializeForm();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initializeForm(): void {
    this.createForm = this.fb.group({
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
      ]]
    });

    // Transformer le code en majuscules automatiquement
    this.createForm.get('code')?.valueChanges.subscribe(value => {
      if (value && typeof value === 'string') {
        const upperValue = value.toUpperCase();
        if (upperValue !== value) {
          this.createForm.get('code')?.setValue(upperValue, { emitEvent: false });
        }
      }
    });
  }

  onSubmit(): void {
    if (this.createForm.invalid) {
      this.markFormGroupTouched();
      return;
    }

    this.isSubmitting = true;
    this.errorMessage = null;
    this.successMessage = null;

    const formData = this.createForm.value;
    const request: CreateAgentMaritimeRequest = {
      code: formData.code?.trim(),
      nom: formData.nom?.trim(),
      telephone: formData.telephone?.trim() || undefined,
      email: formData.email?.trim() || undefined,
      adresse: formData.adresse?.trim() || undefined,
      ville: formData.ville?.trim() || undefined,
      codePostal: formData.codePostal?.trim() || undefined,
      pays: formData.pays?.trim() || undefined
    };

    this.agentMaritimeService.createAgentMaritime(request)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (createdAgent) => {
          console.log('Agent maritime créé:', createdAgent);
          this.successMessage = 'Agent maritime créé avec succès';
          this.isSubmitting = false;
          
          // Rediriger vers la liste après 2 secondes
          setTimeout(() => {
            this.router.navigate(['/agent-maritime/list']);
          }, 2000);
        },
        error: (error) => {
          console.error('Erreur lors de la création:', error);
          this.isSubmitting = false;
          
          if (error.error?.message) {
            this.errorMessage = error.error.message;
          } else if (error.friendlyMessage) {
            this.errorMessage = error.friendlyMessage;
          } else {
            this.errorMessage = 'Erreur lors de la création de l\'agent maritime';
          }
        }
      });
  }

  onCancel(): void {
    this.router.navigate(['/agent-maritime/list']);
  }

  onReset(): void {
    this.createForm.reset();
    this.errorMessage = null;
    this.successMessage = null;
  }

  private markFormGroupTouched(): void {
    Object.keys(this.createForm.controls).forEach(key => {
      const control = this.createForm.get(key);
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
    const field = this.createForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  getFieldError(fieldName: string): string {
    const field = this.createForm.get(fieldName);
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
  get code() { return this.createForm.get('code'); }
  get nom() { return this.createForm.get('nom'); }
  get telephone() { return this.createForm.get('telephone'); }
  get email() { return this.createForm.get('email'); }
  get adresse() { return this.createForm.get('adresse'); }
  get ville() { return this.createForm.get('ville'); }
  get codePostal() { return this.createForm.get('codePostal'); }
  get pays() { return this.createForm.get('pays'); }
}