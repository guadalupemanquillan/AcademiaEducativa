import { Component, ChangeDetectorRef, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CascadingSelectComponent, CascadingItem } from '../cascading-select/cascading-select.component';
import { RouterModule } from '@angular/router';
import { HttpClientModule } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { VideoService } from '../../core/services/video.service';
import { VideoItem } from '../../core/models/video.model';
import { AlertService } from '../../core/services/alert.service';
import { AuthService } from '../../core/services/auth.service';
import { Categoria } from '../../core/models/categoria.model';
import { CategoriaService } from '../../core/services/categoria.service';
import { TareasService } from '../../core/services/tareas.service';
import { UserService } from '../../core/services/user.service';
import { CategoriaCacheService } from '../../core/services/categoria-cache.service';
import { User } from '../../core/models/user.model';

@Component({
  selector: 'app-video',
  templateUrl: './video.component.html',
  standalone: true,
  imports: [CommonModule, FormsModule, HttpClientModule, CascadingSelectComponent, RouterModule]
})
export class VideoComponent implements OnInit {
  videos: VideoItem[] = [];
  nuevoVideo: Partial<VideoItem> = { urlYouTube: '', titulo: '', categoriaId: null };
  videoEditar: Partial<VideoItem> | null = null;
  loading = true;
  categorias: Categoria[] = [];
  categoriasPrincipales: Categoria[] = [];
  subcategorias: Categoria[] = [];
  categoriaSeleccionada: string | null = null;
  categoriaId: string | null = null;
  itemsCascada: CascadingItem[] = [];
  selectedNodo: CascadingItem | null = null;
  private endedVideos = new Set<string>();

  constructor(private videoService: VideoService, private cdr: ChangeDetectorRef, private alert: AlertService, public authService: AuthService, private categoriaService: CategoriaService, private tareas: TareasService, private userService: UserService, private categoriaCacheService: CategoriaCacheService, private route: ActivatedRoute) { }

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      this.categoriaId = params['categoriaId'];
      this.cargarVideos();
    });
    this.cargarCategorias();
    this.cargarTareasExistentes();
  }

  cargarVideos(): void {
    this.loading = true;
    if (this.categoriaId) {
      
      if (this.categoriaCacheService.hasCategoriaData(this.categoriaId)) {
        const videosFromCache = this.categoriaCacheService.getVideos(this.categoriaId);
        
        if (this.authService.role === 'editor') {
          this.videos = videosFromCache;
          this.loading = false;
          this.cdr.detectChanges();
        } else {
          this.filtrarVideosPorEmpresa(videosFromCache);
        }
        return;
      }

      this.videoService.getAll().subscribe({
        next: data => {
          let videosFiltrados = data.filter(video => {
            const videoCategoriaId = typeof video.categoriaId === 'object' && video.categoriaId !== null 
              ? (video.categoriaId as any)._id 
              : video.categoriaId;
            return String(videoCategoriaId || '') === String(this.categoriaId);
          });

          if (this.categoriaId) {
            this.categoriaCacheService.setCategoriaData(this.categoriaId, { videos: videosFiltrados });
          }

          if (this.authService.role === 'editor') {
            this.videos = videosFiltrados;
            this.loading = false;
            this.cdr.detectChanges();
          } else {
            this.filtrarVideosPorEmpresa(videosFiltrados);
          }
        },
        error: () => { this.loading = false; }
      });
    } else {
      this.videoService.getAll().subscribe({
        next: data => {
          let videosFiltrados = data;

          if (this.authService.role === 'editor') {
            this.videos = videosFiltrados;
            this.loading = false;
            this.cdr.detectChanges();
          } else {
            this.filtrarVideosPorEmpresa(videosFiltrados);
          }
        },
        error: () => { this.loading = false; }
      });
    }
  }

  private cargarCategorias(): void {
    this.categoriaService.getAll(1, 100, '').subscribe({
      next: resp => { 
        let categoriasFiltradas = resp.items || [];
        
        if (this.authService.role !== 'editor') {
          const userId = this.authService.id;
          if (userId) {
            this.userService.getOne(userId).subscribe({
              next: (user) => {
                const empresaNombre = String((user as any)?.empresa || '').trim();
                this.categorias = categoriasFiltradas.filter(cat => {
                  const catEmp = typeof (cat as any).empresa === 'string' ? (cat as any).empresa : '';
                  return !catEmp || (empresaNombre && catEmp.toLowerCase() === empresaNombre.toLowerCase());
                });
                this.organizarCategorias();
                this.cdr.detectChanges();
              },
              error: () => {
                this.categorias = categoriasFiltradas;
                this.organizarCategorias();
                this.cdr.detectChanges();
              }
            });
          } else {
            this.categorias = categoriasFiltradas;
            this.organizarCategorias();
            this.cdr.detectChanges();
          }
        } else {
          this.categorias = categoriasFiltradas;
          this.organizarCategorias();
          this.cdr.detectChanges();
        }
      },
      error: () => { this.categorias = []; }
    });
  }

  organizarCategorias(): void {
    this.categoriasPrincipales = this.categorias.filter(cat => !cat.categoriaPadre);
    this.subcategorias = this.categorias.filter(cat => cat.categoriaPadre);
    this.buildItemsCascada();
  }

  getNombreCategoriaPadre(categoriaId: string | null | undefined): string {
    if (!categoriaId) return '';
    return this.categorias.find(c => c._id === categoriaId)?.nombre || '';
  }

  getCategoriaNombre(categoriaId: string | { _id: string; nombre: string } | null | undefined): string {
    if (!categoriaId) return 'Sin categoría';
    if (typeof categoriaId === 'object' && categoriaId !== null) {
      return categoriaId.nombre || 'Sin categoría';
    }
    return 'Sin categoría';
  }

  getSubcategoriasPorPadre(categoriaPadreId: string): Categoria[] {
    return this.categorias.filter((sub: Categoria) => sub.categoriaPadre === categoriaPadreId);
  }

  private buildItemsCascada(): void {
    const allOption: CascadingItem = { label: 'Todas las categorías', value: null };
    const parentItems: CascadingItem[] = (this.categoriasPrincipales || []).map((cat: Categoria) => ({
      label: cat.nombre,
      value: cat._id,
      children: (cat._id ? this.getSubcategoriasPorPadre(cat._id) : []).map((sub: Categoria) => ({
        label: sub.nombre,
        value: sub._id,
      })),
    }));
    this.itemsCascada = [allOption, ...parentItems];
  }

  onPickCategoria(item: CascadingItem | null): void {
    this.selectedNodo = item;
    this.categoriaSeleccionada = (item?.value as string) ?? null;
  }



  crearVideo(): void {
    if (!this.nuevoVideo.titulo || !this.nuevoVideo.urlYouTube || !this.nuevoVideo.categoriaId) {
      this.alert.warning('Completa título, URL y categoría.');
      return;
    }
    this.videoService.create(this.nuevoVideo).subscribe({
      next: () => {
        this.resetearFormularioVideo();
        this.alert.successWithAutoClose('Video creado correctamente.');
      },
      error: () => this.alert.error('No se pudo crear el video.')
    });
  }

  private resetearFormularioVideo(): void {
    this.nuevoVideo = { urlYouTube: '', titulo: '', categoriaId: null };
    (document.getElementById('crearVideoCerrarBtn') as HTMLButtonElement)?.click();
    this.cargarVideos();
  }

  abrirEditar(v: VideoItem): void {
    this.videoService.getOne(v._id!).subscribe(res => this.videoEditar = { ...res });
  }

  guardarEdicion(): void {
    if (!this.videoEditar || !this.videoEditar._id) return;
    const { _id, ...rest } = this.videoEditar as VideoItem;
    this.videoService.update(_id!, rest).subscribe({
      next: () => { 
        this.cargarVideos();
        this.alert.successWithAutoClose('Video actualizado correctamente.');
      },
      error: () => this.alert.error('No se pudo actualizar el video.')
    });
  }

  confirmarEliminar(v: VideoItem): void {
    this.alert.confirm(
      `¿Eliminar video "${v.titulo}"?`,
      'Esta acción no se puede deshacer.',
      'Sí, eliminar',
      'Cancelar',
      'warning'
    ).then(ok => {
      if (!ok || !v._id) return;
      this.videoService.delete(v._id).subscribe({
        next: () => { this.cargarVideos(); },
        error: () => this.alert.error('No se pudo eliminar el video.')
      });
    });
  }
  static filterVideosForUser(videos: any[] | null | undefined, user: any | null | undefined): any[] {
    if (!Array.isArray(videos)) return [];
    const categoriaId = (user as any)?.categoriaId || null;
    if (!categoriaId) return videos;
    return videos.filter(v => String((v as any)?.categoriaId || '') === String(categoriaId));
  }

  get videosFiltrados(): VideoItem[] {
    if (!this.categoriaSeleccionada) return this.videos;
    return this.videos.filter(v => {
      const videoCategoriaId = typeof v.categoriaId === 'object' && v.categoriaId !== null 
        ? (v.categoriaId as any)._id 
        : v.categoriaId;
      return String(videoCategoriaId || '') === String(this.categoriaSeleccionada);
    });
  }

  trackVideo(index: number, v: VideoItem): string | number { return v?._id || index; }
  trackCategoria(index: number, c: Categoria): string | number { return c?._id || index; }

  isVideoEnded(v: VideoItem): boolean {
    const id = (v as any)?._id as string | undefined;
    return !!(id && this.endedVideos.has(String(id)));
  }
  isVideoAlreadyWatched(v: VideoItem): boolean {
    const userId = this.authService.id;
    if (!userId) return false;

    const videoTaskName = `Video visualizado: ${v.titulo}`;
    return this.existingVideoTasks.has(videoTaskName);
  }
  private existingVideoTasks = new Set<string>();
  private cargarTareasExistentes(): void {
    const userId = this.authService.id;
    if (!userId) return;

    this.tareas.getAll({ usuarioId: userId }).subscribe({
      next: (tareas) => {
        this.existingVideoTasks.clear();
        (tareas || []).forEach((tarea: any) => {
          if (tarea.tareaCompletada && tarea.tareaCompletada.startsWith('Video visualizado:')) {
            this.existingVideoTasks.add(tarea.tareaCompletada);
          }
        });
        this.cdr.detectChanges();
      },
      error: () => {
      }
    });
  }

  marcarVideoVisto(v: VideoItem): void {
    const userId = this.authService.id;
    if (!userId) {
      this.alert.warning('Debes iniciar sesión.');
      return;
    }
    if (this.isVideoAlreadyWatched(v)) {
      this.alert.info('Ya has marcado este video como visto anteriormente.');
      return;
    }

    const nombre = `Video visualizado: ${v.titulo}`;
    this.tareas.create({ usuarioId: userId, tareaCompletada: nombre } as any).subscribe({
      next: () => {
        this.existingVideoTasks.add(nombre);
        this.cdr.detectChanges();
      },
      error: () => this.alert.error('No se pudo registrar la visualización.')
    });
  }

  private filtrarVideosPorEmpresa(videos: VideoItem[]): void {
    const userId = this.authService.id;
    if (!userId) {
      this.videos = [];
      this.loading = false;
      return;
    }
    
    this.userService.getOne(userId).subscribe({
      next: (user: User) => {
        const categoriasEmpresa = user.categoriasEmpresa || [];
        if (categoriasEmpresa.length === 0) {
          this.videos = [];
          this.loading = false;
          this.alert.info('Tu empresa no tiene categorías asignadas. Contacta al administrador.');
          this.cdr.detectChanges();
          return;
        }
    
        const categoriaIds = categoriasEmpresa.map(cat => cat._id).filter(id => id);
        this.videos = videos.filter(video => {
          if (!video.categoriaId) return false;

          let videoCatId: string;
          if (typeof video.categoriaId === 'object' && video.categoriaId !== null) {
            videoCatId = (video.categoriaId as any)._id || video.categoriaId;
          } else {
            videoCatId = video.categoriaId as string;
          }

          return categoriaIds.includes(String(videoCatId || ''));
        });

        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.videos = [];
        this.loading = false;
        this.alert.error('No se pudo obtener la información del usuario.');
        this.cdr.detectChanges();
      }
    });
  }
}


