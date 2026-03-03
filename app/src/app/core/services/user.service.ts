import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { UserChecklistService } from './user-checklist.service';
import { ChecklistItem } from '../models/todo.model';
import { User } from '../models/user.model';
import { environment } from '../../../environments/environment';
import { ApiService, ApiListResponse, ListParams } from './api.service';

@Injectable({ providedIn: 'root' })
export class UserService {
  private apiUrl = `${environment.apiBaseUrl}/usuarios`;

  constructor(private http: HttpClient, private checklist: UserChecklistService, private api: ApiService) {}

  getAllWithMeta(options?: { page?: number; limit?: number; q?: string; role?: string; empresa?: string }): Observable<ApiListResponse<User>> {
    return this.api.getList<User>(this.apiUrl, options as ListParams);
  }

  // Compatibilidad: versión que devuelve solo arreglo
  getAll(options?: { page?: number; limit?: number; q?: string; role?: string; empresa?: string }): Observable<User[]> {
    return this.getAllWithMeta(options).pipe(map(resp => resp.data));
  }

  getOne(id: string): Observable<User> { return this.api.getOne<User>(this.apiUrl, id); }
  create(user: Partial<User>): Observable<User> { return this.api.create<User>(this.apiUrl, user); }
  update(id: string, user: Partial<User>): Observable<User> { return this.api.update<User>(this.apiUrl, id, user); }
  delete(id: string): Observable<void> { return this.api.delete(this.apiUrl, id); }

  // Helpers para dashboard usuario
  getChecklist(userId: string | null): Observable<ChecklistItem[]> {
    return this.checklist.getChecklist(userId).pipe(catchError(() => of([] as ChecklistItem[])));
  }

  getCompletedCodes(userId: string | null): Observable<Set<string>> {
    return this.checklist.getChecklist(userId).pipe(
      map(items => new Set<string>((items || []).filter(i => i.completed).map(i => String(i.code || '')))),
      catchError(() => of(new Set<string>()))
    );
  }
}


