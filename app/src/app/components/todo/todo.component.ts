import { Component, ChangeDetectorRef, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { TodoService } from '../../core/services/todo.service';
import { UserTodoService } from '../../core/services/user-todo.service';
import { CategoriaCacheService } from '../../core/services/categoria-cache.service';
import { CategoriaService } from '../../core/services/categoria.service';
import { VideoService } from '../../core/services/video.service';
import { ArticuloService } from '../../core/services/articulo.service';
import { UserService } from '../../core/services/user.service';
import { TodoItem } from '../../core/models/todo.model';
import { Categoria } from '../../core/models/categoria.model';
import { AlertService } from '../../core/services/alert.service';
import { AuthService } from '../../core/services/auth.service';
import { TareasService } from '../../core/services/tareas.service';
import { TestService } from '../../core/services/test.service';
import { forkJoin } from 'rxjs';
import { CascadingSelectComponent, CascadingItem } from '../../components/cascading-select/cascading-select.component';
@Component({
  selector: 'app-todo',
  templateUrl: './todo.component.html',
  standalone: true,
  imports: [CommonModule, FormsModule, HttpClientModule, CascadingSelectComponent]
})
export class TodoComponent implements OnInit {
  todos: TodoItem[] = [];
  categorias: Categoria[] = [];
  categoriasPrincipales: Categoria[] = [];
  videosDisponibles: any[] = [];
  articulosDisponibles: any[] = [];
  testsDisponibles: any[] = [];
  nuevoTodo: Partial<TodoItem> = { titulo: '', tareasBase: [], categoriaId: null, activo: true };
  categoriaId: string | null = null;
  todoEditar: Partial<TodoItem> | null = null;
  loading = true;
  categoriaSeleccionada: string | null = null;
  tareasCompletadas: Set<string> = new Set();
  filtroEstado: 'todos' | 'activo' | 'inactivo' = 'todos';
  
  videoSeleccionado: string | null = null;
  articuloSeleccionado: string | null = null;
  testSeleccionado: string | null = null;
  videosSeleccionados: string[] = [];
  articulosSeleccionados: string[] = [];
  testsSeleccionados: string[] = [];
  mostrarTestsDropdown: boolean = false;
  
  videosFiltrados: any[] = [];
  articulosFiltrados: any[] = [];
  testsFiltrados: any[] = [];
 itemsCascada: CascadingItem[] = [];
 selectedNodo: CascadingItem | null = null;
 estadoItems: CascadingItem[] = [
   { label: 'Todo el progreso', value: 'todos' },
   { label: 'Activo', value: 'activo' },
   { label: 'Inactivo', value: 'inactivo' },
 ];
 estadoNodo: CascadingItem | null = { label: 'Todo el progreso', value: 'todos' };

  constructor(
    private todoService: TodoService,
    private categoriaService: CategoriaService,
    private videoService: VideoService,
    private articuloService: ArticuloService,
    private userService: UserService,
    private cdr: ChangeDetectorRef,
    private alert: AlertService,
    public authService: AuthService,
    private userTodos: UserTodoService,
    private tareasService: TareasService,
    private testService: TestService,
    private categoriaCacheService: CategoriaCacheService,
    private route: ActivatedRoute
  ) { }

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      this.categoriaId = params['categoriaId'];
      this.cargarDatosUnificados();
    });
  }

  private buildItemsCascada(): void {
    const allOption: CascadingItem = { label: 'Todas las categorías', value: null, icon: '🌐' };
    const parentItems: CascadingItem[] = (this.categoriasPrincipales || []).map((cat: Categoria) => ({
      label: cat.nombre,
      icon: '📁', 
      value: cat._id, 
      children: (cat._id ? this.getSubcategoriasPorPadre(cat._id) : []).map((sub: Categoria) => ({
        label: sub.nombre,
        value: sub._id, 
      })),
    }));
    this.itemsCascada = [allOption, ...parentItems];
  }
  private applyPreselection(): void {
    if (!this.categoriaSeleccionada) {
      this.selectedNodo = null;
      return;
    }
    const found = this.findByValue(this.itemsCascada, this.categoriaSeleccionada);
    this.selectedNodo = found ?? null;
  }
  
  private findByValue(items: CascadingItem[], value: any): CascadingItem | null {
    for (const it of items) {
      if (it.value === value) return it;
      if (it.children?.length) {
        const hit = this.findByValue(it.children, value);
        if (hit) return hit;
      }
    }
    return null;
  }
  cargarCategorias(): void {
    this.categoriaService.getAll(1, 100, '').subscribe({
      next: resp => { 
        let categoriasFiltradas = resp.items || [];
  
        if (this.authService.role !== 'editor') {
          const userId = this.authService.id;
          if (userId) {
            this.userService.getOne(userId).subscribe({
              next: (user) => {
                const userEmpresaNombre = String((user as any)?.empresa || '').trim().toLowerCase();
                this.categorias = categoriasFiltradas.filter(cat => 
                  !((cat as any)?.empresa) || String((cat as any)?.empresa || '').trim().toLowerCase() === userEmpresaNombre
                );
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
      error: () => this.alert.error('No se pudieron cargar las categorías.')
    });
  }
  onPick(item: CascadingItem | null): void {
    this.selectedNodo = item;
    this.categoriaSeleccionada = (item?.value === null || item == null) ? null : (item?.value as string);
    this.nuevoTodo.categoriaId = this.categoriaSeleccionada;
    this.filtrarContenidoPorCategoria();
    this.cdr.detectChanges();
  }

  onPickEstado(item: CascadingItem | null): void {
    const val = (item?.value as 'todos' | 'activo' | 'inactivo') ?? 'todos';
    this.filtroEstado = val;
    this.estadoNodo = item;
    this.cdr.detectChanges();
  }
  organizarCategorias(): void {
    this.categoriasPrincipales = this.categorias.filter(cat => !cat.categoriaPadre);
    this.buildItemsCascada();
    this.applyPreselection();
  }

  getNombreCategoriaPadre(categoriaId: string | null | undefined): string {
    if (!categoriaId) return '';
    return this.categorias.find(c => c._id === categoriaId)?.nombre || '';
  }

  getSubcategoriasPorPadre(categoriaPadreId: string): Categoria[] {
    return this.categorias.filter((sub: Categoria) => sub.categoriaPadre === categoriaPadreId);
  }

  cargarVideosYArticulos(): void {
    if (this.authService.role === 'editor') {
      forkJoin({
        videos: this.videoService.getAll(),
        articulos: this.articuloService.getAll(),
        tests: this.testService.getAll(),
        categorias: this.categoriaService.getAll(1, 100, '')
      }).subscribe({
        next: ({ videos, articulos, tests, categorias }) => {
          this.videosDisponibles = videos || [];
          this.articulosDisponibles = articulos || [];
          this.testsDisponibles = tests || [];
          this.categorias = categorias.items || [];
          this.organizarCategorias();
          
          this.filtrarContenidoPorCategoria();
          
          this.cdr.detectChanges();
        },
        error: () => {
          this.alert.error('No se pudieron cargar videos, artículos y tests.');
        }
      });
    }
  }
  private cargarDatosUnificados(): void {
    this.loading = true;
    
    if (this.authService.role === 'editor') {
      this.cargarTodos();
      this.cargarCategorias();
      this.cargarVideosYArticulos();
    } else {
      const userId = this.authService.id;
      if (!userId) {
        this.loading = false;
        return;
      }

      this.userService.getOne(userId).subscribe({
        next: (user) => {
          const userEmpresaNombre = String((user as any)?.empresa || '').trim().toLowerCase();
          
          forkJoin({
            todos: this.userTodos.getActiveTodosForCurrentUser(),
            tareas: this.tareasService.getAll({ usuarioId: userId }),
            categorias: this.categoriaService.getAll(1, 100, '')
          }).subscribe({
            next: ({ todos, tareas, categorias }) => {
              const categoriasUser = categorias.items?.filter((cat: any) => 
                !cat?.empresa || String(cat?.empresa || '').trim().toLowerCase() === userEmpresaNombre
              ) || [];
              
              let todosFiltrados = todos.filter(todo => {
                if (!todo.categoriaId) return true;
                return categoriasUser.some(cat => cat._id === todo.categoriaId);
              });
              if (this.categoriaId) {
                todosFiltrados = todosFiltrados.filter(todo => (todo as any).categoriaId === this.categoriaId);
            
              }
              
              this.todos = todosFiltrados;
              this.categorias = categoriasUser;
              this.organizarCategorias();
              
              this.tareasCompletadas = new Set(
                (tareas || []).map((tarea: any) => String(tarea?.tareaCompletada || ''))
              );
              
              this.loading = false;
              this.cdr.detectChanges();
            },
            error: () => {
              this.loading = false;
              this.alert.error('No se pudieron cargar los datos.');
            }
          });
        },
        error: () => {
          this.loading = false;
          this.alert.error('No se pudo obtener la información del usuario.');
        }
      });
    }
  }

  private cargarTodos(): void {
    this.todoService.getAll().subscribe({
      next: data => { 
        let todosFiltrados = data;
     
        if (this.categoriaId) {
          todosFiltrados = data.filter(todo => (todo as any).categoriaId === this.categoriaId);
        }
        
        this.todos = todosFiltrados; 
        this.loading = false; 
        this.cdr.detectChanges(); 
      },
      error: () => { this.loading = false; }
    });
  }
  isTareaCompletadaPorCategoria(nombreTarea: string, todo: TodoItem): boolean {
    const tareaCompletada = String(nombreTarea || '').trim();

    if (this.tareasCompletadas.has(tareaCompletada)) {
      return true;
    }
    
    if (tareaCompletada.toLowerCase().includes('ver video:')) {
      const videoTitulo = tareaCompletada.replace('Ver video:', '').trim();
      return Array.from(this.tareasCompletadas).some(tarea => 
        tarea.toLowerCase().includes('video visualizado:') && 
        tarea.toLowerCase().includes(videoTitulo.toLowerCase())
      );
    }

    if (tareaCompletada.toLowerCase().includes('leer artículo:')) {
      const articuloTitulo = tareaCompletada.replace('Leer artículo:', '').trim();
      return Array.from(this.tareasCompletadas).some(tarea => 
        tarea.toLowerCase().includes('articulo leído:') && 
        tarea.toLowerCase().includes(articuloTitulo.toLowerCase())
      );
    }
    
    if (tareaCompletada.toLowerCase().includes('ver video')) {
      return Array.from(this.tareasCompletadas).some(tarea => 
        tarea.toLowerCase().includes('video visualizado:')
      );
    }
    
    if (tareaCompletada.toLowerCase().includes('leer articulo')) {
      return Array.from(this.tareasCompletadas).some(tarea => 
        tarea.toLowerCase().includes('articulo leído:')
      );
    }

    if (tareaCompletada.toLowerCase().includes('realizar test:')) {
      const testNombre = tareaCompletada.replace('Realizar test:', '').trim();
      return Array.from(this.tareasCompletadas).some(tarea => 
        (tarea.toLowerCase().includes('test completado:') && 
         tarea.toLowerCase().includes(testNombre.toLowerCase())) ||
        tarea.toLowerCase() === testNombre.toLowerCase()
      );
    }
    
    return false;
  }
  isTodoCompletado(todo: TodoItem): boolean {
    if (!todo.tareasBase || todo.tareasBase.length === 0) return false;
    return todo.tareasBase.every(tarea => this.isTareaCompletadaPorCategoria(tarea.nombreTarea, todo));
  }

  get todosFiltrados(): TodoItem[] {
    let filtrados = this.todos;
    if (this.categoriaSeleccionada) {
      const ids = new Set(this.getDescendantCategoryIds(this.categoriaSeleccionada));
      filtrados = filtrados.filter(t => {
        const todoCatId = typeof (t as any).categoriaId === 'object' ? (t as any).categoriaId?._id : (t as any).categoriaId;
        return ids.has(todoCatId);
      });
    }
    return filtrados;
  }

  get todosActivos(): TodoItem[] {
    const base = this.todosFiltrados;
    if (this.authService.role === 'editor') {
      if (this.filtroEstado === 'activo') return base.filter(t => t.activo !== false);
      if (this.filtroEstado === 'inactivo') return base.filter(t => t.activo === false);
      return base;
    }
    return base.filter(t => t.activo !== false);
  }

  obtenerNombreCategoria(id?: string | null | any): string {
    if (id && typeof id === 'object' && id.nombre) {
      return id.nombre;
    }
    if (id && typeof id === 'string') {
      return this.categorias.find(c => c._id === id)?.nombre || 'Sin categoría';
    }
    return 'Sin categoría';
  }

  crearTodo(): void {
    if (!this.nuevoTodo.titulo) {
      this.alert.error('Debes ingresar un título para la tarea.');
      return;
    }
    
    if (!this.nuevoTodo.categoriaId) {
      this.alert.error('Debes seleccionar una categoría.');
      return;
    }
    
    if (!this.hayContenidoDisponible()) {
      this.alert.error('No hay contenido disponible para crear tareas en la categoría seleccionada.');
      return;
    }
    
    const todasLasTareas = [
      ...this.videosSeleccionados.map(video => `Ver video: ${video}`),
      ...this.articulosSeleccionados.map(articulo => `Leer artículo: ${articulo}`),
      ...this.testsSeleccionados.map(test => `Realizar test: ${test}`)
    ];
    
    const todoParaCrear = {
      ...this.nuevoTodo,
      tareasBase: todasLasTareas.map(nombre => ({ nombreTarea: nombre, completada: false }))
    };
    
    this.todoService.create(todoParaCrear).subscribe({
      next: () => {
        this.resetearFormularioTodo();
        this.alert.successWithAutoClose('Todo creado correctamente.');
      },
      error: () => this.alert.error('No se pudo crear el todo.')
    });
  }

  abrirEditar(t: TodoItem): void {
    this.todoService.getOne(t._id!).subscribe(res => this.todoEditar = { ...res });
  }

  guardarEdicion(): void {
    if (!this.todoEditar || !this.todoEditar._id) return;
    const { _id, ...rest } = this.todoEditar as TodoItem;
    this.todoService.update(_id!, rest).subscribe({
      next: () => { 
        (document.getElementById('editarTodoCerrarBtn') as HTMLButtonElement)?.click();
        this.cargarDatosUnificados(); 
        this.alert.successWithAutoClose('Todo actualizado correctamente.'); 
      },
      error: () => this.alert.error('No se pudo actualizar el todo.')
    });
  }

  confirmarEliminar(t: TodoItem): void {
    this.alert.confirm(
      `¿Eliminar "${t.titulo}"?`,
      'Esta acción no se puede deshacer.',
      'Sí, eliminar',
      'Cancelar',
      'warning'
    ).then(ok => {
      if (!ok || !t._id) return;
      this.todoService.delete(t._id).subscribe({
        next: () => { this.cargarDatosUnificados(); this.alert.successWithAutoClose('Todo eliminado correctamente.'); },
        error: () => this.alert.error('No se pudo eliminar el todo.')
      });
    });
  }

  agregarVideoSeleccionado(): void {
    if (this.videoSeleccionado && !this.videosSeleccionados.includes(this.videoSeleccionado)) {
      this.videosSeleccionados.push(this.videoSeleccionado);
      this.videoSeleccionado = null;
    }
  }

  removerVideoSeleccionado(index: number): void {
    this.videosSeleccionados.splice(index, 1);
  }

  agregarArticuloSeleccionado(): void {
    if (this.articuloSeleccionado && !this.articulosSeleccionados.includes(this.articuloSeleccionado)) {
      this.articulosSeleccionados.push(this.articuloSeleccionado);
      this.articuloSeleccionado = null;
    }
  }

  removerArticuloSeleccionado(index: number): void {
    this.articulosSeleccionados.splice(index, 1);
  }

  addTareaBaseEdit(input: HTMLInputElement): void {
    if (input.value?.trim()) {
      this.todoEditar?.tareasBase?.push({ nombreTarea: input.value.trim(), completada: false });
      input.value = '';
    }
  }

  removeTareaBaseEdit(index: number): void {
    if (this.todoEditar?.tareasBase) {
      this.todoEditar.tareasBase.splice(index, 1);
    }
  }

  trackTodo(index: number, t: TodoItem): string | number { return t?._id || index; }

  hayContenidoDisponible(): boolean {
    return !!this.nuevoTodo.categoriaId && (this.videosFiltrados.length > 0 || this.articulosFiltrados.length > 0 || this.testsFiltrados.length > 0);
  }

  getMensajeContenido(tipo: 'videos' | 'articulos'): string {
    const lista = tipo === 'videos' ? this.videosFiltrados : this.articulosFiltrados;
    return lista.length === 0 ? `No hay ${tipo} disponibles` : `Seleccionar ${tipo.slice(0, -1)}...`;
  }

  private resetearFormularioTodo(): void {
    this.nuevoTodo = { titulo: '', tareasBase: [], categoriaId: null, activo: true };
    this.videosSeleccionados = [];
    this.articulosSeleccionados = [];
    this.testsSeleccionados = [];
    this.videoSeleccionado = null;
    this.articuloSeleccionado = null;
    this.testSeleccionado = null;
    this.mostrarTestsDropdown = false;
    this.cargarDatosUnificados();
  }

  filtrarContenidoPorCategoria(): void {
    const categoriaId = this.nuevoTodo.categoriaId as string | null;
    
    if (!categoriaId) {
      this.videosFiltrados = [];
      this.articulosFiltrados = [];
      this.testsFiltrados = [];
      return;
    }
    
    const ids = new Set(this.getDescendantCategoryIds(categoriaId));
    this.videosFiltrados = this.videosDisponibles.filter(video => {
      const videoCategoriaId = typeof video.categoriaId === 'object' ? video.categoriaId?._id : video.categoriaId;
      return ids.has(videoCategoriaId);
    });
    
    this.articulosFiltrados = this.articulosDisponibles.filter(articulo => {
      const articuloCategoriaId = typeof articulo.categoriaId === 'object' ? articulo.categoriaId?._id : articulo.categoriaId;
      return ids.has(articuloCategoriaId);
    });
    
    this.testsFiltrados = this.testsDisponibles.filter(test => {
      const testCategoriaId = typeof test.categoriaId === 'object' ? test.categoriaId?._id : test.categoriaId;
      return ids.has(testCategoriaId);
    });
    
    this.videoSeleccionado = null;
    this.articuloSeleccionado = null;
  }

  private getDescendantCategoryIds(parentId: string): string[] {
    const collected: string[] = [];
    const queue: string[] = [parentId];
    while (queue.length) {
      const current = queue.shift()!;
      if (!collected.includes(current)) collected.push(current);
      const children = this.categorias.filter((c: Categoria) => c.categoriaPadre === current);
      for (const child of children) {
        const childId = child?._id;
        if (childId && !collected.includes(childId)) {
          queue.push(childId);
        }
      }
    }
    return collected;
  }

  // Métodos para manejar tests
  agregarTestSeleccionado(): void {
    if (this.testSeleccionado && !this.testsSeleccionados.includes(this.testSeleccionado)) {
      this.testsSeleccionados.push(this.testSeleccionado);
      this.testSeleccionado = null;
    }
  }

  toggleTestsDropdown(): void {
    this.mostrarTestsDropdown = !this.mostrarTestsDropdown;
  }

  cerrarTestsDropdown(): void {
    this.mostrarTestsDropdown = false;
  }

  toggleTestSeleccionado(testNombre: string): void {
    const index = this.testsSeleccionados.indexOf(testNombre);
    if (index > -1) {
      // Si ya está seleccionado, lo removemos
      this.testsSeleccionados.splice(index, 1);
    } else {
      // Si no está seleccionado, lo agregamos
      this.testsSeleccionados.push(testNombre);
    }
  }

  removerTestSeleccionado(index: number): void {
    this.testsSeleccionados.splice(index, 1);
  }

  trackByTestId(index: number, test: any): string {
    return test._id || test.nombre || index.toString();
  }

  getMensajeContenidoTests(): string {
    if (this.testsFiltrados.length === 0) {
      return 'No hay tests disponibles en esta categoría';
    }
    return 'Seleccionar tests';
  }
}
