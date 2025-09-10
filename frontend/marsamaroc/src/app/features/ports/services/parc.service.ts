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
export class ParcService {
  private readonly apiUrl = `${environment.apiUrl}/api/parcs`;

  constructor(private http: HttpClient) {}

  /**
   * Récupère tous les parcs
   */
  getAllParcs(): Observable<Parc[]> {
    return this.http.get<Parc[]>(this.apiUrl);
  }

  /**
   * Récupère un parc par son ID
   */
  getParcById(id: number): Observable<Parc> {
    return this.http.get<Parc>(`${this.apiUrl}/${id}`);
  }

  /**
   * Met à jour un parc
   */
  updateParc(id: number, request: UpdateParcRequest): Observable<Parc> {
    return this.http.put<Parc>(`${this.apiUrl}/${id}`, request);
  }

  /**
   * Supprime un parc
   */
  deleteParc(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}