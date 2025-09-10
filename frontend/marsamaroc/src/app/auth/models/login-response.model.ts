// login-response.model.ts
import { UserProfile } from './user-profile.model';

export interface LoginResponse {
  // ⬅️ CORRECTION: Support des deux formats
  accessToken?: string;      // Format camelCase du backend
  access_token?: string;     // Format snake_case traditionnel
  refreshToken?: string;     // Format camelCase du backend
  refresh_token?: string;    // Format snake_case traditionnel
  tokenType: string;
  token_type?: string;
  expiresIn?: number;
  expires_in?: number;
  user?: UserProfile;
  error?: string;
}