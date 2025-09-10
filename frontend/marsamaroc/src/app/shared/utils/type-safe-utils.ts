// src/app/shared/utils/type-safe-utils.ts

/**
 * Utilitaires pour la manipulation sûre des types TypeScript
 */

/**
 * Vérifie si une valeur est définie (pas null ni undefined)
 */
export function isDefined<T>(value: T | null | undefined): value is T {
  return value !== null && value !== undefined;
}

/**
 * Vérifie si une valeur est une chaîne non vide
 */
export function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

/**
 * Vérifie si une valeur est un tableau non vide
 */
export function isNonEmptyArray<T>(value: unknown): value is T[] {
  return Array.isArray(value) && value.length > 0;
}

/**
 * Vérifie si une valeur est un objet (pas null, pas array)
 */
export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    !(value instanceof Date)
  );
}

/**
 * Conversion sûre en string avec valeur par défaut
 */
export function safeString(value: unknown, defaultValue: string = ''): string {
  if (typeof value === 'string') {
    return value;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  return defaultValue;
}

/**
 * Conversion sûre en nombre avec valeur par défaut
 */
export function safeNumber(value: unknown, defaultValue: number = 0): number {
  if (typeof value === 'number' && !isNaN(value)) {
    return value;
  }
  if (typeof value === 'string') {
    const parsed = Number(value);
    return isNaN(parsed) ? defaultValue : parsed;
  }
  return defaultValue;
}

/**
 * Conversion sûre en boolean
 */
export function safeBoolean(value: unknown, defaultValue: boolean = false): boolean {
  if (typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'string') {
    return value.toLowerCase() === 'true';
  }
  if (typeof value === 'number') {
    return value !== 0;
  }
  return defaultValue;
}

/**
 * Obtient une propriété d'objet de manière sûre
 */
export function safeGet<T extends Record<string, unknown>, K extends keyof T>(
  obj: T | null | undefined,
  key: K,
  defaultValue?: T[K]
): T[K] | undefined {
  if (!obj || typeof obj !== 'object') {
    return defaultValue;
  }
  return obj[key] ?? defaultValue;
}

/**
 * Convertit les attributs Keycloak en format attendu
 */
export function convertKeycloakAttributes(
  attributes?: Record<string, unknown>
): { [key: string]: string[] } {
  const result: { [key: string]: string[] } = {};
  
  if (!isPlainObject(attributes)) {
    return result;
  }
  
  Object.keys(attributes).forEach(key => {
    const value = attributes[key];
    
    if (isNonEmptyArray(value)) {
      result[key] = value.map(v => safeString(v));
    } else if (isDefined(value)) {
      result[key] = [safeString(value)];
    }
  });
  
  return result;
}

/**
 * Extrait la première valeur d'un attribut converti
 */
export function getFirstAttributeValue(
  attributes: { [key: string]: string[] } | undefined,
  keys: string[]
): string {
  if (!attributes) {
    return '';
  }
  
  for (const key of keys) {
    const values = attributes[key];
    if (isNonEmptyArray(values)) {
      return values[0];
    }
  }
  
  return '';
}

/**
 * Génère un ID unique
 */
export function generateUniqueId(prefix: string = 'id'): string {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substr(2, 9);
  return `${prefix}_${timestamp}_${randomPart}`;
}

/**
 * Nettoie et valide une adresse email
 */
export function validateEmail(email: unknown): string {
  const emailStr = safeString(email).toLowerCase().trim();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(emailStr) ? emailStr : '';
}

/**
 * Formate un nom complet à partir du prénom et nom
 */
export function formatFullName(
  firstName?: string | null,
  lastName?: string | null
): string {
  const first = safeString(firstName).trim();
  const last = safeString(lastName).trim();
  
  if (first && last) {
    return `${first} ${last}`;
  }
  
  return first || last || '';
}

/**
 * Génère les initiales à partir d'un nom complet
 */
export function generateInitials(
  firstName?: string | null,
  lastName?: string | null,
  username?: string | null
): string {
  const first = safeString(firstName).trim();
  const last = safeString(lastName).trim();
  const user = safeString(username).trim();
  
  if (first && last) {
    return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
  }
  
  if (first) {
    return first.substring(0, 2).toUpperCase();
  }
  
  if (user) {
    return user.substring(0, 2).toUpperCase();
  }
  
  return 'U';
}