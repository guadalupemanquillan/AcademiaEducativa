import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { TestItem } from '../models/test.model';
import { VideoItem } from '../models/video.model';
import { TodoItem } from '../models/todo.model';
import { environment } from '../../../environments/environment';

export interface ContenidoCategoria {
  success: boolean;
  data: any[];
  categoria: string;
  total: number;
}

@Injectable({
  providedIn: 'root'
})
export class CategoriaContenidoService {
  private apiUrl = environment.apiBaseUrl;

  constructor(private http: HttpClient) { }

  // Obtener tests por categoría
  getTestsPorCategoria(categoriaId: string): Observable<ContenidoCategoria> {
    return this.http.get<ContenidoCategoria>(`${this.apiUrl}/test/categoria/${categoriaId}`);
  }

  // Obtener videos por categoría
  getVideosPorCategoria(categoriaId: string): Observable<ContenidoCategoria> {
    return this.http.get<ContenidoCategoria>(`${this.apiUrl}/video/categoria/${categoriaId}`);
  }

  // Obtener artículos por categoría
  getArticulosPorCategoria(categoriaId: string): Observable<ContenidoCategoria> {
    return this.http.get<ContenidoCategoria>(`${this.apiUrl}/articulo/categoria/${categoriaId}`);
  }

  // Obtener todos por categoría
  getTodosPorCategoria(categoriaId: string): Observable<ContenidoCategoria> {
    return this.http.get<ContenidoCategoria>(`${this.apiUrl}/todo/categoria/${categoriaId}`);
  }

  // Obtener tareas por categoría
  getTareasPorCategoria(categoriaId: string): Observable<ContenidoCategoria> {
    return this.http.get<ContenidoCategoria>(`${this.apiUrl}/tareas/categoria/${categoriaId}`);
  }

  // Método genérico para obtener contenido por categoría y tipo
  getContenidoPorCategoriaYTipo(categoriaId: string, tipo: 'tests' | 'videos' | 'articulos' | 'todos' | 'tareas'): Observable<ContenidoCategoria> {
    const endpoints = { tests: 'test', videos: 'video', articulos: 'articulo', todos: 'todo', tareas: 'tareas' } as const;
    const endpoint = endpoints[tipo];
    return this.http.get<ContenidoCategoria>(`${this.apiUrl}/${endpoint}/categoria/${categoriaId}`);
  }
}
