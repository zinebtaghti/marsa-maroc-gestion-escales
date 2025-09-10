import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { ProfileService } from '../../auth/services/profile.service';
import { AuthService } from '../../auth/services/auth.service';
import { UserProfile } from '../../auth/models/user-profile.model';
import { environment } from '../../../environments/environment';
import { Subject, takeUntil } from 'rxjs';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss']
})
export class ProfileComponent implements OnInit, OnDestroy {
  profileForm: FormGroup;
  passwordForm: FormGroup;
  currentUser: UserProfile | null = null;
  profilePicture: string | null = null;
  isEditing = false;
  isChangingPassword = false;
  loading = false;
  error: string | null = null;
  success: string | null = null;
  selectedFile: File | null = null;
  previewUrl: string | null = null;
  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private profileService: ProfileService,
    private authService: AuthService
  ) {
    this.profileForm = this.fb.group({
      firstName: ['', [Validators.required, Validators.minLength(2)]],
      lastName: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      username: ['', [Validators.required, Validators.minLength(3)]],
      phoneNumber: ['']
    });

    this.passwordForm = this.fb.group({
      currentPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]]
    }, { validators: this.passwordMatchValidator });
  }

  ngOnInit(): void {
    this.loadUserProfile();
    this.loadProfilePicture();
    
    // Subscribe to profile picture updates
    this.profileService.profilePictureUpdated$
      .pipe(takeUntil(this.destroy$))
      .subscribe((newPictureUrl) => {
        console.log('Profile picture update received:', newPictureUrl);
        this.profilePicture = newPictureUrl ? `${newPictureUrl}?t=${Date.now()}` : null;
        this.previewUrl = newPictureUrl ? `${newPictureUrl}?t=${Date.now()}` : null;
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadUserProfile(): void {
    this.loading = true;
    this.authService.getCurrentUserProfile().subscribe({
      next: (user: UserProfile) => {
        console.log('✅ Profil chargé depuis le backend:', user);
        this.currentUser = user;
        this.profileForm.patchValue({
          firstName: user.firstName || '',
          lastName: user.lastName || '',
          email: user.email || '',
          username: user.username || '',
          phoneNumber: user.phoneNumber || ''
        });
        this.loading = false;
      },
      error: (error: any) => {
        console.error('❌ Erreur lors du chargement du profil:', error);
        if (error.status === 401) {
          this.error = 'Session expirée. Veuillez vous reconnecter.';
          setTimeout(() => {
            this.authService.logout();
            window.location.href = '/login';
          }, 2000);
        } else {
          this.error = 'Erreur lors du chargement du profil';
        }
        this.loading = false;
      }
    });
  }

  loadProfilePicture(): void {
    this.profileService.getProfilePicture().subscribe({
      next: (pictureUrl: string) => {
        this.profilePicture = pictureUrl ? `${pictureUrl}?t=${Date.now()}` : null;
        console.log('✅ Photo de profil chargée:', this.profilePicture);
      },
      error: (error: any) => {
        console.log('Aucune photo de profil trouvée');
        this.profilePicture = null;
      }
    });
  }

  toggleEdit(): void {
    this.isEditing = !this.isEditing;
    if (!this.isEditing) {
      this.loadUserProfile();
    }
  }

  togglePasswordChange(): void {
    this.isChangingPassword = !this.isChangingPassword;
    if (!this.isChangingPassword) {
      this.passwordForm.reset();
    }
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        this.error = 'Veuillez sélectionner un fichier image';
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        this.error = 'La taille du fichier doit être inférieure à 5MB';
        return;
      }
      this.selectedFile = file;
      const reader = new FileReader();
      reader.onload = (e) => {
        this.previewUrl = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  uploadProfilePicture(): void {
    if (!this.selectedFile) {
      this.error = 'Aucun fichier sélectionné';
      return;
    }
    this.loading = true;
    this.profileService.uploadProfilePicture(this.selectedFile).subscribe({
      next: (response: any) => {
        console.log('✅ Upload réussi:', response);
        this.success = response.message || 'Photo de profil mise à jour avec succès';
        const fileUrl = response.fileUrl;
        if (fileUrl && !fileUrl.startsWith('http')) {
          this.profilePicture = `${environment.apiUrl}${fileUrl}?t=${Date.now()}`;
          this.previewUrl = this.profilePicture;
        } else {
          this.profilePicture = fileUrl ? `${fileUrl}?t=${Date.now()}` : null;
          this.previewUrl = this.profilePicture;
        }
        this.selectedFile = null;
        this.loading = false;
        this.error = null;
      },
      error: (error: any) => {
        console.error('❌ Erreur upload photo:', error);
        if (error.status === 401) {
          this.error = 'Session expirée. Veuillez vous reconnecter.';
          setTimeout(() => {
            this.authService.logout();
            window.location.href = '/login';
          }, 2000);
        } else if (error.status === 400) {
          this.error = error.error?.message || 'Erreur: Fichier invalide ou trop grand';
        } else {
          this.error = error.error?.message || 'Erreur lors de la mise à jour de la photo de profil';
        }
        this.loading = false;
      }
    });
  }

  deleteProfilePicture(): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer votre photo de profil ?')) {
      this.loading = true;
      this.profileService.deleteProfilePicture().subscribe({
        next: (response: string) => {
          this.success = response || 'Photo de profil supprimée avec succès';
          this.profilePicture = null;
          this.previewUrl = null;
          this.loading = false;
        },
        error: (error: any) => {
          console.error('❌ Erreur suppression photo:', error);
          if (error.status === 401) {
            this.error = 'Session expirée. Veuillez vous reconnecter.';
            setTimeout(() => {
              this.authService.logout();
              window.location.href = '/login';
            }, 2000);
          } else {
            this.error = error.error?.message || 'Erreur lors de la suppression de la photo de profil';
          }
          this.loading = false;
        }
      });
    }
  }

  updateProfile(): void {
    if (this.profileForm.invalid) {
      this.error = 'Veuillez remplir tous les champs requis correctement';
      return;
    }
    this.loading = true;
    const profileData = {
      ...this.profileForm.value,
      phoneNumber: this.profileForm.value.phoneNumber || '0666394062',
      id: this.currentUser?.id,
      enabled: this.currentUser?.enabled,
      emailVerified: this.currentUser?.emailVerified,
      roles: this.currentUser?.roles
    };
    console.log('📤 Envoi des données de profil complètes:', profileData);
    this.profileService.updateProfile(profileData).subscribe({
      next: (updatedProfile: UserProfile) => {
        console.log('✅ Profil mis à jour:', updatedProfile);
        this.success = 'Profil mis à jour avec succès';
        this.currentUser = updatedProfile;
        this.isEditing = false;
        this.loading = false;
      },
      error: (error: any) => {
        console.error('❌ Erreur mise à jour profil:', error);
        if (error.status === 401) {
          this.error = 'Session expirée. Veuillez vous reconnecter.';
          setTimeout(() => {
            this.authService.logout();
            window.location.href = '/login';
          }, 2000);
        } else if (error.status === 403) {
          this.error = 'Vous n\'avez pas les permissions pour modifier ce profil.';
        } else if (error.status === 400) {
          this.error = error.error?.message || 'Données invalides. Vérifiez tous les champs obligatoires.';
        } else {
          this.error = error.error?.message || 'Erreur lors de la mise à jour du profil';
        }
        this.loading = false;
      }
    });
  }

  changePassword(): void {
    if (this.passwordForm.invalid) {
      this.error = 'Veuillez remplir tous les champs du mot de passe correctement';
      return;
    }
    this.loading = true;
    const passwordData = {
      currentPassword: this.passwordForm.get('currentPassword')?.value,
      newPassword: this.passwordForm.get('newPassword')?.value
    };
    console.log('📤 Changement de mot de passe...');
    this.profileService.changePassword(passwordData).subscribe({
      next: (message: string) => {
        console.log('✅ Mot de passe changé:', message);
        this.success = message || 'Mot de passe changé avec succès';
        this.passwordForm.reset();
        this.isChangingPassword = false;
        this.loading = false;
      },
      error: (error: any) => {
        console.error('❌ Erreur changement mot de passe:', error);
        if (error.status === 401) {
          this.error = 'Session expirée. Veuillez vous reconnecter.';
          setTimeout(() => {
            this.authService.logout();
            window.location.href = '/login';
          }, 2000);
        } else if (error.status === 400) {
          this.error = error.error?.message || 'Mot de passe actuel incorrect';
        } else {
          this.error = error.message || 'Erreur lors du changement de mot de passe';
        }
        this.loading = false;
      }
    });
  }

  passwordMatchValidator(group: FormGroup) {
    const newPassword = group.get('newPassword')?.value;
    const confirmPassword = group.get('confirmPassword')?.value;
    if (newPassword !== confirmPassword) {
      group.get('confirmPassword')?.setErrors({ mismatch: true });
      return { mismatch: true };
    }
    return null;
  }

  clearMessages(): void {
    this.error = null;
    this.success = null;
  }

  getErrorMessage(fieldName: string): string {
    const field = this.profileForm.get(fieldName);
    if (field?.errors && field.touched) {
      if (field.errors['required']) return `${fieldName} est requis`;
      if (field.errors['minlength']) return `${fieldName} doit contenir au moins ${field.errors['minlength'].requiredLength} caractères`;
      if (field.errors['email']) return 'Email invalide';
    }
    return '';
  }

  getPasswordErrorMessage(fieldName: string): string {
    const field = this.passwordForm.get(fieldName);
    if (field?.errors && field.touched) {
      if (field.errors['required']) return `Ce champ est requis`;
      if (field.errors['minlength']) return `Le mot de passe doit contenir au moins 8 caractères`;
      if (field.errors['mismatch']) return `Les mots de passe ne correspondent pas`;
    }
    return '';
  }

  resetForm(): void {
    if (this.currentUser) {
      this.profileForm.patchValue({
        firstName: this.currentUser.firstName || '',
        lastName: this.currentUser.lastName || '',
        email: this.currentUser.email || '',
        username: this.currentUser.username || '',
        phoneNumber: this.currentUser.phoneNumber || ''
      });
    } else {
      this.profileForm.reset();
    }
  }
}