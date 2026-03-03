import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Logros } from '../models/logros.model';
import { environment } from '../../../environments/environment';
import { ApiService, ApiListResponse, ListParams } from './api.service';

@Injectable({ providedIn: 'root' })
export class LogrosService {
  private apiUrl = `${environment.apiBaseUrl}/logros`;

  constructor(private http: HttpClient, private api: ApiService) { }

  getAllWithMeta(options?: { page?: number; limit?: number; q?: string; usuarioId?: string }): Observable<ApiListResponse<Logros>> {
    return this.api.getList<Logros>(this.apiUrl, options as ListParams);
  }

  getAll(options?: { page?: number; limit?: number; q?: string; usuarioId?: string }): Observable<Logros[]> { return this.api.getAll<Logros>(this.apiUrl, options as ListParams); }
  getOne(id: string): Observable<Logros> { return this.api.getOne<Logros>(this.apiUrl, id); }
  create(body: { nombre: string; iconoUrl: string }): Observable<Logros> { return this.api.create<Logros>(this.apiUrl, body); }
  update(id: string, body: Partial<Logros>): Observable<Logros> { return this.api.update<Logros>(this.apiUrl, id, body); }
  delete(id: string): Observable<void> { return this.api.delete(this.apiUrl, id); }
}

