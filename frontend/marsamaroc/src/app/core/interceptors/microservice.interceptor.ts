import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError, timeout, retry } from 'rxjs';
import { MicroserviceManagerService } from '../services/microservice-manager.service';

export const microserviceInterceptor: HttpInterceptorFn = (req, next) => {
  const microserviceManager = inject(MicroserviceManagerService);

  // Ajouter des headers communs pour les microservices
  const modifiedReq = req.clone({
    setHeaders: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest'
    }
  });

  return next(modifiedReq).pipe(
    catchError((error: HttpErrorResponse) => {
      console.error('Erreur microservice:', error);
      
      // Log de l'erreur pour monitoring
      if (error.status === 0) {
        console.error('Service non disponible - Vérifiez la connectivité');
      } else if (error.status >= 500) {
        console.error('Erreur serveur - Service en cours de maintenance');
      }
      
      return throwError(() => error);
    })
  );
};