// src/app/shared/types/error.types.ts
export interface HttpErrorResponse {
  status: number;
  statusText: string;
  error?: {
    error?: string;
    message?: string;
  };
  message?: string;
}

export interface ApiError {
  status?: number;
  statusText?: string;
  error?: {
    error?: string;
    message?: string;
  };
  message?: string;
}

/**
 * Type guard pour vérifier si une erreur est une HttpErrorResponse
 */
export function isHttpError(error: unknown): error is HttpErrorResponse {
  return typeof error === 'object' && 
         error !== null && 
         'status' in error && 
         typeof (error as any).status === 'number';
}

/**
 * Extrait un message d'erreur lisible à partir d'une erreur inconnue
 */
export function extractErrorMessage(error: unknown, defaultMessage = 'Une erreur est survenue'): string {
  if (isHttpError(error)) {
    return error.error?.error || 
           error.error?.message || 
           error.message || 
           `Erreur ${error.status}: ${error.statusText}` ||
           defaultMessage;
  }
  
  if (error instanceof Error) {
    return error.message;
  }
  
  if (typeof error === 'string') {
    return error;
  }
  
  return defaultMessage;
}

/**
 * Obtient le code de statut HTTP d'une erreur
 */
export function getErrorStatus(error: unknown): number | null {
  if (isHttpError(error)) {
    return error.status;
  }
  return null;
}