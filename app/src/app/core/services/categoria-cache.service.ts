import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { TestItem } from '../models/test.model';
import { VideoItem } from '../models/video.model';
import { TodoItem } from '../models/todo.model';
import { Articulo } from '../models/articulo.model';

export interface CategoriaCacheData {
  tests: TestItem[];
  videos: VideoItem[];
  articulos: Articulo[];
  todos: TodoItem[];
  tareas: any[];
  categoriaId: string;
  lastUpdated: number;
}

@Injectable({
  providedIn: 'root'
})
export class CategoriaCacheService {
  private cache = new Map<string, CategoriaCacheData>();
  private currentCategoriaSubject = new BehaviorSubject<string | null>(null);
  public currentCategoria$ = this.currentCategoriaSubject.asObservable();

  // Cache TTL (Time To Live) en milisegundos (5 minutos)
  private readonly CACHE_TTL = 5 * 60 * 1000;

  constructor() { }

  /**
   * Establece la categoría actual
   */
  setCurrentCategoria(categoriaId: string): void {
    this.currentCategoriaSubject.next(categoriaId);
  }

  /**
   * Obtiene la categoría actual
   */
  getCurrentCategoria(): string | null {
    return this.currentCategoriaSubject.value;
  }

  /**
   * Guarda datos en el caché para una categoría específica
   */
  setCategoriaData(categoriaId: string, data: Partial<CategoriaCacheData>): void {
    const existingData = this.cache.get(categoriaId) || {
      tests: [],
      videos: [],
      articulos: [],
      todos: [],
      tareas: [],
      categoriaId,
      lastUpdated: 0
    };

    const updatedData: CategoriaCacheData = {
      ...existingData,
      ...data,
      categoriaId,
      lastUpdated: Date.now()
    };

    this.cache.set(categoriaId, updatedData);
  }

  /**
   * Obtiene datos del caché para una categoría específica
   */
  getCategoriaData(categoriaId: string): CategoriaCacheData | null {
    const data = this.cache.get(categoriaId);
    
    if (!data) {
      return null;
    }

    // Verificar si el caché ha expirado
    if (Date.now() - data.lastUpdated > this.CACHE_TTL) {
      this.cache.delete(categoriaId);
      return null;
    }

    return data;
  }

  /**
   * Obtiene tests de una categoría específica
   */
  getTests(categoriaId: string): TestItem[] {
    const data = this.getCategoriaData(categoriaId);
    return data?.tests || [];
  }

  /**
   * Obtiene videos de una categoría específica
   */
  getVideos(categoriaId: string): VideoItem[] {
    const data = this.getCategoriaData(categoriaId);
    return data?.videos || [];
  }

  /**
   * Obtiene artículos de una categoría específica
   */
  getArticulos(categoriaId: string): Articulo[] {
    const data = this.getCategoriaData(categoriaId);
    return data?.articulos || [];
  }

  /**
   * Obtiene todos de una categoría específica
   */
  getTodos(categoriaId: string): TodoItem[] {
    const data = this.getCategoriaData(categoriaId);
    return data?.todos || [];
  }

  /**
   * Obtiene tareas de una categoría específica
   */
  getTareas(categoriaId: string): any[] {
    const data = this.getCategoriaData(categoriaId);
    return data?.tareas || [];
  }

  /**
   * Verifica si hay datos en caché para una categoría
   */
  hasCategoriaData(categoriaId: string): boolean {
    return this.getCategoriaData(categoriaId) !== null;
  }

  /**
   * Limpia el caché de una categoría específica
   */
  clearCategoriaData(categoriaId: string): void {
    this.cache.delete(categoriaId);
  }

  /**
   * Limpia todo el caché
   */
  clearAllCache(): void {
    this.cache.clear();
  }

  /**
   * Obtiene el tamaño del caché
   */
  getCacheSize(): number {
    return this.cache.size;
  }
}
