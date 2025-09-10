// src/app/auth/services/profile-mapper.service.ts
import { Injectable } from '@angular/core';
import { KeycloakProfile } from 'keycloak-js';
import { UserProfile } from '../models/user-profile.model';
import { KeycloakService } from './keycloak.service';
import {
  convertKeycloakAttributes,
  getFirstAttributeValue,
  generateUniqueId,
  safeString,
  safeBoolean,
  formatFullName,
  generateInitials,
  validateEmail
} from '../../shared/utils/type-safe-utils';

@Injectable({
  providedIn: 'root'
})
export class ProfileMapperService {

  constructor(private keycloakService: KeycloakService) {}

  /**
   * Convertit un KeycloakProfile en UserProfile
   */
  mapKeycloakProfileToUserProfile(keycloakProfile: KeycloakProfile | null): UserProfile | null {
    if (!keycloakProfile) {
      return null;
    }

    // Obtenir les rôles depuis Keycloak
    const roles: string[] = [];
    if (this.keycloakService.isAdministrator()) {
      roles.push('ADMINISTRATOR');
    }
    if (this.keycloakService.isOperator()) {
      roles.push('OPERATOR');
    }

    // Convertir les attributs Keycloak en format attendu
    const convertedAttributes = convertKeycloakAttributes(keycloakProfile.attributes);

    return {
      id: safeString(keycloakProfile.id, generateUniqueId('user')),
      username: safeString(keycloakProfile.username),
      email: validateEmail(keycloakProfile.email),
      firstName: safeString(keycloakProfile.firstName),
      lastName: safeString(keycloakProfile.lastName),
      enabled: true, // Si l'utilisateur est connecté, il est enabled
      emailVerified: safeBoolean(keycloakProfile.emailVerified),
      roles: roles,
      attributes: convertedAttributes,
      createdTimestamp: Date.now(),
      phoneNumber: this.extractPhoneNumber(convertedAttributes),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }

  /**
   * Extrait le numéro de téléphone des attributs convertis
   */
  private extractPhoneNumber(attributes: { [key: string]: string[] }): string {
    const phoneKeys = ['phoneNumber', 'phone', 'mobile', 'telephone'];
    return getFirstAttributeValue(attributes, phoneKeys);
  }

  /**
   * Met à jour un UserProfile avec les dernières données Keycloak
   */
  updateUserProfileFromKeycloak(
    currentProfile: UserProfile | null, 
    keycloakProfile: KeycloakProfile | null
  ): UserProfile | null {
    if (!keycloakProfile) {
      return null;
    }

    const newProfile = this.mapKeycloakProfileToUserProfile(keycloakProfile);
    
    if (!newProfile) {
      return currentProfile;
    }

    // Conserver certaines données du profil existant si disponibles
    if (currentProfile) {
      // Conserver la date de création originale si elle existe
      if (currentProfile.createdTimestamp !== undefined) {
        newProfile.createdTimestamp = currentProfile.createdTimestamp;
      }
      if (currentProfile.createdAt) {
        newProfile.createdAt = currentProfile.createdAt;
      }
      
      // Conserver les attributs personnalisés existants et fusionner
      if (currentProfile.attributes && newProfile.attributes) {
        newProfile.attributes = {
          ...currentProfile.attributes,
          ...newProfile.attributes
        };
      } else if (currentProfile.attributes) {
        newProfile.attributes = currentProfile.attributes;
      }
    }

    return newProfile;
  }

  /**
   * Vérifie si un utilisateur a un rôle spécifique
   */
  hasRole(userProfile: UserProfile | null, role: string): boolean {
    if (!userProfile || !userProfile.roles) {
      return false;
    }
    return userProfile.roles.includes(role);
  }

  /**
   * Obtient les rôles d'un utilisateur sous forme de chaîne lisible
   */
  getUserRoleDisplay(userProfile: UserProfile | null): string {
    if (!userProfile || !userProfile.roles || userProfile.roles.length === 0) {
      return 'Utilisateur';
    }

    if (userProfile.roles.includes('ADMINISTRATOR')) {
      return 'Administrateur';
    }

    if (userProfile.roles.includes('OPERATOR')) {
      return 'Opérateur';
    }

    return userProfile.roles[0];
  }

  /**
   * Vérifie si le profil utilisateur est valide
   */
  isValidUserProfile(userProfile: UserProfile | null): boolean {
    return !!(
      userProfile &&
      userProfile.id &&
      userProfile.username &&
      userProfile.email
    );
  }

  /**
   * Obtient le nom d'affichage de l'utilisateur
   */
  getUserDisplayName(userProfile: UserProfile | null): string {
    if (!userProfile) {
      return 'Utilisateur';
    }

    // Essayer d'abord le nom complet
    const firstName = userProfile.firstName?.trim() || '';
    const lastName = userProfile.lastName?.trim() || '';
    
    if (firstName && lastName) {
      return `${firstName} ${lastName}`;
    }
    
    if (firstName) {
      return firstName;
    }
    
    if (lastName) {
      return lastName;
    }
    
    // Fallback sur le username
    return userProfile.username || 'Utilisateur';
  }

  /**
   * Génère les initiales de l'utilisateur
   */
  getUserInitials(userProfile: UserProfile | null): string {
    if (!userProfile) {
      return 'U';
    }
    
    const firstName = userProfile.firstName?.trim() || '';
    const lastName = userProfile.lastName?.trim() || '';
    const username = userProfile.username?.trim() || '';
    
    // Si on a prénom et nom
    if (firstName && lastName) {
      return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
    }
    
    // Si on a seulement le prénom
    if (firstName) {
      return firstName.substring(0, 2).toUpperCase();
    }
    
    // Si on a seulement le nom
    if (lastName) {
      return lastName.substring(0, 2).toUpperCase();
    }
    
    // Si on a seulement le username
    if (username) {
      return username.substring(0, 2).toUpperCase();
    }
    
    return 'U';
  }

  
  
  
}