// src/app/features/agent-maritime/services/agent-maritime.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface AgentMaritimeDto {
  id: number;
  code: string;
  nom: string;
  telephone?: string;
  email?: string;
  adresse?: string;
  ville?: string;
  codePostal?: string;
  pays?: string;
  actif: boolean;
  createdBy?: string;
  updatedBy?: string;
  createdAt: Date;
  updatedAt?: Date;
}

export interface CreateAgentMaritimeRequest {
  code: string;
  nom: string;
  telephone?: string;
  email?: string;
  adresse?: string;
  ville?: string;
  codePostal?: string;
  pays?: string;
}

export interface UpdateAgentMaritimeRequest {
  code: string;
  nom: string;
  telephone?: string;
  email?: string;
  adresse?: string;
  ville?: string;
  codePostal?: string;
  pays?: string;
  actif?: boolean;
}

export interface AgentMaritimeStatistics {
  totalAgents: number;
  agentsActifs: number;
  agentsInactifs: number;
}

@Injectable({
  providedIn: 'root'
})
export class AgentMaritimeService {
  private readonly apiUrl = `${environment.services.escale}/api/agents-maritimes`;
  

  constructor(private http: HttpClient) {}

  // Récupérer tous les agents maritimes
  getAllAgentsMaritimes(): Observable<AgentMaritimeDto[]> {
    return this.http.get<AgentMaritimeDto[]>(this.apiUrl);
  }

  // Récupérer les agents maritimes actifs
  getAgentsMaritimesActifs(): Observable<AgentMaritimeDto[]> {
    return this.http.get<AgentMaritimeDto[]>(`${this.apiUrl}/actifs`);
  }

  // Récupérer un agent maritime par ID
  getAgentMaritimeById(id: number): Observable<AgentMaritimeDto> {
    return this.http.get<AgentMaritimeDto>(`${this.apiUrl}/${id}`);
  }

  // Récupérer un agent maritime par code
  getAgentMaritimeByCode(code: string): Observable<AgentMaritimeDto> {
    return this.http.get<AgentMaritimeDto>(`${this.apiUrl}/code/${code}`);
  }

  // Rechercher des agents maritimes
  searchAgentsMaritimes(query: string): Observable<AgentMaritimeDto[]> {
    const params = new HttpParams().set('query', query);
    return this.http.get<AgentMaritimeDto[]>(`${this.apiUrl}/search`, { params });
  }

  // Créer un agent maritime
  createAgentMaritime(request: CreateAgentMaritimeRequest): Observable<AgentMaritimeDto> {
    return this.http.post<AgentMaritimeDto>(this.apiUrl, request);
  }

  // Mettre à jour un agent maritime
  updateAgentMaritime(id: number, request: UpdateAgentMaritimeRequest): Observable<AgentMaritimeDto> {
    return this.http.put<AgentMaritimeDto>(`${this.apiUrl}/${id}`, request);
  }

  // Supprimer un agent maritime
  deleteAgentMaritime(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  // Activer un agent maritime
  activateAgentMaritime(id: number): Observable<AgentMaritimeDto> {
    return this.http.patch<AgentMaritimeDto>(`${this.apiUrl}/${id}/activate`, {});
  }

  // Désactiver un agent maritime
  deactivateAgentMaritime(id: number): Observable<AgentMaritimeDto> {
    return this.http.patch<AgentMaritimeDto>(`${this.apiUrl}/${id}/deactivate`, {});
  }

  // Récupérer les statistiques
  getStatistics(): Observable<AgentMaritimeStatistics> {
    return this.http.get<AgentMaritimeStatistics>(`${this.apiUrl}/statistics`);
  }

  // Méthodes utilitaires
  getFullName(agent: AgentMaritimeDto): string {
    if (agent.code && agent.nom) {
      return `${agent.code} - ${agent.nom}`;
    } else if (agent.nom) {
      return agent.nom;
    } else if (agent.code) {
      return agent.code;
    }
    return `Agent ${agent.id}`;
  }

  getAdresseComplete(agent: AgentMaritimeDto): string {
    const parts: string[] = [];
    
    if (agent.adresse?.trim()) parts.push(agent.adresse);
    if (agent.ville?.trim()) parts.push(agent.ville);
    if (agent.codePostal?.trim()) parts.push(agent.codePostal);
    if (agent.pays?.trim()) parts.push(agent.pays);
    
    return parts.join(', ');
  }

  hasContactInfo(agent: AgentMaritimeDto): boolean {
    return !!(agent.telephone?.trim() || agent.email?.trim());
  }

  isUsableForNewVisits(agent: AgentMaritimeDto): boolean {
    return agent.actif && this.hasContactInfo(agent);
  }
}