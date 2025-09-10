// src/app/features/admin/components/user-management/user-form/user-form.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { AuthService } from '../../../../../auth/services/auth.service';
import { TerminalService } from '../../../../terminals/services/terminal.service';
import { RegisterRequest } from '../../../../../auth/models/register-request.model';
import { UserProfile, UserRole } from '../../../../../auth/models/user-profile.model';
import { TerminalDto } from '../../../../terminals/models/terminal.model';
import { isHttpError, extractErrorMessage, getErrorStatus } from '../../../../../shared/types/error.types';
import { UserManagementService } from '../../../services/user-management.service';

@Component({
  selector: 'app-user-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="user-form-container">
      <div class="form-header">
        <h1>{{ isEditMode ? "Modifier l\'utilisateur" : "Créer un nouvel utilisateur" }}</h1>
        <p>{{ isEditMode ? "Mise à jour des informations utilisateur" : "Formulaire de création de compte" }}</p>
      </div>

      <form [formGroup]="userForm" (ngSubmit)="onSubmit()" class="user-form">
        <!-- Champs non modifiables en mode edit -->
        <div class="form-row" *ngIf="!isEditMode">
          <div class="form-group">
            <label for="firstName">Prénom *</label>
            <input
              type="text"
              id="firstName"
              formControlName="firstName"
              class="form-control"
              [class.error]="firstName?.invalid && firstName?.touched"
              placeholder="Entrez le prénom"
            >
            <div class="error-message" *ngIf="firstName?.invalid && firstName?.touched">
              <span *ngIf="firstName?.errors?.['required']">Le prénom est obligatoire</span>
            </div>
          </div>

          <div class="form-group">
            <label for="lastName">Nom *</label>
            <input
              type="text"
              id="lastName"
              formControlName="lastName"
              class="form-control"
              [class.error]="lastName?.invalid && lastName?.touched"
              placeholder="Entrez le nom"
            >
            <div class="error-message" *ngIf="lastName?.invalid && lastName?.touched">
              <span *ngIf="lastName?.errors?.['required']">Le nom est obligatoire</span>
            </div>
          </div>
        </div>

        <div class="form-group" *ngIf="!isEditMode">
          <label for="username">Nom d'utilisateur *</label>
          <input
            type="text"
            id="username"
            formControlName="username"
            class="form-control"
            [class.error]="username?.invalid && username?.touched"
            placeholder="Nom d'utilisateur unique"
            (blur)="checkUsernameAvailability()"
          >
          <div class="error-message" *ngIf="username?.invalid && username?.touched">
            <span *ngIf="username?.errors?.['required']">Le nom d'utilisateur est obligatoire</span>
            <span *ngIf="username?.errors?.['minlength']">Minimum 3 caractères</span>
            <span *ngIf="username?.errors?.['unavailable']">Ce nom d'utilisateur n'est pas disponible</span>
          </div>
        </div>

        <div class="form-group" *ngIf="!isEditMode">
          <label for="email">Email *</label>
          <input
            type="email"
            id="email"
            formControlName="email"
            class="form-control"
            [class.error]="email?.invalid && email?.touched"
            placeholder="exemple@email.com"
            (blur)="checkEmailAvailability()"
          >
          <div class="error-message" *ngIf="email?.invalid && email?.touched">
            <span *ngIf="email?.errors?.['required']">L'email est obligatoire</span>
            <span *ngIf="email?.errors?.['email']">Format d'email invalide</span>
            <span *ngIf="email?.errors?.['unavailable']">Cet email est déjà utilisé</span>
          </div>
        </div>

        <div class="form-group" *ngIf="!isEditMode">
          <label for="phoneNumber">Numéro de téléphone *</label>
          <input
            type="tel"
            id="phoneNumber"
            formControlName="phoneNumber"
            class="form-control"
            [class.error]="phoneNumber?.invalid && phoneNumber?.touched"
            placeholder="Ex: +212 6 12 34 56 78"
          >
          <div class="error-message" *ngIf="phoneNumber?.invalid && phoneNumber?.touched">
            <span *ngIf="phoneNumber?.errors?.['required']">Le numéro de téléphone est obligatoire</span>
            <span *ngIf="phoneNumber?.errors?.['pattern']">Format de téléphone invalide</span>
          </div>
        </div>

        <!-- Affichage des infos en lecture seule en mode edit -->
        <div class="readonly-info" *ngIf="isEditMode">
          <h3>Informations utilisateur (non modifiables)</h3>
          <div class="info-grid">
            <div class="info-item">
              <label>Nom d'utilisateur:</label>
              <span>{{ userForm.get('username')?.value || 'Non défini' }}</span>
            </div>
            <div class="info-item">
              <label>Email:</label>
              <span>{{ userForm.get('email')?.value || 'Non défini' }}</span>
            </div>
            <div class="info-item">
              <label>Prénom:</label>
              <span>{{ userForm.get('firstName')?.value || 'Non défini' }}</span>
            </div>
            <div class="info-item">
              <label>Nom:</label>
              <span>{{ userForm.get('lastName')?.value || 'Non défini' }}</span>
            </div>
            <div class="info-item">
              <label>Téléphone:</label>
              <span>{{ userForm.get('phoneNumber')?.value || 'Non défini' }}</span>
            </div>
          </div>
          <p class="info-note">L'utilisateur peut modifier ces informations depuis son profil personnel.</p>
        </div>

        <!-- Champs modifiables par l'admin -->
        <div class="form-row">
          <div class="form-group">
            <label for="role">Rôle *</label>
            <select
              id="role"
              formControlName="role"
              class="form-control select-control"
              [class.error]="role?.invalid && role?.touched"
            >
              <option value="">-- Sélectionner un rôle --</option>
              <option value="OPERATOR">Opérateur</option>
              <option value="ADMINISTRATOR">Administrateur</option>
            </select>
            <div class="error-message" *ngIf="role?.invalid && role?.touched">
              <span *ngIf="role?.errors?.['required']">Le rôle est obligatoire</span>
            </div>
          </div>

          <div class="form-group">
            <label for="assignedTerminalId">Terminal assigné</label>
            <select
              id="assignedTerminalId"
              formControlName="assignedTerminalId"
              class="form-control select-control"
              [class.error]="assignedTerminalId?.invalid && assignedTerminalId?.touched"
            >
              <option value="">-- Sélectionner un terminal --</option>
              <option *ngFor="let terminal of terminals" [value]="terminal.id">
                {{ terminal.code }} - {{ terminal.designation }}
                <span class="port-info">({{ terminal.portCode }} - {{ terminal.portDesignation }})</span>
              </option>
            </select>
            <div class="loading-message" *ngIf="loadingTerminals">
              <span>Chargement des terminaux...</span>
            </div>
            <div class="error-message" *ngIf="terminals.length === 0 && !loadingTerminals" style="margin-top: 0.5rem;">
              <span>Aucun terminal disponible.</span>
              <button 
                type="button" 
                class="btn-link" 
                (click)="reloadTerminals()"
                style="margin-left: 0.5rem; text-decoration: underline; color: #2563eb; background: none; border: none; cursor: pointer;"
              >
                Recharger
              </button>
            </div>
            <div class="error-message" *ngIf="assignedTerminalId?.invalid && assignedTerminalId?.touched">
              <span *ngIf="assignedTerminalId?.errors?.['required']">La sélection du terminal est obligatoire</span>
            </div>
          </div>
        </div>

        <div class="form-row" *ngIf="!isEditMode">
          <div class="form-group">
            <label for="password">Mot de passe *</label>
            <input
              type="password"
              id="password"
              formControlName="password"
              class="form-control"
              [class.error]="password?.invalid && password?.touched"
              placeholder="••••••"
            >
            <div class="error-message" *ngIf="password?.invalid && password?.touched">
              <span *ngIf="password?.errors?.['required']">Le mot de passe est obligatoire</span>
              <span *ngIf="password?.errors?.['minlength']">Minimum 6 caractères</span>
            </div>
          </div>

          <div class="form-group">
            <label for="confirmPassword">Confirmer le mot de passe *</label>
            <input
              type="password"
              id="confirmPassword"
              formControlName="confirmPassword"
              class="form-control"
              [class.error]="confirmPassword?.invalid && confirmPassword?.touched"
              placeholder="••••••"
            >
            <div class="error-message" *ngIf="confirmPassword?.invalid && confirmPassword?.touched">
              <span *ngIf="confirmPassword?.errors?.['required']">La confirmation est obligatoire</span>
            </div>
          </div>
        </div>

        <div class="error-message form-error" *ngIf="userForm.errors?.['passwordMismatch'] && confirmPassword?.touched">
          Les mots de passe ne correspondent pas
        </div>

        <div class="success-message" *ngIf="success">
          {{ success }}
        </div>

        <div class="error-message form-error" *ngIf="error">
          {{ error }}
        </div>

        <div class="form-actions">
          <button 
            type="button" 
            class="btn btn-secondary"
            (click)="onCancel()"
          >
            Annuler
          </button>
          <button 
            type="submit" 
            class="btn btn-primary"
            [disabled]="loading || userForm.invalid"
          >
            <span *ngIf="loading" class="loading-spinner"></span>
            <span *ngIf="!loading">{{ isEditMode ? "Mettre à jour" : "Créer l'utilisateur" }}</span>
            <span *ngIf="loading">{{ isEditMode ? "Mise à jour..." : "Création..." }}</span>
          </button>
        </div>
      </form>
    </div>
  `,
  styleUrls: ['./user-form.component.scss']
})
export class UserFormComponent implements OnInit, OnDestroy {
  userForm: FormGroup;
  loading = false;
  loadingTerminals = false;
  error: string | null = null;
  success: string | null = null;
  terminals: TerminalDto[] = [];
  isEditMode = false;
  userId: string | null = null;

  private destroy$ = new Subject<void>();

  constructor(
    private formBuilder: FormBuilder,
    private authService: AuthService,
    private terminalService: TerminalService,
    private router: Router,
    private route: ActivatedRoute,
     private userManagementService: UserManagementService 
  ) {
    this.userForm = this.createForm();
  }

  ngOnInit(): void {
    this.checkEditMode();
    this.loadTerminals();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private createForm(): FormGroup {
    // Formulaire initial pour création
    return this.formBuilder.group({
      username: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      firstName: ['', [Validators.required]],
      lastName: ['', [Validators.required]],
      phoneNumber: ['', [Validators.required, Validators.pattern(/^[+]?[\d\s\-\(\)]+$/)]],
      role: ['', [Validators.required]],
      assignedTerminalId: [null], // PAS obligatoire pour création
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]]
    }, { validators: this.passwordMatchValidator });
  }

  private checkEditMode(): void {
    this.userId = this.route.snapshot.paramMap.get('id');
    this.isEditMode = !!this.userId;
    
    if (this.isEditMode) {
      this.setupEditMode();
      this.loadUserData();
    }
  }

  private setupEditMode(): void {
    // Supprimer les validators pour les champs non modifiables en edit
    const fieldsToDisable = ['username', 'email', 'firstName', 'lastName', 'phoneNumber'];
    fieldsToDisable.forEach(field => {
      this.userForm.get(field)?.clearValidators();
      this.userForm.get(field)?.updateValueAndValidity();
    });

    // Rendre le terminal optionnel en mode edit
    this.userForm.get('assignedTerminalId')?.clearValidators();
    this.userForm.get('assignedTerminalId')?.updateValueAndValidity();

    // Supprimer les validators de mot de passe
    this.userForm.get('password')?.clearValidators();
    this.userForm.get('confirmPassword')?.clearValidators();
    this.userForm.get('password')?.updateValueAndValidity();
    this.userForm.get('confirmPassword')?.updateValueAndValidity();
  }

 private loadUserData(): void {
  if (!this.userId) return;
  
  // Utiliser le même service que user-detail.component.ts
  this.userManagementService.getUserById(this.userId)
    .pipe(takeUntil(this.destroy$))
    .subscribe({
      next: (user) => {
        console.log('Données utilisateur chargées via UserManagementService:', user);
        console.log('Rôles utilisateur:', user.roles);
        
        // Utiliser la même logique que dans user-detail pour récupérer le rôle
        const primaryRole = user.roles && user.roles.length > 0 ? user.roles[0] : '';
        
        this.userForm.patchValue({
          username: user.username,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          phoneNumber: this.getUserPhone(user) || '', // Utiliser la même méthode que user-detail
          role: primaryRole,
          assignedTerminalId: user.assignedTerminal?.id || null
        });
        
        console.log('Valeur du rôle pré-remplie:', this.userForm.get('role')?.value);
      },
      error: (error) => {
        console.error('Erreur lors du chargement de l\'utilisateur:', error);
        this.error = extractErrorMessage(error, 'Impossible de charger les données utilisateur');
      }
    });
}
private getUserPhone(user: any): string | null {
  return user.attributes?.['phoneNumber']?.[0] || null;
}

  async reloadTerminals(): Promise<void> {
    await this.loadTerminals();
  }

  private async loadTerminals(): Promise<void> {
    this.loadingTerminals = true;
    this.error = null;
    
    try {
      console.log('🔄 Loading terminals for admin user creation...');
      const terminals = await this.terminalService.getAllTerminals()
        .pipe(takeUntil(this.destroy$))
        .toPromise();
      
      this.terminals = terminals || [];
      console.log('✅ Terminaux chargés pour admin:', this.terminals.length);
      
      if (this.terminals.length === 0) {
        console.warn('⚠️ No terminals found');
        this.error = 'Aucun terminal disponible. Contactez l\'administrateur système.';
      }
    } catch (error) {
      console.error('❌ Erreur lors du chargement des terminaux:', error);
      this.terminals = [];
      
      const status = getErrorStatus(error);
      if (status === 401) {
        this.error = 'Session expirée. Veuillez vous reconnecter.';
        setTimeout(() => {
          this.authService.logout();
        }, 2000);
      } else if (status === 403) {
        this.error = 'Accès non autorisé. Seuls les administrateurs peuvent créer des utilisateurs.';
      } else if (status === 0) {
        this.error = 'Impossible de contacter le serveur. Vérifiez votre connexion.';
      } else {
        this.error = extractErrorMessage(error, 'Impossible de charger les terminaux. Veuillez réessayer plus tard.');
      }
    } finally {
      this.loadingTerminals = false;
    }
  }

  passwordMatchValidator(form: FormGroup) {
    const password = form.get('password');
    const confirmPassword = form.get('confirmPassword');
    return password && confirmPassword && password.value === confirmPassword.value 
      ? null : { passwordMismatch: true };
  }

  async checkUsernameAvailability(): Promise<void> {
    if (this.isEditMode) return;
    
    const username = this.userForm.get('username')?.value;
    if (username && username.length >= 3) {
      try {
        const result = await this.authService.checkAvailability(username)
          .pipe(takeUntil(this.destroy$))
          .toPromise();
        
        console.log('🔍 Username availability result:', result);
        
        const isAvailable = result?.usernameAvailable ?? result?.available ?? true;
        
        if (!isAvailable) {
          this.userForm.get('username')?.setErrors({ unavailable: true });
        } else {
          const currentErrors = this.userForm.get('username')?.errors;
          if (currentErrors?.['unavailable']) {
            delete currentErrors['unavailable'];
            const hasOtherErrors = Object.keys(currentErrors).length > 0;
            this.userForm.get('username')?.setErrors(hasOtherErrors ? currentErrors : null);
          }
        }
      } catch (error) {
        console.error('Erreur vérification nom d\'utilisateur:', error);
      }
    }
  }

  async checkEmailAvailability(): Promise<void> {
    if (this.isEditMode) return;
    
    const email = this.userForm.get('email')?.value;
    if (email && this.userForm.get('email')?.valid) {
      try {
        const result = await this.authService.checkAvailability(undefined, email)
          .pipe(takeUntil(this.destroy$))
          .toPromise();
        
        console.log('🔍 Email availability result:', result);
        
        const isAvailable = result?.emailAvailable ?? result?.available ?? true;
        
        if (!isAvailable) {
          this.userForm.get('email')?.setErrors({ unavailable: true });
        } else {
          const currentErrors = this.userForm.get('email')?.errors;
          if (currentErrors?.['unavailable']) {
            delete currentErrors['unavailable'];
            const hasOtherErrors = Object.keys(currentErrors).length > 0;
            this.userForm.get('email')?.setErrors(hasOtherErrors ? currentErrors : null);
          }
        }
      } catch (error) {
        console.error('Erreur vérification email:', error);
      }
    }
  }

  onSubmit(): void {
    if (this.userForm.valid) {
      this.loading = true;
      this.error = null;
      this.success = null;

      if (this.isEditMode) {
        this.updateUser();
      } else {
        this.createUser();
      }
    } else {
      this.markFormGroupTouched();
    }
  }

  private createUser(): void {
    const userData: RegisterRequest = {
      username: this.userForm.value.username,
      email: this.userForm.value.email,
      firstName: this.userForm.value.firstName,
      lastName: this.userForm.value.lastName,
      phoneNumber: this.userForm.value.phoneNumber,
      password: this.userForm.value.password,
      role: this.userForm.value.role as 'OPERATOR' | 'ADMINISTRATOR',
      assignedTerminalId: this.userForm.value.assignedTerminalId
    };

    this.authService.register(userData)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.success = 'Utilisateur créé avec succès!';
          setTimeout(() => {
            this.router.navigate(['/admin/users']);
          }, 2000);
        },
        error: (error) => {
          this.error = extractErrorMessage(error, 'Erreur lors de la création de l\'utilisateur');
          console.error('Erreur création utilisateur:', error);
        },
        complete: () => {
          this.loading = false;
        }
      });
  }

  private updateUser(): void {
    if (!this.userId) {
      this.error = 'ID utilisateur manquant';
      this.loading = false;
      return;
    }

    // Ne mettre à jour que le rôle et le terminal
    const updateData = {
      role: this.userForm.value.role as 'OPERATOR' | 'ADMINISTRATOR',
      assignedTerminalId: this.userForm.value.assignedTerminalId
    };

    console.log('🔄 Mise à jour utilisateur:', { userId: this.userId, updateData });

    this.authService.updateUser(this.userId, updateData)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          console.log('✅ Utilisateur mis à jour:', response);
          this.success = 'Utilisateur mis à jour avec succès!';
          setTimeout(() => {
            this.router.navigate(['/admin/users']);
          }, 2000);
        },
        error: (error) => {
          console.error('❌ Erreur mise à jour utilisateur:', error);
          
          const status = getErrorStatus(error);
          if (status === 401) {
            this.error = 'Session expirée. Veuillez vous reconnecter.';
            setTimeout(() => {
              this.authService.logout();
            }, 2000);
          } else if (status === 403) {
            this.error = 'Accès non autorisé pour modifier cet utilisateur.';
          } else if (status === 404) {
            this.error = 'Utilisateur non trouvé.';
          } else {
            this.error = extractErrorMessage(error, 'Erreur lors de la mise à jour de l\'utilisateur');
          }
        },
        complete: () => {
          this.loading = false;
        }
      });
  }

  onCancel(): void {
    this.router.navigate(['/admin/users']);
  }

  private markFormGroupTouched(): void {
    Object.keys(this.userForm.controls).forEach(key => {
      this.userForm.get(key)?.markAsTouched();
    });
  }

  // Getters
  get username() { return this.userForm.get('username'); }
  get email() { return this.userForm.get('email'); }
  get firstName() { return this.userForm.get('firstName'); }
  get lastName() { return this.userForm.get('lastName'); }
  get phoneNumber() { return this.userForm.get('phoneNumber'); }
  get role() { return this.userForm.get('role'); }
  get assignedTerminalId() { return this.userForm.get('assignedTerminalId'); }
  get password() { return this.userForm.get('password'); }
  get confirmPassword() { return this.userForm.get('confirmPassword'); }
}