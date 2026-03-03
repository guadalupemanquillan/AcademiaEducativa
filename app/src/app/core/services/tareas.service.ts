import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Tarea } from '../models/tareas.model';
import { environment } from '../../../environments/environment';
import { ApiService, ApiListResponse, ListParams } from './api.service';

@Injectable({ providedIn: 'root' })
export class TareasService {
  private apiUrl = `${environment.apiBaseUrl}/tareas`;

  constructor(private http: HttpClient, private api: ApiService) { }

  getAllWithMeta(params?: { usuarioId?: string; page?: number; limit?: number }): Observable<ApiListResponse<Tarea>> {
    return this.api.getList<Tarea>(this.apiUrl, params as ListParams);
  }

  getAll(params?: { usuarioId?: string; page?: number; limit?: number }): Observable<Tarea[]> { return this.api.getAll<Tarea>(this.apiUrl, params as ListParams); }

  getOne(id: string): Observable<Tarea> { return this.api.getOne<Tarea>(this.apiUrl, id); }
  create(tarea: Partial<Tarea>): Observable<Tarea> { return this.api.create<Tarea>(this.apiUrl, tarea); }
  update(id: string, tarea: Partial<Tarea>): Observable<Tarea> { return this.api.update<Tarea>(this.apiUrl, id, tarea); }
  delete(id: string): Observable<void> { return this.api.delete(this.apiUrl, id); }
}


