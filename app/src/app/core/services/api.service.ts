import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { buildHttpParams } from '../utils/http-params.util';

export interface ApiListMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiListResponse<T> {
  data: T[];
  meta: ApiListMeta;
}

export interface ListParams {
  page?: number;
  limit?: number;
  q?: string;
  [key: string]: any;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  constructor(private http: HttpClient) {}

  getList<T>(url: string, params?: ListParams): Observable<ApiListResponse<T>> {
    const httpParams = buildHttpParams(params || {});
    return this.http.get<ApiListResponse<T>>(this.ensureTrailingSlash(url), { params: httpParams });
  }

  getAll<T>(url: string, params?: ListParams): Observable<T[]> {
    return this.getList<T>(url, params).pipe(map(r => r.data));
  }

  getOne<T>(url: string, id: string): Observable<T> {
    return this.http.get<T>(`${this.stripTrailingSlash(url)}/${id}`);
  }

  create<T>(url: string, body: unknown): Observable<T> {
    return this.http.post<T>(this.ensureTrailingSlash(url), body);
  }

  update<T>(url: string, id: string, body: unknown): Observable<T> {
    return this.http.put<T>(`${this.stripTrailingSlash(url)}/${id}`, body);
  }

  delete(url: string, id: string): Observable<void> {
    return this.http.delete<void>(`${this.stripTrailingSlash(url)}/${id}`);
  }

  private ensureTrailingSlash(url: string): string {
    return url.endsWith('/') ? url : `${url}/`;
  }

  private stripTrailingSlash(url: string): string {
    return url.endsWith('/') ? url.slice(0, -1) : url;
  }
}


