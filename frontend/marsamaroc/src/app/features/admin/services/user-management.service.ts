import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, BehaviorSubject, throwError, forkJoin, of } from 'rxjs';
import { tap, map, catchError, switchMap } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../auth/services/auth.service';
import { 
  UserProfile, 
  UserProfileWithTerminal, 
  DetailedUserStatistics, 
  UserFilters, 
  UserBackendResponse, 
  UserStatisticsResponse,
  TerminalWithPort
} from '../../../auth/models/user-profile.model';
import { RegisterRequest } from '../../../auth/models/register-request.model';
import { TerminalService } from '../../terminals/services/terminal.service';
import { PortService } from '../../ports/services/port.service';

@Injectable({
  providedIn: 'root'
})
export class UserManagementService {
  private readonly apiUrl = environment.apiUrl;
  
  private usersSubject = new BehaviorSubject<UserProfileWithTerminal[]>([]);
  public users$ = this.usersSubject.asObservable();
  
  private statsSubject = new BehaviorSubject<DetailedUserStatistics | null>(null);
  public stats$ = this.statsSubject.asObservable();
  
  private terminalsCache = new Map<number, any>();
  private portsCache = new Map<number, any>();

  constructor(
    private http: HttpClient,
    private authService: AuthService,
    private terminalService: TerminalService,
    private portService: PortService
  ) {}

  getUsers(filter?: UserFilters): Observable<UserProfileWithTerminal[]> {
    const params: any = {};
    if (filter) {
      if (filter.role) params.role = filter.role;
      if (filter.status) params.status = filter.status;
      if (filter.search) params.search = filter.search;
    }
    return this.http.get<any>(`${this.apiUrl}/auth/admin/users`, { params })
      .pipe(
        switchMap((backendResponse: any) => {
          console.log('📥 Réponse brute du backend:', backendResponse);
          const backendUsers: UserBackendResponse[] = Array.isArray(backendResponse)
            ? backendResponse
            : (backendResponse?.users && Array.isArray(backendResponse.users))
              ? backendResponse.users
              : [];
          console.log('📥 Utilisateurs normalisés:', backendUsers.length);
          backendUsers.forEach((user, index) => {
            console.log(`👤 Utilisateur ${index + 1}:`, {
              username: user.username,
              role: user.role,
              roles: user.roles
            });
          });
          return this.enrichUsersWithTerminalData(backendUsers);
        }),
        tap(users => {
          this.usersSubject.next(users);
          console.log('📊 Utilisateurs enrichis:', users);
          users.forEach(user => {
            console.log(`✅ ${user.username} - Rôles finaux:`, user.roles);
          });
        })
      );
  }
getUserProfilePicture(userId: string): Observable<string> {
  return this.http.get<{ fileUrl: string }>(
    `${this.apiUrl}/profile/${userId}/profile-picture`,
    { headers: this.authService.getAuthHeaders() }
  ).pipe(
    map(response => {
      console.log('Réponse getUserProfilePicture:', response);
      const fileUrl = response.fileUrl || '';
      
      // CORRECTION : Ne pas construire d'URL complète si fileUrl est vide
      if (!fileUrl || fileUrl.trim() === '') {
        console.log(`Aucune photo de profil trouvée pour l'utilisateur ${userId}`);
        return '';
      }
      
      // CORRECTION : Si l'URL commence déjà par http/https, la retourner telle quelle
      if (fileUrl.startsWith('http://') || fileUrl.startsWith('https://')) {
        return fileUrl;
      }
      
      // CORRECTION : Construire l'URL complète seulement si elle commence par /
      if (fileUrl.startsWith('/')) {
        return `${this.apiUrl}${fileUrl}`;
      }
      
      // CORRECTION : Si c'est juste un nom de fichier, construire le chemin complet
      return `${this.apiUrl}/profile/${userId}/profile-picture/file/${fileUrl}`;
    }),
    catchError(error => {
      console.log(`Aucune photo de profil trouvée ou accès refusé pour l'utilisateur ${userId}:`, error);
      return of(''); // Retourner une chaîne vide au lieu d'une erreur
    })
  );
}

private enrichUsersWithTerminalData(backendUsers: UserBackendResponse[]): Observable<UserProfileWithTerminal[]> {
    if (!Array.isArray(backendUsers) || backendUsers.length === 0) {
      console.error('❌ enrichUsersWithTerminalData: backendUsers is empty or not an array', backendUsers);
      return of([]);
    }
    const terminalIds = [...new Set(
      backendUsers
        .filter(user => user.assignedTerminalId !== undefined && user.assignedTerminalId !== null)
        .map(user => user.assignedTerminalId!)
    )];
    const profilePictureRequests = backendUsers.map(user =>
      this.getUserProfilePicture(user.id).pipe(
        map(pictureUrl => ({ userId: user.id, pictureUrl: pictureUrl || '' }))
      )
    );
    if (terminalIds.length === 0) {
      return forkJoin(profilePictureRequests).pipe(
        map((pictures: { userId: string; pictureUrl: string }[]) => {
          const pictureMap = new Map<string, string>();
          pictures.forEach(pic => pictureMap.set(pic.userId, pic.pictureUrl));
          return backendUsers.map(user => {
            const enrichedUser = this.mapUserWithTerminal(user, undefined);
            enrichedUser.profilePictureUrl = pictureMap.get(user.id) || '';
            console.log(`📸 Photo de profil pour ${user.username}: ${enrichedUser.profilePictureUrl}`);
            return enrichedUser;
          });
        })
      );
    }
    const terminalRequests = terminalIds.map(id =>
      this.getTerminalWithPort(id).pipe(
        catchError(err => {
          console.error(`Erreur lors du chargement du terminal ${id}:`, err);
          return of(undefined);
        }),
        map(terminal => ({ id, terminal }))
      )
    );
    return forkJoin([
      forkJoin(terminalRequests),
      forkJoin(profilePictureRequests)
    ]).pipe(
      map(([terminalResults, pictureResults]: [
        { id: number; terminal: any }[], 
        { userId: string; pictureUrl: string }[]
      ]) => {
        const terminalMap = new Map<number, TerminalWithPort>();
        terminalResults.forEach(entry => {
          if (entry.terminal) {
            terminalMap.set(entry.id, entry.terminal);
          }
        });
        const pictureMap = new Map<string, string>();
        pictureResults.forEach(pic => pictureMap.set(pic.userId, pic.pictureUrl));
        return backendUsers.map(user => {
          const terminal = user.assignedTerminalId !== undefined
            ? terminalMap.get(user.assignedTerminalId)
            : undefined;
          const enrichedUser = this.mapUserWithTerminal(user, terminal);
          enrichedUser.profilePictureUrl = pictureMap.get(user.id) || '';
          return enrichedUser;
        });
      })
    );
  }

 private mapUserWithTerminal(user: UserBackendResponse, terminal?: TerminalWithPort): UserProfileWithTerminal {
    let normalizedRoles: string[] = [];
    if (user.roles && Array.isArray(user.roles) && user.roles.length > 0) {
      normalizedRoles = user.roles;
    } else if (user.role) {
      normalizedRoles = [user.role];
    }
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      firstName: user.firstName ?? '',
      lastName: user.lastName ?? '',
      emailVerified: user.emailVerified ?? false,
      roles: normalizedRoles,
      enabled: user.enabled,
      profilePictureUrl: user.profilePictureUrl, // Initialisé depuis la réponse brute
      assignedTerminal: terminal
        ? {
            id: terminal.id,
            code: terminal.code,
            designation: terminal.designation,
            port: terminal.port
              ? {
                  id: terminal.port.id,
                  code: terminal.port.code,
                  designation: terminal.port.designation
                }
              : { id: 0, code: '-', designation: 'Non assigné' }
          }
        : undefined,
      terminalDisplayName: terminal ? terminal.designation : 'Non assigné',
      portDisplayName: terminal?.port ? terminal.port.designation : 'Non assigné'
    };
  }

 private getTerminalWithPort(terminalId: number): Observable<any> {
    if (this.terminalsCache.has(terminalId)) {
      return of(this.terminalsCache.get(terminalId));
    }
    console.log(`🔄 Chargement du terminal ${terminalId}...`);
    return this.terminalService.getTerminalById(terminalId).pipe(
      switchMap(terminal => {
        if (!terminal.portId) {
          const terminalData = {
            id: terminal.id,
            code: terminal.code,
            designation: terminal.designation,
            port: null
          };
          this.terminalsCache.set(terminalId, terminalData);
          return of(terminalData);
        }
        return this.getPortData(terminal.portId).pipe(
          map(port => {
            const terminalData = {
              id: terminal.id,
              code: terminal.code,
              designation: terminal.designation,
              port: {
                id: port.id,
                code: port.code,
                designation: port.designation
              }
            };
            this.terminalsCache.set(terminalId, terminalData);
            return terminalData;
          })
        );
      }),
      catchError(error => {
        console.error(`❌ Erreur chargement terminal ${terminalId}:`, error);
        return of(null);
      })
    );
  }

 private getPortData(portId: number): Observable<any> {
    if (this.portsCache.has(portId)) {
      return of(this.portsCache.get(portId));
    }
    console.log(`🔄 Chargement du port ${portId}...`);
    return this.portService.getPortById(portId).pipe(
      map(port => {
        const portData = {
          id: port.id,
          code: port.code,
          designation: port.designation
        };
        this.portsCache.set(portId, portData);
        return portData;
      }),
      catchError(error => {
        console.error(`❌ Erreur chargement port ${portId}:`, error);
        return of({
          id: portId,
          code: `PORT_${portId}`,
          designation: `Port ${portId}`
        });
      })
    );
  }

  private convertToUserProfileWithTerminal(backendUser: UserBackendResponse): UserProfileWithTerminal {
    let normalizedRoles: string[] = [];
    if (backendUser.roles && Array.isArray(backendUser.roles) && backendUser.roles.length > 0) {
      normalizedRoles = backendUser.roles;
    } else if (backendUser.role) {
      normalizedRoles = [backendUser.role];
    }
    return {
      id: backendUser.id,
      username: backendUser.username,
      email: backendUser.email,
      firstName: backendUser.firstName,
      lastName: backendUser.lastName,
      enabled: backendUser.enabled,
      emailVerified: backendUser.emailVerified,
      roles: normalizedRoles,
      attributes: backendUser.attributes,
      createdTimestamp: backendUser.createdTimestamp,
      assignedTerminalId: backendUser.assignedTerminalId,
      assignedTerminal: undefined,
      terminalDisplayName: backendUser.terminalName || undefined,
      portDisplayName: backendUser.portName || undefined
    };
  }

getUserById(userId: string): Observable<UserProfileWithTerminal> {
    return this.http.get<UserBackendResponse>(`${this.apiUrl}/auth/admin/users/${userId}`).pipe(
      switchMap(backendUser => {
        console.log('📥 Réponse brute du backend pour getUserById:', backendUser);
        return this.enrichUsersWithTerminalData([backendUser]).pipe(
          map(enrichedUsers => {
            const enrichedUser = enrichedUsers[0];
            console.log('📥 Utilisateur enrichi pour getUserById:', {
              username: enrichedUser.username,
              profilePictureUrl: enrichedUser.profilePictureUrl
            });
            return enrichedUser;
          })
        );
      }),
      catchError(error => {
        console.error('❌ Erreur lors du chargement de l\'utilisateur par ID:', error);
        return throwError(() => error);
      })
    );
  }


  createUser(userData: RegisterRequest): Observable<UserProfileWithTerminal> {
    return this.http.post<UserBackendResponse>(`${this.apiUrl}/auth/register`, userData)
      .pipe(
        map(backendUser => this.convertToUserProfileWithTerminal(backendUser)),
        tap(user => {
          console.log('✅ Utilisateur créé:', user.username);
          this.refreshUsers();
        })
      );
  }

  updateUser(userId: string, userData: Partial<RegisterRequest>): Observable<UserProfileWithTerminal> {
    return this.http.put<UserBackendResponse>(`${this.apiUrl}/auth/admin/users/${userId}`, userData)
      .pipe(
        switchMap(backendUser => {
          if (backendUser.assignedTerminalId) {
            return this.getTerminalWithPort(backendUser.assignedTerminalId).pipe(
              map(terminalData => {
                const enrichedUser = this.convertToUserProfileWithTerminal(backendUser);
                if (terminalData) {
                  enrichedUser.assignedTerminal = terminalData;
                  enrichedUser.terminalDisplayName = terminalData.designation;
                  enrichedUser.portDisplayName = terminalData.port?.designation;
                }
                return enrichedUser;
              })
            );
          } else {
            return of(this.convertToUserProfileWithTerminal(backendUser));
          }
        }),
        tap(user => {
          console.log('✅ Utilisateur mis à jour:', user.username);
          this.refreshUsers();
        })
      );
  }

  deleteUser(userId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/auth/admin/users/${userId}`)
      .pipe(
        tap(() => {
          console.log('✅ Utilisateur supprimé:', userId);
          this.refreshUsers();
        })
      );
  }

  enableUser(userId: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/auth/admin/users/${userId}/enable`, {})
      .pipe(
        tap(() => {
          console.log('✅ Utilisateur activé:', userId);
          this.refreshUsers();
        })
      );
  }

  disableUser(userId: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/auth/admin/users/${userId}/disable`, {})
      .pipe(
        tap(() => {
          console.log('✅ Utilisateur désactivé:', userId);
          this.refreshUsers();
        })
      );
  }

  assignTerminalToUser(userId: string, terminalId: number): Observable<UserProfileWithTerminal> {
    return this.http.put<UserBackendResponse>(
      `${this.apiUrl}/auth/admin/users/${userId}/assign-terminal`,
      { terminalId }
    ).pipe(
      switchMap(backendUser => {
        this.terminalsCache.delete(terminalId);
        return this.getTerminalWithPort(terminalId).pipe(
          map(terminalData => {
            const enrichedUser = this.convertToUserProfileWithTerminal(backendUser);
            if (terminalData) {
              enrichedUser.assignedTerminal = terminalData;
              enrichedUser.terminalDisplayName = terminalData.designation;
              enrichedUser.portDisplayName = terminalData.port?.designation;
            }
            return enrichedUser;
          })
        );
      }),
      tap(user => {
        console.log('✅ Terminal assigné:', { userId, terminalId, terminalName: user.terminalDisplayName });
        this.refreshUsers();
      })
    );
  }

  unassignTerminalFromUser(userId: string): Observable<UserProfileWithTerminal> {
    return this.http.delete<UserBackendResponse>(
      `${this.apiUrl}/auth/admin/users/${userId}/unassign-terminal`
    ).pipe(
      map(backendUser => this.convertToUserProfileWithTerminal(backendUser)),
      tap(user => {
        console.log('✅ Terminal désassigné:', userId);
        this.refreshUsers();
      })
    );
  }

  getUserStatistics(): Observable<DetailedUserStatistics> {
    return this.http.get<UserStatisticsResponse>(`${this.apiUrl}/auth/admin/statistics`)
      .pipe(
        switchMap(response => {
          const basicStats: DetailedUserStatistics = {
            totalUsers: response.userStats?.totalUsers || 0,
            enabledUsers: response.userStats?.enabledUsers || 0,
            disabledUsers: response.userStats?.disabledUsers || 0,
            operatorUsers: response.userStats?.operatorUsers || 0,
            administratorUsers: response.userStats?.administratorUsers || 0,
            unassignedUsers: response.unassignedUsers || 0,
            usersByTerminal: {}
          };
          if (!response.usersByTerminal || Object.keys(response.usersByTerminal).length === 0) {
            return of(basicStats);
          }
          const usersByTerminal = response.usersByTerminal;
          const terminalIds = Object.keys(usersByTerminal).map(id => parseInt(id, 10));
          const terminalRequests = terminalIds.map(terminalId =>
            this.getTerminalWithPort(terminalId).pipe(
              map(terminalData => ({
                terminalId,
                count: usersByTerminal[terminalId],
                terminalData
              }))
            )
          );
          return forkJoin(terminalRequests).pipe(
            map(terminalStats => {
              terminalStats.forEach(stat => {
                if (stat.terminalData) {
                  basicStats.usersByTerminal[stat.terminalId] = {
                    count: stat.count,
                    terminal: {
                      id: stat.terminalData.id,
                      code: stat.terminalData.code,
                      designation: stat.terminalData.designation
                    },
                    port: stat.terminalData.port || {
                      id: 0,
                      code: 'N/A',
                      designation: 'Non assigné'
                    }
                  };
                }
              });
              return basicStats;
            })
          );
        }),
        tap(stats => {
          this.statsSubject.next(stats);
          console.log('📊 Statistiques enrichies:', stats);
        })
      );
  }

  searchUsers(criteria: { username?: string; email?: string; terminalId?: number; portId?: number }): Observable<UserProfileWithTerminal[]> {
    let params = new HttpParams();
    if (criteria.username) params = params.set('username', criteria.username);
    if (criteria.email) params = params.set('email', criteria.email);
    if (criteria.terminalId) params = params.set('terminalId', criteria.terminalId.toString());
    if (criteria.portId) params = params.set('portId', criteria.portId.toString());
    return this.http.get<UserBackendResponse[]>(`${this.apiUrl}/auth/admin/users/search`, { params })
      .pipe(
        switchMap(backendUsers => this.enrichUsersWithTerminalData(backendUsers))
      );
  }

  checkUsernameAvailability(username: string): Observable<boolean> {
    return this.authService.checkAvailability(username)
      .pipe(
        map(result => result?.usernameAvailable ?? result?.available ?? true),
        catchError(error => {
          console.error('❌ Error checking username availability:', error);
          return throwError(() => error);
        })
      );
  }

  checkEmailAvailability(email: string): Observable<boolean> {
    return this.authService.checkAvailability(undefined, email)
      .pipe(
        map(result => result?.emailAvailable ?? result?.available ?? true),
        catchError(error => {
          console.error('❌ Error checking email availability:', error);
          return throwError(() => error);
        })
      );
  }

  refreshUsers(): void {
    this.getUsers().subscribe();
  }

  refreshStatistics(): void {
    this.getUserStatistics().subscribe();
  }

  clearCache(): void {
    this.usersSubject.next([]);
    this.statsSubject.next(null);
    this.terminalsCache.clear();
    this.portsCache.clear();
  }

  filterUsers(users: UserProfileWithTerminal[], filters: UserFilters): UserProfileWithTerminal[] {
    return users.filter(user => {
      if (filters.search) {
        const searchTerm = filters.search.toLowerCase();
        const searchableFields = [
          user.firstName,
          user.lastName,
          user.username,
          user.email,
          user.terminalDisplayName,
          user.portDisplayName
        ].join(' ').toLowerCase();
        if (!searchableFields.includes(searchTerm)) {
          return false;
        }
      }
      if (filters.role && !user.roles?.includes(filters.role)) {
        return false;
      }
      if (filters.status) {
        const isEnabled = filters.status === 'enabled';
        if (user.enabled !== isEnabled) {
          return false;
        }
      }
      if (filters.terminalId && user.assignedTerminalId !== filters.terminalId) {
        return false;
      }
      if (filters.portId && user.assignedTerminal?.port?.id !== filters.portId) {
        return false;
      }
      return true;
    });
  }

  getUserFullName(user: UserProfile): string {
    return `${user.firstName || ''} ${user.lastName || ''}`.trim();
  }

  getUserInitials(user: UserProfile): string {
    const first = user.firstName?.charAt(0) || '';
    const last = user.lastName?.charAt(0) || '';
    return (first + last).toUpperCase() || user.username?.charAt(0).toUpperCase() || '?';
  }

  formatRole(roles: string[] | string | undefined): string {
    const role = Array.isArray(roles) ? roles[0] : roles;
    switch (role?.toUpperCase()) {
      case 'ADMINISTRATOR':
        return 'Administrateur';
      case 'OPERATOR':
        return 'Opérateur';
      default:
        return 'Non défini';
    }
  }

  getRoleClass(roles: string[] | string | undefined): string {
    const role = Array.isArray(roles) ? roles[0] : roles;
    switch (role?.toUpperCase()) {
      case 'ADMINISTRATOR':
        return 'role-admin';
      case 'OPERATOR':
        return 'role-operator';
      default:
        return 'role-default';
    }
  }

  getStatusClass(enabled: boolean): string {
    return enabled ? 'status-active' : 'status-inactive';
  }
}