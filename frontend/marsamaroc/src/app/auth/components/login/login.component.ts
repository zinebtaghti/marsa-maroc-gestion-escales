import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { LoginRequest } from '../../models/login-request.model';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements OnInit {
  loginForm: FormGroup;
  loading = false;
  error: string | null = null;

  constructor(
    private formBuilder: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.loginForm = this.formBuilder.group({
      username: ['', [Validators.required]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      rememberMe: [false]
    });
  }

  ngOnInit(): void {
    console.log('🔍 LoginComponent initialized');
    console.log('🌐 Environment API URL:', environment.apiUrl);
    
    // Rediriger vers home si déjà connecté
    if (this.authService.isLoggedIn()) {
      console.log('✅ Utilisateur déjà connecté, redirection vers /home');
      this.router.navigate(['/home']);
    }
  }

  async onSubmit(): Promise<void> {
    if (this.loginForm.valid) {
      this.loading = true;
      this.error = null;

      const loginRequest: LoginRequest = {
        username: this.loginForm.value.username,
        password: this.loginForm.value.password
      };

      try {
        console.log('🔐 Tentative de connexion pour:', loginRequest.username);
        
        const response = await this.authService.login(loginRequest).toPromise();
        
        if (response && response.accessToken) {
          console.log('✅ Connexion réussie pour:', response.user?.username);
          console.log('👤 Utilisateur connecté:', {
            id: response.user?.id,
            username: response.user?.username,
            firstName: response.user?.firstName,
            lastName: response.user?.lastName,
            roles: response.user?.roles
          });
          
          // Redirection vers la page d'accueil
          this.router.navigate(['/home']);
        } else {
          console.error('❌ Réponse invalide du serveur:', response);
          this.error = 'Réponse invalide du serveur.';
        }
        
      } catch (error: any) {
        console.error('❌ Erreur de connexion:', error);
        
        // Gestion des différents types d'erreurs
        if (error.status === 401) {
          this.error = 'Nom d\'utilisateur ou mot de passe incorrect.';
        } else if (error.status === 403) {
          this.error = 'Compte désactivé. Contactez votre administrateur.';
        } else if (error.status === 0) {
          this.error = 'Impossible de contacter le serveur. Vérifiez votre connexion internet.';
        } else if (error.status === 404) {
          this.error = 'Service d\'authentification non disponible.';
        } else if (error.status >= 500) {
          this.error = 'Erreur du serveur. Veuillez réessayer plus tard.';
        } else {
          this.error = `Erreur de connexion (${error.status}). Veuillez réessayer.`;
        }
        
        console.error('📋 Détails de l\'erreur:', {
          status: error.status,
          statusText: error.statusText,
          url: error.url,
          message: error.message
        });
        
      } finally {
        this.loading = false;
      }
    } else {
      console.warn('⚠️ Formulaire invalide');
      this.markFormGroupTouched();
    }
  }

  onForgotPassword(): void {
    console.log('🔗 Redirection vers la page de récupération de mot de passe');
    const accountUrl = 'http://localhost:8080/realms/marsa-maroc/account';
    window.open(accountUrl, '_blank');
  }

  onCreateAccount(): void {
    console.log('🔗 Redirection vers la page d\'inscription');
    this.router.navigate(['/register']);
  }

  private markFormGroupTouched(): void {
    Object.keys(this.loginForm.controls).forEach(key => {
      this.loginForm.get(key)?.markAsTouched();
    });
  }

  private isValidEmailOrUsername(value: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(value) || (value.length >= 3 && !value.includes('@'));
  }

  // Getters pour faciliter l'accès aux controls du formulaire
  get username() { return this.loginForm.get('username'); }
  get password() { return this.loginForm.get('password'); }
  get rememberMe() { return this.loginForm.get('rememberMe'); }

  // Méthodes pour afficher les erreurs de validation
  getUsernameError(): string {
    const control = this.username;
    if (control?.errors && control.touched) {
      if (control.errors['required']) {
        return 'Le nom d\'utilisateur est requis';
      }
    }
    return '';
  }

  getPasswordError(): string {
    const control = this.password;
    if (control?.errors && control.touched) {
      if (control.errors['required']) {
        return 'Le mot de passe est requis';
      }
      if (control.errors['minlength']) {
        return 'Le mot de passe doit contenir au moins 6 caractères';
      }
    }
    return '';
  }
}