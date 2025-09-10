// src/app/app.config.ts - Configuration corrigée avec animations
import { ApplicationConfig, importProvidersFrom, APP_INITIALIZER, PLATFORM_ID, inject } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async'; // ✅ AJOUTER
import { KeycloakAngularModule, KeycloakService } from 'keycloak-angular';
import { isPlatformBrowser } from '@angular/common';

import { routes } from './app.routes';
import { keycloakConfig } from './core/config/keycloak.config';
import { authInterceptor } from './auth/interceptors/auth.interceptor';

function initializeKeycloak(keycloak: KeycloakService) {
  return () => {
    const platformId = inject(PLATFORM_ID);
    
    if (isPlatformBrowser(platformId)) {
      return keycloak.init({
        config: keycloakConfig,
        initOptions: {
          onLoad: undefined, // ⬅️ Pas d'auto-login
          checkLoginIframe: false,
          checkLoginIframeInterval: 0,
          enableLogging: true,
          flow: 'standard',
          responseMode: 'query',
          pkceMethod: 'S256'
        },
        enableBearerInterceptor: false,
        bearerExcludedUrls: ['/assets']
      });
    } else {
      return Promise.resolve();
    }
  };
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor])), // ✅ HTTP déjà configuré
    provideAnimationsAsync(), // ✅ AJOUTER - Support animations pour @slideInOut
    importProvidersFrom(KeycloakAngularModule),
    {
      provide: APP_INITIALIZER,
      useFactory: initializeKeycloak,
      multi: true,
      deps: [KeycloakService]
    }
  ]
};