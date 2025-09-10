import { Injectable, PLATFORM_ID, Inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, BehaviorSubject, throwError } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { isPlatformBrowser } from '@angular/common';
import { environment } from '../../../environments/environment';
import { LoginRequest } from '../models/login-request.model';
import { LoginResponse } from '../models/login-response.model';
import { RegisterRequest } from '../models/register-request.model';
import { UserProfile, UserRole } from '../models/user-profile.model';
import { ProfileService } from './profile.service';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly apiUrl = environment.apiUrl;
  private currentUserSubject = new BehaviorSubject<UserProfile | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();
  
  private rolesCache: string[] = [];
  private tokenPayloadCache: any = null;
  private lastTokenChecked: string | null = null;

  constructor(
    private http: HttpClient,
    private router: Router,
    private profileService: ProfileService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    console.log('🔧 AuthService initialized');
    console.log('🌐 API URL:', this.apiUrl);
    console.log('🔍 Platform is browser:', isPlatformBrowser(this.platformId));
    
    if (isPlatformBrowser(this.platformId)) {
      this.loadUserFromToken();
      // Subscribe to profile picture updates
      this.profileService.profilePictureUpdated$.subscribe(() => {
        this.refreshCurrentUser();
      });
    }
  }

  login(loginRequest: LoginRequest): Observable<LoginResponse> {
    const loginUrl = `${this.apiUrl}/auth/login`;
    
    console.log('🔐 === DÉBUT LOGIN ===');
    console.log('👤 Username:', loginRequest.username);
    console.log('🌐 URL complète:', loginUrl);
    console.log('📋 Environment API URL:', environment.apiUrl);
    
    return this.http.post<LoginResponse>(loginUrl, loginRequest)
      .pipe(
        tap(response => {
          console.log('✅ Réponse backend reçue:', response);
          
          const accessToken = response.accessToken || response.access_token;
          const refreshToken = response.refreshToken || response.refresh_token;
          
          if (accessToken && isPlatformBrowser(this.platformId)) {
            console.log('💾 Stockage du token...');
            this.setStorageItem('access_token', accessToken);
            
            if (refreshToken) {
              console.log('💾 Stockage du refresh token...');
              this.setStorageItem('refresh_token', refreshToken);
            }
            
            this.invalidateCache();
            
            if (response.user) {
              console.log('👤 Mise à jour utilisateur:', response.user);
              this.currentUserSubject.next(response.user);
            }
            
            console.log('✅ Token stocké et utilisateur mis à jour');
          } else {
            console.warn('⚠️ Réponse invalide:', {
              hasResponse: !!response,
              hasAccessToken: !!accessToken,
              isBrowser: isPlatformBrowser(this.platformId),
              responseKeys: Object.keys(response)
            });
          }
        }),
        catchError(this.handleError)
      );
  }

  private handleError = (error: HttpErrorResponse) => {
    console.error('❌ === ERREUR HTTP ===');
    console.error('Status:', error.status);
    console.error('Status Text:', error.statusText);
    console.error('URL:', error.url);
    console.error('Headers:', error.headers);
    console.error('Body:', error.error);
    console.error('Message:', error.message);
    console.error('Full error:', error);
    
    let errorMessage = 'Une erreur est survenue';
    
    if (error.error instanceof ErrorEvent) {
      console.error('🔴 Erreur côté client:', error.error.message);
      errorMessage = `Erreur réseau: ${error.error.message}`;
    } else {
      console.error('🔴 Erreur côté serveur:', error.status);
      switch (error.status) {
        case 0:
          errorMessage = 'Impossible de contacter le serveur. Vérifiez que le backend est démarré sur ' + this.apiUrl;
          break;
        case 401:
          errorMessage = 'Nom d\'utilisateur ou mot de passe incorrect.';
          break;
        case 403:
          errorMessage = 'Accès refusé. Compte désactivé.';
          break;
        case 404:
          errorMessage = `Endpoint non trouvé: ${error.url}`;
          break;
        case 500:
          errorMessage = 'Erreur interne du serveur.';
          break;
        default:
          errorMessage = `Erreur ${error.status}: ${error.statusText}`;
      }
    }
    
    console.error('📝 Message d\'erreur final:', errorMessage);
    return throwError(() => ({ ...error, friendlyMessage: errorMessage }));
  };

  register(registerRequest: RegisterRequest): Observable<UserProfile> {
    return this.http.post<UserProfile>(`${this.apiUrl}/auth/register`, registerRequest);
  }

  logout(): void {
    console.log('🚪 Déconnexion en cours...');
    
    if (isPlatformBrowser(this.platformId)) {
      this.removeStorageItem('access_token');
      this.removeStorageItem('refresh_token');
      this.removeStorageItem('user_data');
    }
    
    this.invalidateCache();
    this.currentUserSubject.next(null);
    
    const token = this.getStorageItem('access_token');
    if (token) {
      this.http.post(`${this.apiUrl}/auth/logout`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      }).subscribe({
        next: () => console.log('✅ Token invalidé côté serveur'),
        error: (err) => console.warn('⚠️ Erreur lors de l\'invalidation du token:', err)
      });
    }
    
    this.router.navigate(['/login']);
    console.log('✅ Déconnexion effectuée');
  }

  validateToken(): Observable<any> {
    return this.http.get(`${this.apiUrl}/auth/validate`);
  }

  getCurrentUserProfile(): Observable<UserProfile> {
    const headers = this.getAuthHeaders();
    return this.http.get<UserProfile>(`${this.apiUrl}/profile/me`, { headers })
      .pipe(
        tap(profile => {
          console.log('✅ Profil utilisateur récupéré depuis le backend:', profile);
          console.log('📋 Détails:', {
            id: profile.id,
            username: profile.username,
            firstName: profile.firstName,
            lastName: profile.lastName,
            email: profile.email,
            roles: profile.roles
          });
          
          this.invalidateCache();
          this.currentUserSubject.next(profile);
        }),
        catchError(error => {
          console.error('❌ Erreur lors de la récupération du profil:', error);
          console.error('📍 URL appelée:', `${this.apiUrl}/profile/me`);
          console.error('📋 Headers:', headers);
          
          if (error.status === 401 || error.status === 403) {
            this.logout();
          }
          return throwError(() => error);
        })
      );
  }

  private refreshCurrentUser(): void {
    if (this.isLoggedIn()) {
      this.getCurrentUserProfile().subscribe({
        next: (user) => {
          console.log('✅ Utilisateur rafraîchi:', user);
          this.currentUserSubject.next(user);
        },
        error: (error) => {
          console.error('❌ Erreur lors du rafraîchissement du profil:', error);
        }
      });
    }
  }

  public getAuthHeaders(): any {
    const token = this.getAccessToken();
    if (!token) {
      throw new Error('Token d\'accès non disponible');
    }
    
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
  }

  private loadUserFromToken(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const token = this.getStorageItem('access_token');
    if (token) {
      console.log('🔍 Token existant trouvé, validation...');
      this.validateToken().subscribe({
        next: () => {
          this.getCurrentUserProfile().subscribe({
            next: (user) => {
              console.log('✅ Utilisateur chargé depuis le token:', user);
              this.currentUserSubject.next(user);
            },
            error: () => {
              console.warn('❌ Impossible de charger le profil utilisateur');
              this.logout();
            }
          });
        },
        error: () => {
          console.warn('❌ Token invalide');
          this.logout();
        }
      });
    }
  }

  private invalidateCache(): void {
    this.rolesCache = [];
    this.tokenPayloadCache = null;
    this.lastTokenChecked = null;
    console.log('🗑️ Cache des rôles invalidé');
  }

  private getTokenPayload(): any {
    try {
      const token = this.getAccessToken();
      if (!token) return null;
      
      if (token === this.lastTokenChecked && this.tokenPayloadCache) {
        return this.tokenPayloadCache;
      }
      
      const payload = JSON.parse(atob(token.split('.')[1]));
      
      this.lastTokenChecked = token;
      this.tokenPayloadCache = payload;
      
      return payload;
    } catch (error) {
      console.error('❌ Erreur lors de la lecture du token:', error);
      return null;
    }
  }

  private setStorageItem(key: string, value: string): void {
    if (isPlatformBrowser(this.platformId)) {
      try {
        localStorage.setItem(key, value);
        console.log(`💾 ${key} stocké avec succès`);
      } catch (error) {
        console.warn('❌ Impossible de stocker le token:', error);
      }
    }
  }

  private getStorageItem(key: string): string | null {
    if (isPlatformBrowser(this.platformId)) {
      try {
        return localStorage.getItem(key);
      } catch (error) {
        console.warn('❌ Impossible de récupérer le token:', error);
        return null;
      }
    }
    return null;
  }

  private removeStorageItem(key: string): void {
    if (isPlatformBrowser(this.platformId)) {
      try {
        localStorage.removeItem(key);
        console.log(`🗑️ ${key} supprimé avec succès`);
      } catch (error) {
        console.warn('❌ Impossible de supprimer le token:', error);
      }
    }
  }

  isLoggedIn(): boolean {
    if (!isPlatformBrowser(this.platformId)) {
      return false;
    }
    
    const token = this.getStorageItem('access_token');
    const user = this.currentUserSubject.value;
    const isLoggedIn = !!(token && user);
    
    if (Math.random() < 0.1) {
      console.log('🔍 isLoggedIn check:', { hasToken: !!token, hasUser: !!user, result: isLoggedIn });
    }
    
    return isLoggedIn;
  }

  hasRole(role: string): boolean {
    if (this.rolesCache.length > 0) {
      const hasRole = this.rolesCache.includes(role);
      if (Math.random() < 0.1) {
        console.log(`🔑 hasRole("${role}") - Rôles (cache): [${this.rolesCache.join(', ')}] - Résultat: ${hasRole}`);
      }
      return hasRole;
    }
    
    const userRoles = this.getCurrentUserRoles();
    const hasRole = userRoles.includes(role);
    
    console.log(`🔑 hasRole("${role}") - Rôles: [${userRoles.join(', ')}] - Résultat: ${hasRole}`);
    return hasRole;
  }

  isAdministrator(): boolean {
    return this.hasRole(UserRole.ADMINISTRATOR);
  }

  isOperator(): boolean {
    return this.hasRole(UserRole.OPERATOR);
  }

  getCurrentUserRoles(): string[] {
    if (this.rolesCache.length > 0) {
      return this.rolesCache;
    }
    
    const user = this.currentUserSubject.value;
    
    if (Math.random() < 0.1) {
      console.log('🔍 getCurrentUserRoles - user:', user);
    }
    
    if (!user) {
      console.log('❌ Pas d\'utilisateur');
      return [];
    }
    
    let roles: string[] = [];
    
    if (user.roles && Array.isArray(user.roles)) {
      roles = user.roles;
      console.log('✅ Rôles trouvés dans user.roles:', roles);
    }
    else if ((user as any).role) {
      const singleRole = (user as any).role;
      roles = [singleRole];
      console.log('✅ Rôle unique trouvé dans user.role:', singleRole);
    }
    else {
      const payload = this.getTokenPayload();
      if (payload) {
        console.log('🎫 Payload du token:', payload);
        
        if (payload.realm_access?.roles) {
          roles = payload.realm_access.roles;
          console.log('✅ Rôles trouvés dans token.realm_access.roles:', roles);
        }
        else if (payload.roles) {
          roles = Array.isArray(payload.roles) ? payload.roles : [payload.roles];
          console.log('✅ Rôles trouvés dans token.roles:', roles);
        }
        else if (payload.authorities) {
          roles = Array.isArray(payload.authorities) ? payload.authorities : [payload.authorities];
          console.log('✅ Rôles trouvés dans token.authorities:', roles);
        }
      }
    }
    
    this.rolesCache = roles;
    
    if (roles.length === 0) {
      console.log('❌ Aucun rôle trouvé');
    }
    
    return roles;
  }

  getPrimaryRole(): string | null {
    const roles = this.getCurrentUserRoles();
    if (roles.length === 0) {
      return null;
    }
    
    if (roles.includes(UserRole.ADMINISTRATOR)) {
      return UserRole.ADMINISTRATOR;
    }
    if (roles.includes(UserRole.OPERATOR)) {
      return UserRole.OPERATOR;
    }
    
    return roles[0];
  }

  getAccessToken(): string | null {
    return this.getStorageItem('access_token');
  }

  getCurrentUser(): UserProfile | null {
    return this.currentUserSubject.value;
  }

  getAllUsers(): Observable<UserProfile[]> {
    return this.http.get<UserProfile[]>(`${this.apiUrl}/auth/admin/users`);
  }

  getUserById(userId: string): Observable<UserProfile> {
    return this.http.get<UserProfile>(`${this.apiUrl}/auth/admin/users/${userId}`);
  }

  deleteUser(userId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/auth/admin/users/${userId}`);
  }

  enableUser(userId: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/auth/admin/users/${userId}/enable`, {});
  }

  disableUser(userId: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/auth/admin/users/${userId}/disable`, {});
  }

  updateUser(userId: string, userData: Partial<RegisterRequest>): Observable<UserProfile> {
    console.log('🔄 Mise à jour utilisateur:', { userId, userData });
    
    return this.http.put<UserProfile>(`${this.apiUrl}/auth/admin/users/${userId}`, userData)
      .pipe(
        tap(response => {
          console.log('✅ Utilisateur mis à jour avec succès:', response);
          
          const currentUser = this.getCurrentUser();
          if (currentUser && currentUser.id === userId) {
            this.invalidateCache();
            this.currentUserSubject.next(response);
          }
        }),
        catchError(error => {
          console.error('❌ Erreur lors de la mise à jour:', error);
          return throwError(() => error);
        })
      );
  }

  searchUser(username?: string, email?: string): Observable<UserProfile> {
    const params: any = {};
    if (username) params.username = username;
    if (email) params.email = email;
    
    return this.http.get<UserProfile>(`${this.apiUrl}/auth/admin/users/search`, { params });
  }

  checkAvailability(username?: string, email?: string): Observable<{
    available?: boolean;
    usernameAvailable?: boolean; 
    emailAvailable?: boolean;
  }> {
    const params: any = {};
    if (username) params.username = username;
    if (email) params.email = email;
    
    return this.http.get<{
      available?: boolean;
      usernameAvailable?: boolean;
      emailAvailable?: boolean;
    }>(`${this.apiUrl}/auth/check-availability`, { params })
      .pipe(
        tap(response => {
          console.log('🔍 Availability check response:', response);
        }),
        catchError(error => {
          console.error('❌ Error checking availability:', error);
          return throwError(() => error);
        })
      );
  }

  getUserStatistics(): Observable<any> {
    return this.http.get(`${this.apiUrl}/auth/admin/statistics`);
  }
}