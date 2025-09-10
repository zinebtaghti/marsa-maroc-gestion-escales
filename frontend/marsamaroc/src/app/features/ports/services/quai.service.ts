import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';
import { map, tap } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { Quai, CreateQuaiRequest, UpdateQuaiRequest } from '../models/quai.model';
import {  Parc,
  CreateParcRequest,
  UpdateParcRequest } from '../models/parc.model';
  import { PortStatistics} from '../models/port-stats.model'
    import { PortHierarchy} from '../models/port-hierarchy.model'
import { 
  Port, 
  CreatePortRequest, 
  UpdatePortRequest, 
  
} from '../models/port.model';
@Injectable({
  providedIn: 'root'
})
export class QuaiService {
  private readonly apiUrl = `${environment.services.port}/api/quais`;

  constructor(private http: HttpClient) {}

  /**
   * Récupère tous les quais
   */
  getAllQuais(): Observable<Quai[]> {
    return this.http.get<Quai[]>(this.apiUrl);
  }

  /**
   * Récupère un quai par son ID
   */
  getQuaiById(id: number): Observable<Quai> {
    return this.http.get<Quai>(`${this.apiUrl}/${id}`);
  }

  /**
   * Met à jour un quai
   */
  updateQuai(id: number, request: UpdateQuaiRequest): Observable<Quai> {
    return this.http.put<Quai>(`${this.apiUrl}/${id}`, request);
  }

  /**
   * Supprime un quai
   */
  deleteQuai(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  /**
   * Récupère tous les parcs d'un quai
   */
  getParcsByQuaiId(quaiId: number): Observable<Parc[]> {
    return this.http.get<Parc[]>(`${this.apiUrl}/${quaiId}/parcs`);
  }

  /**
   * Récupère un parc par quai et code
   */
  getParcByQuaiIdAndCode(quaiId: number, code: string): Observable<Parc> {
    return this.http.get<Parc>(`${this.apiUrl}/${quaiId}/parcs/${code}`);
  }

  /**
   * Crée un parc dans un quai
   */
  createParc(quaiId: number, request: CreateParcRequest): Observable<Parc> {
    return this.http.post<Parc>(`${this.apiUrl}/${quaiId}/parcs`, request);
  }
}