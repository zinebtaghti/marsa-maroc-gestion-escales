// src/app/features/vessels/components/vessel-form/vessel-form.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { VesselService } from '../../services/vessel.service';
import { VesselDto } from '../../models/vessel-dto.model';
import { CreateVesselRequest } from '../../models/create-vessel-request.model';
import { UpdateVesselRequest } from '../../models/update-vessel-request.model';

@Component({
  selector: 'app-vessel-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './vessel-form.component.html',
  styleUrls: ['./vessel-form.component.scss']
})
export class VesselFormComponent implements OnInit, OnDestroy {
  vesselForm: FormGroup;
  isEditMode = false;
  vesselId: number | null = null;
  loading = false;
  saving = false;
  error: string | null = null;
  success: string | null = null;

  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private vesselService: VesselService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.vesselForm = this.createForm();
  }

  ngOnInit(): void {
    this.checkEditMode();
    if (this.isEditMode) {
      this.loadVessel();
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  createForm(): FormGroup {
    return this.fb.group({
      lloydNumber: ['', [
        Validators.required,
        Validators.maxLength(20),
        Validators.pattern(/^[A-Z0-9]+$/)
      ]],
      name: ['', [
        Validators.required,
        Validators.maxLength(100),
        Validators.minLength(2)
      ]],
      length: ['', [
        Validators.required,
        Validators.min(1),
        Validators.max(500)
      ]],
      width: ['', [
        Validators.required,
        Validators.min(1),
        Validators.max(100)
      ]],
      maxDraft: ['', [
        Validators.required,
        Validators.min(0.1),
        Validators.max(50)
      ]]
    });
  }

  checkEditMode(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEditMode = true;
      this.vesselId = parseInt(id, 10);
    }
  }

  loadVessel(): void {
    if (!this.vesselId) return;

    this.loading = true;
    this.error = null;

    this.vesselService.getVesselById(this.vesselId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (vessel) => {
          this.populateForm(vessel);
          this.loading = false;
        },
        error: (error) => {
          this.error = error.message;
          this.loading = false;
        }
      });
  }

  populateForm(vessel: VesselDto): void {
    this.vesselForm.patchValue({
      lloydNumber: vessel.lloydNumber,
      name: vessel.name,
      length: vessel.length,
      width: vessel.width,
      maxDraft: vessel.maxDraft
    });

    // Désactiver la modification du numéro LLOYD en mode édition
    if (this.isEditMode) {
      this.vesselForm.get('lloydNumber')?.disable();
    }
  }

  onSubmit(): void {
    if (this.vesselForm.invalid) {
      this.markFormGroupTouched();
      return;
    }

    this.saving = true;
    this.error = null;
    this.success = null;

    if (this.isEditMode) {
      this.updateVessel();
    } else {
      this.createVessel();
    }
  }

  createVessel(): void {
    const request: CreateVesselRequest = this.vesselForm.value;

    this.vesselService.createVessel(request)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (vessel) => {
          this.success = `Navire "${vessel.name}" créé avec succès`;
          this.saving = false;
          setTimeout(() => {
            this.router.navigate(['/vessels', vessel.id]);
          }, 2000);
        },
        error: (error) => {
          this.error = error.message;
          this.saving = false;
        }
      });
  }

  updateVessel(): void {
    if (!this.vesselId) return;

    const request: UpdateVesselRequest = this.vesselForm.value;

    this.vesselService.updateVessel(this.vesselId, request)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (vessel) => {
          this.success = `Navire "${vessel.name}" modifié avec succès`;
          this.saving = false;
          setTimeout(() => {
            this.router.navigate(['/vessels', vessel.id]);
          }, 2000);
        },
        error: (error) => {
          this.error = error.message;
          this.saving = false;
        }
      });
  }

  onCancel(): void {
    if (this.isEditMode) {
      this.router.navigate(['/vessels', this.vesselId]);
    } else {
      this.router.navigate(['/vessels']);
    }
  }

  onReset(): void {
    if (this.isEditMode && this.vesselId) {
      this.loadVessel();
    } else {
      this.vesselForm.reset();
    }
    this.error = null;
    this.success = null;
  }

  markFormGroupTouched(): void {
    Object.keys(this.vesselForm.controls).forEach(key => {
      const control = this.vesselForm.get(key);
      control?.markAsTouched();
    });
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.vesselForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  getFieldError(fieldName: string): string {
    const field = this.vesselForm.get(fieldName);
    if (field && field.errors && (field.dirty || field.touched)) {
      if (field.errors['required']) {
        return `${this.getFieldLabel(fieldName)} est requis`;
      }
      if (field.errors['maxlength']) {
        return `${this.getFieldLabel(fieldName)} ne peut pas dépasser ${field.errors['maxlength'].requiredLength} caractères`;
      }
      if (field.errors['minlength']) {
        return `${this.getFieldLabel(fieldName)} doit contenir au moins ${field.errors['minlength'].requiredLength} caractères`;
      }
      if (field.errors['min']) {
        return `${this.getFieldLabel(fieldName)} doit être supérieur à ${field.errors['min'].min}`;
      }
      if (field.errors['max']) {
        return `${this.getFieldLabel(fieldName)} ne peut pas dépasser ${field.errors['max'].max}`;
      }
      if (field.errors['pattern']) {
        return `${this.getFieldLabel(fieldName)} contient des caractères invalides`;
      }
    }
    return '';
  }

  getFieldLabel(fieldName: string): string {
    const labels: { [key: string]: string } = {
      lloydNumber: 'Numéro LLOYD',
      name: 'Nom du navire',
      length: 'Longueur',
      width: 'Largeur',
      maxDraft: 'Tirant d\'eau maximal'
    };
    return labels[fieldName] || fieldName;
  }

  // Validation en temps réel du numéro LLOYD
  checkLloydAvailability(): void {
    const lloydNumber = this.vesselForm.get('lloydNumber')?.value;
    if (lloydNumber && lloydNumber.length >= 3 && !this.isEditMode) {
      this.vesselService.existsByLloydNumber(lloydNumber)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (exists) => {
            if (exists) {
              this.vesselForm.get('lloydNumber')?.setErrors({ 'exists': true });
            }
          },
          error: () => {
            // Ignorer les erreurs de vérification
          }
        });
    }
  }

  // Calculs automatiques
  calculateSurface(): number {
    const length = this.vesselForm.get('length')?.value;
    const width = this.vesselForm.get('width')?.value;
    return length && width ? length * width : 0;
  }

  getSizeCategory(): string {
    const length = this.vesselForm.get('length')?.value;
    if (!length) return '';
    if (length < 100) return 'Petit';
    if (length < 200) return 'Moyen';
    if (length < 300) return 'Grand';
    return 'Très Grand';
  }

  get pageTitle(): string {
    return this.isEditMode ? 'Modifier le navire' : 'Nouveau navire';
  }

  get submitButtonText(): string {
    if (this.saving) {
      return this.isEditMode ? 'Modification...' : 'Création...';
    }
    return this.isEditMode ? 'Modifier' : 'Créer';
  }
}