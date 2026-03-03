import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { VideoItem } from '../models/video.model';
import { environment } from '../../../environments/environment';
import { ApiService, ApiListResponse, ListParams } from './api.service';

@Injectable({ providedIn: 'root' })
export class VideoService {
  private apiUrl = `${environment.apiBaseUrl}/video`;

  constructor(private http: HttpClient, private api: ApiService) { }

  getAllWithMeta(options?: { page?: number; limit?: number; categoriaId?: string; q?: string }): Observable<ApiListResponse<VideoItem>> {
    return this.api.getList<VideoItem>(this.apiUrl, options as ListParams);
  }

  getAll(options?: { page?: number; limit?: number; categoriaId?: string; q?: string }): Observable<VideoItem[]> { return this.api.getAll<VideoItem>(this.apiUrl, options as ListParams); }

  getOne(id: string): Observable<VideoItem> { return this.api.getOne<VideoItem>(this.apiUrl, id); }

  create(video: Partial<VideoItem>): Observable<VideoItem> { return this.api.create<VideoItem>(this.apiUrl, video); }

  update(id: string, video: Partial<VideoItem>): Observable<VideoItem> { return this.api.update<VideoItem>(this.apiUrl, id, video); }

  delete(id: string): Observable<void> { return this.api.delete(this.apiUrl, id); }
}


