import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CascadingSelectComponent, CascadingItem } from '../cascading-select/cascading-select.component';
import { HttpClientModule } from '@angular/common/http';
import { Router, ActivatedRoute } from '@angular/router';
import { ArticuloService } from '../../core/services/articulo.service';
import { Articulo } from '../../core/models/articulo.model';
import { Categoria } from '../../core/models/categoria.model';
import { VideoItem } from '../../core/models/video.model';
import { CategoriaService } from '../../core/services/categoria.service';
import { AuthService } from '../../core/services/auth.service';
import { AlertService } from '../../core/services/alert.service';
import { TareasService } from '../../core/services/tareas.service';
import { UserService } from '../../core/services/user.service';
import { User } from '../../core/models/user.model';
import { CategoriaCacheService } from '../../core/services/categoria-cache.service';
import { CategoriaContenidoService } from '../../core/services/categoria-contenido.service';
import { VideoService } from '../../core/services/video.service';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { CKEditorModule } from '@ckeditor/ckeditor5-angular';
import ClassicEditor from '@ckeditor/ckeditor5-build-classic';

// Adaptador simple que convierte imágenes a Base64 para insertarlas en el contenido
class Base64UploadAdapter {
    private fileLoader: any;
    constructor(loader: any) {
        this.fileLoader = loader;
    }
    upload(): Promise<any> {
        return this.fileLoader.file.then((file: File) => new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve({ default: reader.result as string });
            reader.onerror = err => reject(err);
            reader.readAsDataURL(file);
        }));
    }
    abort(): void { /* no-op */ }
}

function Base64UploadAdapterPlugin(editor: any) {
    editor.plugins.get('FileRepository').createUploadAdapter = (loader: any) => new Base64UploadAdapter(loader);
}

@Component({
    selector: 'app-articulos',
    standalone: true,
    imports: [CommonModule, FormsModule, HttpClientModule, CascadingSelectComponent, CKEditorModule],
    templateUrl: './articulo.component.html'
})

export class ArticuloComponent implements OnInit {
    articulos: Articulo[] = [];
    categorias: Categoria[] = [];
    categoriasPrincipales: Categoria[] = [];
    subcategorias: Categoria[] = [];
    nuevoArticulo: Partial<Articulo> = { titulo: '', texto: '', autor: '', categoriaId: '' };
    editando: Articulo = this.getArticuloVacio();
    editandoActivo = false;
    categoriaId: string | null = null;

    categoriaSeleccionada = '';
    itemsCascada: CascadingItem[] = [];
    selectedNodo: CascadingItem | null = null;
    rolActual: string | null = null;
    articuloVer: Articulo | null = null;

    private existingArticleTasks = new Set<string>();

    public Editor: any = ClassicEditor;
    public editorConfig = {
        toolbar: [
            'heading', '|', 'bold', 'italic', 'link', 'bulletedList', 'numberedList', '|',
            'insertTable', 'imageUpload', 'mediaEmbed', 'blockQuote', '|', 'undo', 'redo'
        ],
        language: 'es',
        image: {
            toolbar: [
                'imageTextAlternative',
                'toggleImageCaption',
                'imageStyle:inline',
                'imageStyle:block',
                'imageStyle:side',
                'resizeImage'
            ],
            resizeUnit: '%',
            resizeOptions: [
                { name: 'resizeImage:original', value: null, label: 'Original' },
                { name: 'resizeImage:25', value: '25', label: '25%' },
                { name: 'resizeImage:50', value: '50', label: '50%' },
                { name: 'resizeImage:75', value: '75', label: '75%' },
                { name: 'resizeImage:100', value: '100', label: '100%' }
            ]
        },
        // Desactivar plugins del super-build que requieren servicios en la nube o colaboración
        removePlugins: [
            'RealTimeCollaborativeComments',
            'RealTimeCollaborativeTrackChanges',
            'RealTimeCollaborativeRevisionHistory',
            'PresenceList',
            'Comments',
            'TrackChanges',
            'RevisionHistory',
            'CloudServices',
            // Opcionales no usados en este proyecto
            'ExportPdf',
            'ExportWord',
            'CKBox',
            'CKFinder',
            'EasyImage'
        ],
        link: {
            addTargetToExternalLinks: true,
            decorators: {
                openInNewTab: {
                    mode: 'manual',
                    label: 'Abrir en nueva pestaña',
                    attributes: {
                        target: '_blank',
                        rel: 'noopener noreferrer'
                    }
                }
            }
        },
        table: {
            contentToolbar: [ 'tableColumn', 'tableRow', 'mergeTableCells' ]
        },
        extraPlugins: [ Base64UploadAdapterPlugin ]
    } as any;

    // Editor instances para insertar contenido programáticamente
    private editorCrearInstance: any;
    private editorEditarInstance: any;

    // Videos disponibles y selección para embeber
    videos: VideoItem[] = [];
    videoSeleccionadoUrl: string = '';

    constructor(
        private articuloService: ArticuloService,
        private categoriaService: CategoriaService,
        private authService: AuthService,
        private alert: AlertService,
        private tareas: TareasService,
        private userService: UserService,
        private categoriaCacheService: CategoriaCacheService,
        private categoriaContenidoService: CategoriaContenidoService,
        private videoService: VideoService,
        private sanitizer: DomSanitizer,
        private router: Router,
        private route: ActivatedRoute
    ) { }

    ngOnInit(): void {
        this.rolActual = this.authService.role;
        this.route.params.subscribe(params => {
            this.categoriaId = params['categoriaId'];
            this.cargarArticulos();
        });
        this.cargarCategorias();
        this.cargarTareasExistentes();
        this.cargarVideosDisponibles();
    }

    trackArticulo = (_: number, a: Articulo) => a?._id;
    trackCategoria = (_: number, c: Categoria) => c?._id;

    get articulosFiltrados(): Articulo[] {
        return this.categoriaSeleccionada
            ? this.articulos.filter(a => a.categoriaId === this.categoriaSeleccionada)
            : this.articulos;
    }

    obtenerNombreCategoria(categoriaId: string): string {
        return this.categorias.find(c => c._id === categoriaId)?.nombre || 'Sin categoría';
    }

    private getArticuloVacio(): Articulo {
        return { _id: '', titulo: '', texto: '', autor: '', categoriaId: '', historialEdiciones: [], createdAt: new Date(), updatedAt: new Date() };
    }

    cargarArticulos(): void {
        if (this.categoriaId) {
            if (this.categoriaCacheService.hasCategoriaData(this.categoriaId)) {
                const articulosFromCache = this.categoriaCacheService.getArticulos(this.categoriaId);

                if (this.rolActual === 'editor') {
                    this.articulos = articulosFromCache;
                } else {

                    this.articulos = articulosFromCache;
                }
                return;
            }

            this.categoriaContenidoService.getArticulosPorCategoria(this.categoriaId).subscribe({
                next: response => {
                    let articulosFiltrados = response.data || [];


                    if (this.categoriaId) {
                        this.categoriaCacheService.setCategoriaData(this.categoriaId, { articulos: articulosFiltrados });
                    }

                    if (this.rolActual === 'editor') {
                        this.articulos = articulosFiltrados;
                    } else {

                        this.articulos = articulosFiltrados;
                    }
                },
                error: err => {
                    console.error('Error al cargar artículos por categoría:', err);
                }
            });
        } else {
            this.articuloService.getAll().subscribe({
                next: data => {
                    const articulosNormalizados = data.map(a => ({
                        ...a,
                        categoriaId: typeof a.categoriaId === 'object' ? (a.categoriaId as any)._id : a.categoriaId
                    }));

                    let articulosFiltrados = articulosNormalizados;

                    this.articulos = this.rolActual === 'editor' ? articulosFiltrados : [];
                    if (this.rolActual !== 'editor') this.filtrarArticulosPorEmpresa(articulosFiltrados);
                },
                error: err => console.error(err)
            });
        }
    }

    cargarCategorias(): void {
        this.categoriaService.getAll(1, 100).subscribe({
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
                            },
                            error: () => {
                                this.categorias = categoriasFiltradas;
                                this.organizarCategorias();
                            }
                        });
                    } else {
                        this.categorias = categoriasFiltradas;
                        this.organizarCategorias();
                    }
                } else {
                    this.categorias = categoriasFiltradas;
                    this.organizarCategorias();
                }
            },
            error: err => console.error(err)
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
        this.categoriaSeleccionada = (item?.value as string) || '';
    }

    crearArticuloView(): void {
        this.router.navigate(['/articulos/nuevo']);
    }

    verArticulo(articulo: Articulo): void {
        if (articulo._id) {
            this.router.navigate(['/articulos', articulo._id]);
        }
    }

    isArticuloAlreadyRead = (a: Articulo) => this.existingArticleTasks.has(`Articulo leído: ${a.titulo}`);

    marcarArticuloLeido(articulo: Articulo | null): void {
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
            next: () => this.existingArticleTasks.add(nombre),
            error: () => this.alert.error('No se pudo registrar la lectura.')
        });
    }

    eliminarArticulo(id: string): void {
        this.articuloService.getOne(id).subscribe({
            next: articulo => {
                this.alert.confirm(`¿Eliminar "${articulo.titulo}"?`, 'Esta acción no se puede deshacer.', 'Sí, eliminar', 'Cancelar', 'warning')
                    .then(confirmed => {
                        if (confirmed) {
                            this.articuloService.delete(id).subscribe({
                                next: () => {
                                    this.cargarArticulos();
                                    this.alert.successWithAutoClose('El artículo se eliminó correctamente.');
                                },
                                error: () => this.alert.error('No se pudo eliminar el artículo.')
                            });
                        }
                    });
            },
            error: () => this.alert.error('No se pudo obtener el artículo.')
        });
    }

    editarArticuloView(articulo: Articulo): void {
        if (articulo?._id) {
            this.router.navigate(['/articulos', articulo._id], { queryParams: { edit: 1 } });
        }
    }

    // edición en vista dedicada ahora; métodos antiguos eliminados

    // CKEditor ready handlers para capturar instancia
    onEditorCrearReady(editor: any): void {
        this.editorCrearInstance = editor;
    }

    onEditorEditarReady(editor: any): void {
        this.editorEditarInstance = editor;
    }

    // Carga de videos para embeber
    private cargarVideosDisponibles(): void {
        this.videoService.getAll().subscribe({
            next: (videos) => {
                this.videos = videos || [];
            },
            error: () => {
                this.videos = [];
            }
        });
    }

    // Insertar video en el editor de creación
    insertarVideoEnCrear(): void {
        const url = (this.videoSeleccionadoUrl || '').trim();
        if (!url || !this.editorCrearInstance) { return; }
        this.insertarVideoEnEditor(this.editorCrearInstance, url);
    }

    // Insertar video en el editor de edición
    insertarVideoEnEditar(url: string): void {
        const videoUrl = (url || '').trim();
        if (!videoUrl || !this.editorEditarInstance) { return; }
        this.insertarVideoEnEditor(this.editorEditarInstance, videoUrl);
    }

    // Lógica común de inserción (usa comando insertMedia si existe; si no, inserta iframe/oEmbed)
    private insertarVideoEnEditor(editor: any, url: string): void {
        const safeUrl = this.toYouTubeEmbedUrl(url) || url;
        try {
            if (editor?.commands?.get && editor.commands.get('insertMedia')) {
                editor.execute('insertMedia', { url: safeUrl });
            } else {
                // Fallback: insertar iframe para mejor compatibilidad
                const html = `<div class=\"ratio ratio-16x9\"><iframe src=\"${safeUrl}\" title=\"Video\" frameborder=\"0\" allow=\"accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share\" allowfullscreen></iframe></div>`;
                const current = editor.getData?.() || '';
                editor.setData?.(`${current}${current ? '<p></p>' : ''}${html}`);
            }
        } catch {
            // Silenciar errores de inserción
        }
    }

    // Convierte URLs de YouTube en formato embed cuando aplica
    private toYouTubeEmbedUrl(url: string): string | null {
        try {
            const u = new URL(url);
            if (u.hostname.includes('youtube.com') || u.hostname.includes('youtu.be')) {
                let id = '';
                if (u.hostname.includes('youtu.be')) {
                    id = u.pathname.replace('/', '');
                } else {
                    id = u.searchParams.get('v') || '';
                }
                return id ? `https://www.youtube.com/embed/${id}` : url;
            }
            return url;
        } catch {
            return url;
        }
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

    private filtrarArticulosPorEmpresa(articulos: Articulo[]): void {
        const userId = this.authService.id;
        if (!userId) { this.articulos = []; return; }

        this.userService.getOne(userId).subscribe({
            next: (user: User) => {
                const categoriasEmpresa = user?.categoriasEmpresa || [];
                if (!categoriasEmpresa.length) { this.articulos = []; this.alert.info('Tu empresa no tiene categorías asignadas.'); return; }

                const ids = categoriasEmpresa.map(c => c._id);
                articulos.forEach((articulo, index) => {
                    const _ = index;
                });

                this.articulos = articulos.filter(a => ids.includes(String(a.categoriaId || '')));
            },
            error: () => {
                this.articulos = [];
                this.alert.error('No se pudo obtener la información del usuario.');
            }
        });
    }

    sanitizeHtml(html: string | null | undefined): SafeHtml {
        return this.sanitizer.bypassSecurityTrustHtml(html || '');
    }
}
