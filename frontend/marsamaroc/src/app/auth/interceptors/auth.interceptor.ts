// src/app/auth/interceptors/auth.interceptor.ts
import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { PLATFORM_ID } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { environment } from '../../../environments/environment';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const platformId = inject(PLATFORM_ID);
  const authService = inject(AuthService);

  let authReq = req;

  // 🔥 CORRECTION : Vérifier si c'est une requête vers notre API
  const isApiRequest = req.url.startsWith(environment.apiUrl) || 
                      req.url.includes('/auth/') || 
                      req.url.includes('/api/');

  // Endpoints qui n'ont pas besoin de token
  const publicEndpoints = [
    '/auth/login',
    '/auth/refresh', 
    '/auth/check-availability',
    '/actuator/health'
  ];

  const isPublicEndpoint = publicEndpoints.some(endpoint => req.url.includes(endpoint));

  console.log('🔍 AuthInterceptor Debug:');
  console.log('  - URL:', req.url);
  console.log('  - Is API Request:', isApiRequest);
  console.log('  - Is Public Endpoint:', isPublicEndpoint);

  // Ajouter le token aux requêtes API (sauf endpoints publics)
  if (isPlatformBrowser(platformId) && isApiRequest && !isPublicEndpoint) {
    const token = authService.getAccessToken();
    
    console.log('  - Token présent:', !!token);
    
    if (token) {
      authReq = req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`
        }
      });
      console.log('  ✅ Token ajouté aux headers');
    } else {
      console.log('  ⚠️ Aucun token disponible pour cette requête protégée');
    }
  }

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      console.error('❌ HTTP Error:', error.status, error.message);
      
      if (error.status === 401 && isPlatformBrowser(platformId)) {
        console.log('🚨 401 Unauthorized - Redirection vers login');
        authService.logout();
        router.navigate(['/login']);
      }
      return throwError(() => error);
    })
  );
};