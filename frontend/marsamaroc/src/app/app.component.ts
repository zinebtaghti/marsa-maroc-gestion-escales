// src/app/app.component.ts - CORRIGÉ POUR UTILISER AUTHSERVICE SEULEMENT
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { filter, takeUntil } from 'rxjs/operators';
import { Subject } from 'rxjs';

import { NavigationBarComponent } from './shared/components/navigation-bar/navigation-bar.component';
import { AuthService } from './auth/services/auth.service'; // ✅ UTILISER AUTHSERVICE SEULEMENT
import { UserProfile } from './auth/models/user-profile.model';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule, 
    RouterOutlet, 
    NavigationBarComponent
  ],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnInit, OnDestroy {
  title = 'marsa-maroc-escales';
  isLoggedIn = false;
  userProfile: UserProfile | null = null;
  showNavigation = true;
  
  // DEBUG - Propriétés supplémentaires
  authServiceStatus = false;
  tokenExists = false;
  
  // Routes où la navigation ne doit pas être affichée
  private hideNavigationRoutes = ['/login', '/register', '/'];
  private destroy$ = new Subject<void>();

  constructor(
    private authService: AuthService, // ✅ UTILISER AUTHSERVICE SEULEMENT
    public router: Router
  ) {
    console.log('🔧 AppComponent constructor called - AUTHSERVICE ONLY');
  }

  ngOnInit(): void {
    console.log('🔧 AppComponent ngOnInit called - AUTHSERVICE ONLY');
    
    // DEBUG - Vérifier l'état AuthService
    this.debugAuthServiceState();
    
    // Vérifier l'état de connexion initial
    this.checkAuthStatus();
    
    // Observer les changements de route
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd),
      takeUntil(this.destroy$)
    ).subscribe((event: NavigationEnd) => {
      console.log('🔧 Route changed to:', event.url);
      this.updateNavigationVisibility(event.url);
    });

    // ✅ Observer les changements d'état d'authentification via AuthService
    this.authService.currentUser$
      .pipe(takeUntil(this.destroy$))
      .subscribe(profile => {
        console.log('🔧 User profile changed (AuthService):', profile);
        this.userProfile = profile;
        this.checkAuthStatus();
      });

    // Vérifier l'état initial
    this.updateNavigationVisibility(this.router.url);
    
    // DEBUG FINAL avec plus d'infos
    setTimeout(() => {
      this.debugFinalState();
    }, 1000);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private debugAuthServiceState(): void {
    console.log('🔧 === DEBUG AUTHSERVICE ÉTAT ===');
    console.log('AuthService instance:', this.authService);
    
    try {
      // Vérifier les propriétés de base
      this.authServiceStatus = this.authService.isLoggedIn();
      console.log('🔧 authService.isLoggedIn():', this.authServiceStatus);
      
      // Vérifier le token
      const token = this.authService.getAccessToken();
      this.tokenExists = !!token;
      console.log('🔧 AuthService token exists:', this.tokenExists);
      console.log('🔧 Token (first 50 chars):', token?.substring(0, 50));
      
      // Vérifier l'utilisateur actuel
      const currentUser = this.authService.getCurrentUser();
      console.log('🔧 AuthService current user:', currentUser);
      
      // Vérifier les rôles si utilisateur connecté
      if (currentUser) {
        console.log('🔧 User roles:', this.authService.getCurrentUserRoles());
        console.log('🔧 Is Administrator:', this.authService.isAdministrator());
        console.log('🔧 Is Operator:', this.authService.isOperator());
      }
      
    } catch (error) {
      console.error('🔧 Erreur debug AuthService:', error);
    }
  }

  public debugFinalState(): void {
    console.log('🔧 === ÉTAT FINAL DÉTAILLÉ (AUTHSERVICE ONLY) ===');
    console.log('isLoggedIn:', this.isLoggedIn);
    console.log('showNavigation:', this.showNavigation);
    console.log('currentRoute:', this.router.url);
    console.log('authService.isLoggedIn():', this.authService.isLoggedIn());
    console.log('userProfile:', this.userProfile);
    console.log('tokenExists:', this.tokenExists);
    console.log('authServiceStatus:', this.authServiceStatus);
    
    // Essayer de forcer la récupération du profil si token existe mais pas de profil
    if (this.tokenExists && !this.userProfile) {
      console.log('🔧 Token existe mais pas de profil - tentative de récupération...');
      this.authService.getCurrentUserProfile().subscribe({
        next: (profile) => {
          console.log('🔧 Profil chargé manuellement:', profile);
          this.userProfile = profile;
          this.checkAuthStatus();
        },
        error: (error) => {
          console.error('🔧 Erreur chargement profil:', error);
        }
      });
    }
  }

  // ✅ SIMPLIFIER LA VÉRIFICATION D'AUTHENTIFICATION
  private checkAuthStatus(): void {
    console.log('🔧 checkAuthStatus called (AuthService only)');
    
    // Utiliser UNIQUEMENT AuthService
    this.authServiceStatus = this.authService.isLoggedIn();
    this.tokenExists = !!this.authService.getAccessToken();
    
    console.log('🔧 authService.isLoggedIn():', this.authServiceStatus);
    console.log('🔧 token exists:', this.tokenExists);
    console.log('🔧 userProfile exists:', !!this.userProfile);
    
    // ✅ Logique simplifiée : connecté SI token ET utilisateur
    this.isLoggedIn = this.authServiceStatus && !!this.userProfile;
    
    console.log('🔧 Final isLoggedIn:', this.isLoggedIn);
    
    if (this.isLoggedIn) {
      // Rediriger vers le dashboard si connecté et sur la page d'accueil
      if (this.router.url === '/' || this.router.url === '/login') {
        console.log('🔧 Redirecting to dashboard from:', this.router.url);
        this.router.navigate(['/dashboard']);
      }
    }
    
    // Mettre à jour la visibilité de la navigation
    this.updateNavigationVisibility(this.router.url);
  }

  private updateNavigationVisibility(url: string): void {
    console.log('🔧 updateNavigationVisibility called with url:', url);
    
    const shouldHideBasedOnRoute = this.hideNavigationRoutes.some(route => 
      url === route || url.startsWith(route + '?') || url.startsWith(route + '#')
    );
    
    console.log('🔧 shouldHideBasedOnRoute:', shouldHideBasedOnRoute);
    console.log('🔧 isLoggedIn:', this.isLoggedIn);
    
    // ✅ Logique simplifiée pour la navigation
    this.showNavigation = !shouldHideBasedOnRoute && this.isLoggedIn;
    
    console.log('🔧 showNavigation result:', this.showNavigation);
  }

  // ✅ MÉTHODES DE DEBUG SIMPLIFIÉES
  forceLogin(): void {
    console.log('🔧 Force login called - redirection vers /login');
    this.router.navigate(['/login']);
  }

  forceNavigationShow(): void {
    console.log('🔧 Force navigation show');
    this.showNavigation = true;
  }

  // ✅ FORCER LE RECHARGEMENT DU PROFIL
  forceReloadProfile(): void {
    console.log('🔧 Force reload profile');
    if (this.authService.getAccessToken()) {
      this.authService.getCurrentUserProfile().subscribe({
        next: (profile) => {
          console.log('✅ Profil rechargé:', profile);
          this.userProfile = profile;
          this.checkAuthStatus();
        },
        error: (error) => {
          console.error('❌ Erreur rechargement profil:', error);
        }
      });
    } else {
      console.warn('⚠️ Pas de token pour recharger le profil');
    }
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}