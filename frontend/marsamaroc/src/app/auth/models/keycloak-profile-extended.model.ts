// src/app/auth/models/keycloak-profile-extended.model.ts
import { KeycloakProfile } from 'keycloak-js';
import { UserProfile } from './user-profile.model';

/**
 * Interface étendue qui combine KeycloakProfile avec UserProfile
 * pour résoudre les problèmes de compatibilité de types
 */
export interface ExtendedKeycloakProfile extends KeycloakProfile {
  roles?: string[];
  id?: string;
  enabled?: boolean;
  emailVerified?: boolean;
  attributes?: { [key: string]: string[] };
  createdTimestamp?: number;
  phoneNumber?: string;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Fonction utilitaire pour convertir un KeycloakProfile en UserProfile
 * @deprecated Utilisez ProfileMapperService.mapKeycloakProfileToUserProfile() à la place
 */
export function keycloakProfileToUserProfile(keycloakProfile: KeycloakProfile | null): UserProfile | null {
  if (!keycloakProfile) {
    return null;
  }

  // Convertir les attributs de manière sûre
  const convertedAttributes: { [key: string]: string[] } = {};
  if (keycloakProfile.attributes) {
    Object.keys(keycloakProfile.attributes).forEach(key => {
      const value = keycloakProfile.attributes![key];
      if (Array.isArray(value)) {
        convertedAttributes[key] = value.map(v => String(v));
      } else if (value !== null && value !== undefined) {
        convertedAttributes[key] = [String(value)];
      }
    });
  }

  // Extraire le numéro de téléphone de manière sûre
  const extractPhoneNumber = (attrs?: Record<string, unknown>): string => {
    if (!attrs) return '';
    
    const phoneKeys = ['phoneNumber', 'phone', 'mobile', 'telephone'];
    for (const key of phoneKeys) {
      const value = attrs[key];
      if (value) {
        if (Array.isArray(value) && value.length > 0) {
          return String(value[0]);
        }
        if (typeof value === 'string') {
          return value;
        }
        return String(value);
      }
    }
    return '';
  };

  return {
    id: keycloakProfile.id || `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    username: keycloakProfile.username || '',
    email: keycloakProfile.email || '',
    firstName: keycloakProfile.firstName || '',
    lastName: keycloakProfile.lastName || '',
    enabled: true, // Par défaut, si l'utilisateur est connecté
    emailVerified: keycloakProfile.emailVerified || false,
    roles: [], // Sera rempli par le service Keycloak
    attributes: convertedAttributes,
    createdTimestamp: Date.now(),
    phoneNumber: extractPhoneNumber(keycloakProfile.attributes),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}