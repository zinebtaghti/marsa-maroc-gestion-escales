import { Injectable, PLATFORM_ID, Inject } from '@angular/core';
import { KeycloakService as NgKeycloakService } from 'keycloak-angular';
import { KeycloakProfile } from 'keycloak-js';
import { BehaviorSubject, Observable } from 'rxjs';
import { isPlatformBrowser } from '@angular/common';

@Injectable({
  providedIn: 'root'
})
export class KeycloakService {
  private userProfileSubject = new BehaviorSubject<KeycloakProfile | null>(null);
  public userProfile$ = this.userProfileSubject.asObservable();

  constructor(
    private keycloak: NgKeycloakService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    if (isPlatformBrowser(this.platformId)) {
      this.loadUserProfile();
    }
  }

  async loadUserProfile(): Promise<void> {
    if (isPlatformBrowser(this.platformId) && this.keycloak.isLoggedIn()) {
      try {
        const profile = await this.keycloak.loadUserProfile();
        this.userProfileSubject.next(profile);
      } catch (error) {
        console.error('Error loading user profile:', error);
      }
    }
  }

  public isLoggedIn(): boolean {
    if (!isPlatformBrowser(this.platformId)) {
      return false;
    }
    return this.keycloak.isLoggedIn();
  }

  public getToken(): string | undefined {
    if (!isPlatformBrowser(this.platformId)) {
      return undefined;
    }
    
    try {
      const keycloakInstance = this.keycloak.getKeycloakInstance();
      return keycloakInstance?.token;
    } catch (error) {
      console.error('Error getting token:', error);
      return undefined;
    }
  }

  public getUsername(): string | undefined {
    if (!isPlatformBrowser(this.platformId)) {
      return undefined;
    }
    return this.keycloak.getUsername();
  }

  public getUserRoles(): string[] {
    if (!isPlatformBrowser(this.platformId)) {
      return [];
    }
    return this.keycloak.getUserRoles();
  }

  public hasRole(role: string): boolean {
    if (!isPlatformBrowser(this.platformId)) {
      return false;
    }
    return this.keycloak.isUserInRole(role);
  }

  public isAdministrator(): boolean {
    return this.hasRole('ADMINISTRATOR');
  }

  public isOperator(): boolean {
    return this.hasRole('OPERATOR');
  }

  public login(): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) {
      return Promise.reject('Login not available on server side');
    }
    
    // Redirection simple vers dashboard uniquement
    return this.keycloak.login({
      redirectUri: window.location.origin + '/dashboard'
    });
  }

   public logout(): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) {
      return Promise.reject('Logout not available on server side');
    }
    
    return this.keycloak.logout(window.location.origin);
  }

  public register(): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) {
      return Promise.reject('Register not available on server side');
    }
    
    return this.keycloak.register({
      redirectUri: window.location.origin + '/dashboard'
    });
  }

  public getAccountManagementUrl(): string {
    if (!isPlatformBrowser(this.platformId)) {
      return '';
    }
    
    try {
      return this.keycloak.getKeycloakInstance().createAccountUrl();
    } catch (error) {
      console.error('Error getting account URL:', error);
      return '';
    }
  }

  public updateToken(minValidity: number = 5): Promise<boolean> {
    if (!isPlatformBrowser(this.platformId)) {
      return Promise.resolve(false);
    }
    
    return this.keycloak.updateToken(minValidity);
  }
}