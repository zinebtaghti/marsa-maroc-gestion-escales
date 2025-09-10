import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, throwError, of, Subject } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { UserProfile } from '../models/user-profile.model';

@Injectable({
  providedIn: 'root'
})
export class ProfileService {
  private readonly apiUrl = environment.apiUrl;
  private profilePictureUpdatedSource = new Subject<string>(); // Subject to emit new picture URL
  profilePictureUpdated$ = this.profilePictureUpdatedSource.asObservable(); // Observable for subscribers

  constructor(private http: HttpClient) {}

  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem('access_token');
    return new HttpHeaders({
      'Authorization': `Bearer ${token}`
      // Ne pas définir Content-Type pour FormData, le navigateur le fait automatiquement
    });
  }

  updateProfile(profile: UserProfile): Observable<UserProfile> {
    return this.http.put<UserProfile>(
      `${this.apiUrl}/profile/me`,
      profile,
      { headers: this.getAuthHeaders() }
    ).pipe(
      catchError(error => {
        console.error('Erreur lors de la mise à jour du profil:', error);
        return throwError(() => new Error(error.error?.message || 'Erreur lors de la mise à jour du profil'));
      })
    );
  }

  changePassword(passwordData: any): Observable<string> {
    return this.http.put<{ message: string }>(
      `${this.apiUrl}/profile/me/password`,
      passwordData,
      { headers: this.getAuthHeaders() }
    ).pipe(
      map(response => {
        console.log('Password change response:', response);
        return response.message;
      }),
      catchError(error => {
        console.error('Erreur lors du changement de mot de passe:', error);
        return throwError(() => new Error(error.error?.message || 'Erreur lors du changement de mot de passe'));
      })
    );
  }

  uploadProfilePicture(file: File): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);

    return this.http.post(
      `${this.apiUrl}/profile/me/profile-picture`,
      formData,
      {
        headers: this.getAuthHeaders(),
        responseType: 'json'
      }
    ).pipe(
      map(response => {
        console.log('Réponse de l\'upload:', response);
        return response;
      }),
      tap((response: any) => {
        const fileUrl = response.fileUrl || '';
        const fullUrl = fileUrl && !fileUrl.startsWith('http') ? `${this.apiUrl}${fileUrl}` : fileUrl;
        this.profilePictureUpdatedSource.next(fullUrl); // Emit the new profile picture URL
      }),
      catchError(error => {
        console.error('Erreur lors de l\'upload de la photo:', error);
        return throwError(() => new Error(error.error?.message || 'Erreur lors de l\'upload de la photo'));
      })
    );
  }

  getProfilePicture(): Observable<string> {
    return this.http.get<{ fileUrl: string }>(
      `${this.apiUrl}/profile/me/profile-picture`,
      { headers: this.getAuthHeaders() }
    ).pipe(
      map(response => {
        console.log('Réponse getProfilePicture:', response);
        const fileUrl = response.fileUrl || '';
        if (fileUrl && !fileUrl.startsWith('http')) {
          return `${this.apiUrl}${fileUrl}`;
        }
        return fileUrl;
      }),
      catchError(error => {
        console.log('Aucune photo de profil trouvée ou accès refusé:', error);
        return of('');
      })
    );
  }

  deleteProfilePicture(): Observable<string> {
    return this.http.delete<string>(
      `${this.apiUrl}/profile/me/profile-picture`,
      { headers: this.getAuthHeaders(), responseType: 'text' as 'json' }
    ).pipe(
      tap(() => {
        this.profilePictureUpdatedSource.next(''); // Emit empty string on deletion
      }),
      catchError(error => {
        console.error('Erreur lors de la suppression de la photo:', error);
        return throwError(() => new Error(error.error?.message || 'Erreur lors de la suppression de la photo'));
      })
    );
  }

  getUserStatistics(): Observable<any> {
    return this.http.get(
      `${this.apiUrl}/profile/statistics`,
      { headers: this.getAuthHeaders() }
    ).pipe(
      catchError(error => {
        console.error('Erreur lors de la récupération des statistiques:', error);
        return throwError(() => new Error(error.error?.message || 'Erreur lors de la récupération des statistiques'));
      })
    );
  }
}