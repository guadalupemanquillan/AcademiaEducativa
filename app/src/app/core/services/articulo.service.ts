import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Articulo } from '../models/articulo.model';
import { environment } from '../../../environments/environment';
import { ApiService, ApiListResponse, ListParams } from './api.service';

@Injectable({ providedIn: 'root' })
export class ArticuloService {
  private apiUrl = `${environment.apiBaseUrl}/articulo`;

  constructor(private http: HttpClient, private api: ApiService) { }

  getAllWithMeta(options?: { page?: number; limit?: number; categoriaId?: string; q?: string }): Observable<ApiListResponse<Articulo>> { return this.api.getList<Articulo>(this.apiUrl, options as ListParams); }
  getAll(options?: { page?: number; limit?: number; categoriaId?: string; q?: string }): Observable<Articulo[]> { return this.api.getAll<Articulo>(this.apiUrl, options as ListParams); }

  getOne(id: string): Observable<Articulo> { return this.api.getOne<Articulo>(this.apiUrl, id); }

  create(articulo: Articulo): Observable<Articulo> { return this.api.create<Articulo>(this.apiUrl, articulo); }

  update(id: string, articulo: Partial<Articulo>): Observable<Articulo> { return this.api.update<Articulo>(this.apiUrl, id, articulo); }

  delete(id: string): Observable<void> { return this.api.delete(this.apiUrl, id); }
}
