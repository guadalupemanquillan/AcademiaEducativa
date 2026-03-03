import { Component, OnInit, Pipe, PipeTransform } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { ArticuloService } from '../../../core/services/articulo.service';
import { Articulo } from '../../../core/models/articulo.model';
import { Categoria } from '../../../core/models/categoria.model';
import { CategoriaService } from '../../../core/services/categoria.service';
import { AuthService } from '../../../core/services/auth.service';
import { AlertService } from '../../../core/services/alert.service';
import { TareasService } from '../../../core/services/tareas.service';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { CKEditorModule } from '@ckeditor/ckeditor5-angular';
import ClassicEditor from '@ckeditor/ckeditor5-build-classic';

@Pipe({
  name: 'nl2br',
  standalone: true
})
export class Nl2brPipe implements PipeTransform {
  transform(value: string): string {
    if (!value) return '';
    return value.replace(/\n/g, '<br>');
  }
}

@Component({
  selector: 'app-articulo-detalle',
  standalone: true,
  imports: [CommonModule, FormsModule, HttpClientModule, CKEditorModule],
  templateUrl: './articulo-detalle.component.html',
  styles: [`
    :host ::ng-deep .ck-editor__editable {
      min-height: 300px !important;
      max-width: 100% !important;
      width: 100% !important;
      overflow-wrap: break-word !important;
      word-wrap: break-word !important;
      word-break: break-word !important;
      white-space: pre-wrap !important;
      box-sizing: border-box !important;
      overflow-x: hidden !important;
      resize: none !important;
    }
    :host ::ng-deep .ck-editor {
      max-width: 100% !important;
      width: 100% !important;
      box-sizing: border-box !important;
      overflow: hidden !important;
    }
    :host ::ng-deep .ck-editor__main {
      max-width: 100% !important;
      width: 100% !important;
      overflow: hidden !important;
    }
  `]
})
export class ArticuloDetalleComponent implements OnInit {
  articulo: Articulo | null = null;
  categorias: Categoria[] = [];
  categoriasHierarquicas: any[] = [];
  loading = true;
  private existingArticleTasks = new Set<string>();

  isCreateMode = false;
  isEditMode = false;
  form: Partial<Articulo> = { titulo: '', texto: '', autor: '', categoriaId: '' };
  public Editor: any = ClassicEditor;
  public editorConfig: any = {
    toolbar: [
      'heading', '|', 'bold', 'italic', 'link', 'bulletedList', 'numberedList', '|',
      'insertTable', 'imageUpload', 'mediaEmbed', 'blockQuote', '|', 'undo', 'redo'
    ],
    language: 'es',
    width: '100%',
    height: '300px'
  };

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private articuloService: ArticuloService,
    private categoriaService: CategoriaService,
    public authService: AuthService,
    private alert: AlertService,
    private tareas: TareasService,
    private sanitizer: DomSanitizer
  ) { }

  ngOnInit(): void {
    this.cargarCategorias();
    this.cargarTareasExistentes();
    // Detectar ruta estática de creación: 'articulos/nuevo'
    const currentPath = this.route.snapshot.routeConfig?.path || '';
    if (currentPath === 'articulos/nuevo') {
      this.isCreateMode = true;
      this.isEditMode = true;
      this.loading = false;
    }

    this.route.params.subscribe(params => {
      const id = params['id'];
      // Si se usa patrón dinámico con id='nuevo', también soportarlo
      if (id === 'nuevo') {
        this.isCreateMode = true;
        this.isEditMode = true;
        this.loading = false;
        return;
      }
      if (id) {
        this.cargarArticulo(id);
      }
    });
    this.route.queryParams.subscribe(q => {
      this.isEditMode = this.isCreateMode ? true : String(q['edit'] || '') === '1';
      if (this.isEditMode && this.articulo && this.categoriasHierarquicas.length > 0) {
        this.actualizarFormulario();
      }
    });
  }

  cargarArticulo(id: string): void {
    this.articuloService.getOne(id).subscribe({
      next: (articulo) => {
        this.articulo = articulo;
        this.loading = false;
        
        // Si estamos en modo edición y las categorías ya están cargadas, actualizar el formulario
        if (this.isEditMode && this.categoriasHierarquicas.length > 0) {
          this.actualizarFormulario();
        }
      },
      error: (err) => {
        console.error(err);
        this.alert.error('No se pudo cargar el artículo');
        this.volverAArticulos();
        this.loading = false;
      }
    });
  }

  cargarCategorias(): void {
    // Cargar categorías normales para compatibilidad
    this.categoriaService.getAll(1, 100).subscribe({
      next: resp => {
        this.categorias = resp.items || [];
      },
      error: err => console.error(err)
    });

    // Cargar categorías jerárquicas para el select
    this.categoriaService.getHierarchical().subscribe({
      next: categorias => {
        this.categoriasHierarquicas = categorias || [];
        // Si estamos en modo edición y ya tenemos el artículo cargado, actualizar el formulario
        if (this.isEditMode && this.articulo) {
          this.actualizarFormulario();
        }
      },
      error: err => console.error(err)
    });
  }

  obtenerNombreCategoria(categoriaId: string | object): string {
    // Si categoriaId es un objeto, extraer el ID
    let id = categoriaId;
    if (typeof categoriaId === 'object' && categoriaId !== null) {
      id = (categoriaId as any)._id || (categoriaId as any).id;
    }
    
    return this.categorias.find(c => c._id === id)?.nombre || 'Sin categoría';
  }

  actualizarFormulario(): void {
    if (this.articulo && this.isEditMode) {
      // Extraer el ID de la categoría si es un objeto (debido al populate del backend)
      let categoriaId = this.articulo.categoriaId;
      if (typeof categoriaId === 'object' && categoriaId !== null) {
        categoriaId = (categoriaId as any)._id || (categoriaId as any).id;
      }
      
      this.form = {
        _id: this.articulo._id,
        titulo: this.articulo.titulo,
        texto: this.articulo.texto,
        autor: this.articulo.autor,
        categoriaId: categoriaId
      } as Partial<Articulo>;
      
      // Forzar la detección de cambios para asegurar que el select se actualice
      setTimeout(() => {
        this.form = { ...this.form };
      }, 50);
    }
  }

  isArticuloAlreadyRead = (a: Articulo) => this.existingArticleTasks.has(`Articulo leído: ${a.titulo}`);

  marcarArticuloLeido(articulo: Articulo | null): void {
    if (this.authService.role === 'editor') { return; }
    const userId = this.authService.id;
    if (!articulo || !userId) {
      this.alert.warning('Debes iniciar sesión.');
      return;
    }

    if (this.isArticuloAlreadyRead(articulo)) {
      this.alert.info('Ya lo habías marcado como leído.');
      return;
    }

    const nombre = `Articulo leído: ${articulo.titulo}`;
    this.tareas.create({ usuarioId: userId, tareaCompletada: nombre } as any).subscribe({
      next: () => {
        this.existingArticleTasks.add(nombre);
        this.alert.success('Artículo marcado como leído correctamente.');
      },
      error: () => this.alert.error('No se pudo registrar la lectura.')
    });
  }

  volverAArticulos(): void {
    const role = this.authService.role;
    if (role === 'editor') {
      this.router.navigate(['/admin/articulos']);
    } else {
      this.router.navigate(['/usuario/articulos']);
    }
  }

  guardar(): void {
    if (!this.isEditMode) return;
    if (this.isCreateMode) {
      if (!this.form.titulo || !this.form.texto || !this.form.categoriaId) {
        this.alert.warning('Completa título, texto y categoría.');
        return;
      }
      this.articuloService.create(this.form as Articulo).subscribe({
        next: (art) => {
          this.alert.success('Artículo creado.');
          this.router.navigate(['/articulos', art._id]);
        },
        error: () => this.alert.error('No se pudo crear el artículo')
      });
      return;
    }
    if (!this.form._id) return;
    this.articuloService.update(String(this.form._id), this.form).subscribe({
      next: () => {
        this.alert.success('Artículo actualizado.');
        this.router.navigate(['/articulos', this.form._id]);
      },
      error: () => this.alert.error('No se pudo actualizar el artículo')
    });
  }

  private cargarTareasExistentes(): void {
    const userId = this.authService.id;
    if (!userId) return;

    this.tareas.getAll({ usuarioId: userId }).subscribe({
      next: tareas => {
        this.existingArticleTasks.clear();
        (tareas || []).forEach((t: any) => {
          if (t.tareaCompletada?.startsWith('Articulo leído:')) this.existingArticleTasks.add(t.tareaCompletada);
        });
      }
    });
  }

  sanitizeHtml(html: string | null | undefined): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(html || '');
  }

}
