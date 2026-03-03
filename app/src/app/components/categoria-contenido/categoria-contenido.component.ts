import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ActivatedRoute, Router } from '@angular/router';
import { CategoriaContenidoService, ContenidoCategoria } from '../../core/services/categoria-contenido.service';
import { CategoriaService } from '../../core/services/categoria.service';
import { Categoria } from '../../core/models/categoria.model';
import { AlertService } from '../../core/services/alert.service';
import { CategoriaCacheService } from '../../core/services/categoria-cache.service';

@Component({
  selector: 'app-categoria-contenido',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './categoria-contenido.component.html'
})
export class CategoriaContenidoComponent implements OnInit {
  categoriaId: string = '';
  tipo: string = '';
  categoria: Categoria | null = null;
  contenido: any[] = [];
  loading = false;
  total = 0;

  resumenContenido: {
    tests: { total: number, items: any[] };
    videos: { total: number, items: any[] };
    articulos: { total: number, items: any[] };
    todos: { total: number, items: any[] };
  } = {
      tests: { total: 0, items: [] },
      videos: { total: 0, items: [] },
      articulos: { total: 0, items: [] },
      todos: { total: 0, items: [] }
    };

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private categoriaContenidoService: CategoriaContenidoService,
    private categoriaService: CategoriaService,
    private alert: AlertService,
    private categoriaCacheService: CategoriaCacheService
  ) { }

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      this.categoriaId = params['categoriaId'];
      this.tipo = params['tipo'];

      if (this.categoriaId) {
        this.cargarCategoria();

        if (this.tipo) {
          this.cargarContenido();
        } else {
          this.cargarResumenContenido();
        }
      }
    });
  }

  cargarCategoria(): void {
    this.categoriaService.getOne(this.categoriaId).subscribe({
      next: (categoria) => {
        this.categoria = categoria;
      },
      error: (error) => { this.alert.error('No se pudo cargar la información de la categoría.'); }
    });
  }

  cargarContenido(): void { // Validar que el tipo sea válido
    this.loading = true;

    const tiposValidos = ['tests', 'videos', 'articulos', 'todos'];
    if (!tiposValidos.includes(this.tipo)) {
      this.alert.error('Tipo de contenido no válido.');
      this.loading = false;
      return;
    }

    this.categoriaContenidoService.getContenidoPorCategoriaYTipo(
      this.categoriaId,
      this.tipo as 'tests' | 'videos' | 'articulos' | 'todos' | 'tareas'
    ).subscribe({
      next: (response: ContenidoCategoria) => {
        this.contenido = response.data || [];
        this.total = response.total || 0;
        this.loading = false;
      },
      error: (error) => { this.alert.error('No se pudo cargar el contenido.'); this.loading = false; }
    });
  }

  cargarResumenContenido(): void {
    this.loading = true;
    const tipos = ['tests', 'videos', 'articulos', 'todos'] as const;
    let contador = 0;
    const totalTipos = tipos.length;

    this.categoriaCacheService.setCurrentCategoria(this.categoriaId);

    tipos.forEach(tipo => {
      this.categoriaContenidoService.getContenidoPorCategoriaYTipo(
        this.categoriaId,
        tipo
      ).subscribe({
        next: (response: ContenidoCategoria) => {
          const items = response?.data || [];
          const total = typeof response?.total === 'number' ? response.total : items.length;
          // Actualizar el resumen mostrado en la UI
          this.resumenContenido[tipo] = { total, items } as any;
          // Guardar también en caché por tipo
          this.guardarEnCache(tipo, items);

          contador++;
          if (contador === totalTipos) {
            this.loading = false;
          }
        },
        error: (error) => {
          this.resumenContenido[tipo] = { total: 0, items: [] };
          contador++;
          if (contador === totalTipos) { this.loading = false; }
        }
      });
    });
  }

  getTituloTipo(): string {
    const titulos = {
      'tests': 'Tests',
      'videos': 'Videos',
      'articulos': 'Artículos',
      'todos': 'Todos',
      'tareas': 'Tareas'
    };
    return titulos[this.tipo as keyof typeof titulos] || this.tipo;
  }

  getIconoTipo(): string {
    const iconos = {
      'tests': 'bi-clipboard-check',
      'videos': 'bi-camera-video',
      'articulos': 'bi-journal-text',
      'todos': 'bi-list-check',
      'tareas': 'bi-list-task'
    };
    return iconos[this.tipo as keyof typeof iconos] || 'bi-file-earmark';
  }

  volverAtras(): void {
    this.router.navigate(['/usuario']);
  }

  navegarATipo(tipo: string): void {
    this.router.navigate(['/usuario/categoria', this.categoriaId, tipo]);
  }

  trackByIndex(index: number, item: any): number {
    return index;
  }

  private guardarEnCache(tipo: string, data: any[]): void {
    const cacheData: any = {};

    switch (tipo) {
      case 'tests':
        cacheData.tests = data;
        break;
      case 'videos':
        cacheData.videos = data;
        break;
      case 'articulos':
        cacheData.articulos = data;
        break;
      case 'todos':
        cacheData.todos = data;
        break;
      case 'tareas':
        cacheData.tareas = data;
        break;
    }

    this.categoriaCacheService.setCategoriaData(this.categoriaId, cacheData);
  }
}
