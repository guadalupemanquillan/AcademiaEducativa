import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { Empresa } from '../models/empresa.model';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class EmpresaService {
  private apiUrl = `${environment.apiBaseUrl}/empresa`;

  constructor(private http: HttpClient) { }

  getAll(): Observable<Empresa[]> { return this.http.get<Empresa[]>(`${this.apiUrl}/`); }
  getOne(id: string): Observable<Empresa> { return this.http.get<Empresa>(`${this.apiUrl}/${id}`); }
  create(empresa: Empresa): Observable<Empresa> { return this.http.post<Empresa>(`${this.apiUrl}/`, empresa); }
  update(id: string, empresa: Partial<Empresa>): Observable<Empresa> { return this.http.put<Empresa>(`${this.apiUrl}/${id}`, empresa); }
  delete(id: string): Observable<void> { return this.http.delete<void>(`${this.apiUrl}/${id}`); }
}

