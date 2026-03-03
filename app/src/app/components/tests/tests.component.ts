import { Component, ChangeDetectorRef, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CascadingSelectComponent, CascadingItem } from '../cascading-select/cascading-select.component';
import { RouterModule } from '@angular/router';
import { HttpClientModule } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { TestService } from '../../core/services/test.service';
import { AlertService } from '../../core/services/alert.service';
import { AuthService } from '../../core/services/auth.service';
import { TareasService } from '../../core/services/tareas.service';
import { CategoriaService } from '../../core/services/categoria.service';
import { CategoriaContenidoService } from '../../core/services/categoria-contenido.service';
import { CategoriaCacheService } from '../../core/services/categoria-cache.service';
import { TestItem } from '../../core/models/test.model';
import { User } from '../../core/models/user.model';
import { Categoria } from '../../core/models/categoria.model';

@Component({
  selector: 'app-tests',
  templateUrl: './tests.component.html',
  standalone: true,
  imports: [CommonModule, FormsModule, HttpClientModule, CascadingSelectComponent, RouterModule]
})
export class TestsComponent implements OnInit {
  static getCompletedCount(tests: TestItem[]): number {
    if (!Array.isArray(tests)) return 0;
    return tests.filter(test => !test.isDeleted).length;
  }

  tests: TestItem[] = [];
  testsPendientes: TestItem[] = [];
  testsRealizados: TestItem[] = [];
  filtroEstado: 'todos' | 'activo' | 'inactivo' = 'todos';
  estadoItems: CascadingItem[] = [
    { label: 'Todos', value: 'todos' },
    { label: 'Activo', value: 'activo' },
    { label: 'Inactivo', value: 'inactivo' },
  ];
  estadoNodo: CascadingItem | null = { label: 'Todos', value: 'todos' };
  testsFiltroNombre: string = '';
  categorias: Categoria[] = [];
  categoriaId: string | null = null;

  nuevoTest: TestItem = {
    nombre: '',
    preguntas: [{ tituloPregunta: '', opcionesRespuesta: ['', ''], respuestaCorrecta: '' }],
    logros: [],
    isDeleted: false,
    categoriaId: '',
    empresa: ''
  };
  testEditar: Partial<TestItem> | null = null;

  selectedLogros: { nombre: string; iconoUrl: string; _id?: string }[] = [];
  nuevoLogro: { nombre: string; iconoUrl: string } = { nombre: '', iconoUrl: '' };
  mostrarFormularioLogro: boolean = false;
  numPreguntas: number = 1;
  loading: boolean = true;

  constructor(
    private testService: TestService,
    private cdr: ChangeDetectorRef,
    private alert: AlertService,
    public authService: AuthService,
    private tareasService: TareasService,
    private categoriaService: CategoriaService,
    private categoriaContenidoService: CategoriaContenidoService,
    private categoriaCacheService: CategoriaCacheService,
    private route: ActivatedRoute
  ) { }

  ngOnInit(): void {
    // Obtener el ID de categoría de la ruta
    this.route.params.subscribe(params => {
      this.categoriaId = params['categoriaId'];
      this.cargarTests();
    });
    this.cargarCategorias();
    this.numPreguntas = this.nuevoTest.preguntas.length;
    this.testService.changes$.subscribe(() => this.cargarTests());
  }

  cargarTests(): void {
    if (this.categoriaId) {
      
      if (this.categoriaCacheService.hasCategoriaData(this.categoriaId)) {
        const testsFromCache = this.categoriaCacheService.getTests(this.categoriaId);
        
        if (this.authService.role === 'editor') {
          this.tests = testsFromCache; // Mostrar todos los tests
        } else {
          this.tests = testsFromCache.filter(test => !test.isDeleted); // Solo tests activos para usuarios
        }
        
        this.recalcularListasUsuario();
        this.loading = false;
        this.cdr.detectChanges();
        return;
      }
      
      this.categoriaContenidoService.getTestsPorCategoria(this.categoriaId).subscribe({
        next: response => {
          let testsFiltrados = response.data || [];
          if (this.categoriaId) {
            this.categoriaCacheService.setCategoriaData(this.categoriaId, { tests: testsFiltrados });
          }

          if (this.authService.role === 'editor') {
            this.tests = testsFiltrados; // Mostrar todos los tests
          } else {
            this.tests = testsFiltrados.filter(test => !test.isDeleted); // Solo tests activos para usuarios
          }
          this.recalcularListasUsuario();
          this.loading = false;
          this.cdr.detectChanges();
        },
        error: (error) => {
          
          this.loading = false;
        }
      });
    } else {
      // Si no hay categoriaId, usar el servicio general
      this.testService.getAll().subscribe({
        next: tests => {
          let testsFiltrados = tests;

          if (this.authService.role === 'editor') {
            this.tests = testsFiltrados; // Mostrar todos los tests
          } else {
            this.tests = testsFiltrados.filter(test => !test.isDeleted); // Solo tests activos para usuarios
          }
          this.recalcularListasUsuario();
          this.loading = false;
          this.cdr.detectChanges();
        },
        error: () => this.loading = false
      });
    }
  }

  onPickEstado(item: CascadingItem | null): void {
    const val = (item?.value as 'todos' | 'activo' | 'inactivo') ?? 'todos';
    this.filtroEstado = val;
    this.estadoNodo = item;
    this.cdr.detectChanges();
  }

  cargarCategorias(): void {
    this.categoriaService.getAll(1, 100, '').subscribe({
      next: response => {
        this.categorias = response.items || [];
      },
      error: error => { this.alert.error('Error al cargar las categorías'); }
    });
  }
  get testsFiltrados(): TestItem[] {
    let base = this.tests || [];
    if (this.authService.role === 'editor') {
      if (this.filtroEstado === 'activo') base = base.filter(t => !t.isDeleted);
      else if (this.filtroEstado === 'inactivo') base = base.filter(t => t.isDeleted);
    } else {
      // usuarios ya reciben activos en cargarTests
    }
    const q = (this.testsFiltroNombre || '').toLowerCase().trim();
    if (q) base = base.filter(t => (t.nombre || '').toLowerCase().includes(q));
    return base;
  }
  trackPregunta(index: number): number { return index; }
  trackOpcion(index: number): number { return index; }
  agregarPregunta(enEdicion: boolean = false): void {
    const test = enEdicion ? this.testEditar : this.nuevoTest;
    test?.preguntas?.push({ tituloPregunta: '', opcionesRespuesta: ['', ''], respuestaCorrecta: '' });
    this.numPreguntas = Math.max(1, (test?.preguntas?.length ?? 0));
  }

  agregarOpcion(indexPregunta: number, enEdicion: boolean = false): void {
    const test = enEdicion ? this.testEditar : this.nuevoTest;
    test?.preguntas?.[indexPregunta]?.opcionesRespuesta.push('');
  }

  eliminarPregunta(indexPregunta: number, enEdicion: boolean = false): void {
    const test = enEdicion ? this.testEditar : this.nuevoTest;
    if (!test?.preguntas || test.preguntas.length <= 1) return;
    test.preguntas.splice(indexPregunta, 1);
    if (!enEdicion) this.numPreguntas = test.preguntas.length;
  }

  eliminarOpcion(indexPregunta: number, indexOpcion: number, enEdicion: boolean = false): void {
    const test = enEdicion ? this.testEditar : this.nuevoTest;
    const opciones = test?.preguntas?.[indexPregunta]?.opcionesRespuesta;
    if (!opciones || opciones.length <= 1) return;
    opciones.splice(indexOpcion, 1);
  }

  actualizarNumeroPreguntas(): void {
    const n = Math.max(1, Math.floor(this.numPreguntas || 1));
    this.numPreguntas = n;
    const actual = this.nuevoTest.preguntas.length;
    if (n > actual) {
      for (let i = actual; i < n; i++) this.agregarPregunta(false);
    } else if (n < actual) {
      this.nuevoTest.preguntas.splice(n);
    }
  }
  crearTest(): void {
    if (!this.nuevoTest.categoriaId) {
      this.alert.error('Debe seleccionar una categoría para el test.');
      return;
    }

    // Obtener la empresa de la categoría seleccionada
    const categoriaSeleccionada = this.categorias.find(cat => cat._id === this.nuevoTest.categoriaId);
    if (!categoriaSeleccionada) {
      this.alert.error('No se pudo encontrar la categoría seleccionada.');
      return;
    }

    const empresaNombre = String((categoriaSeleccionada as any)?.empresa || '').trim();
    if (!empresaNombre) {
      this.alert.error('La categoría seleccionada no tiene una empresa asignada.');
      return;
    }

    const payload: any = {
      nombre: this.nuevoTest.nombre,
      preguntas: this.nuevoTest.preguntas.map(p => ({
        tituloPregunta: p.tituloPregunta,
        opcionesRespuesta: p.opcionesRespuesta.filter(o => !!o?.trim()),
        respuestaCorrecta: p.respuestaCorrecta
      })),
      logros: this.selectedLogros.map(l => ({ nombre: l.nombre, iconoUrl: l.iconoUrl })),
      isDeleted: this.nuevoTest.isDeleted,
      categoriaId: this.nuevoTest.categoriaId,
      empresa: empresaNombre
    };

    this.testService.create(payload).subscribe({
      next: () => {
        this.resetearFormulario();
        this.alert.successWithAutoClose('El test se creó correctamente.');
      },
      error: () => this.alert.error('No se pudo crear el test.')
    });
  }

  private resetearFormulario(): void {
    this.nuevoTest = {
      nombre: '',
      preguntas: [{ tituloPregunta: '', opcionesRespuesta: ['', ''], respuestaCorrecta: '' }],
      logros: [],
      isDeleted: false,
      categoriaId: '',
      empresa: ''
    };
    this.selectedLogros = [];
    this.nuevoLogro = { nombre: '', iconoUrl: '' };
    this.mostrarFormularioLogro = false;
    this.numPreguntas = this.nuevoTest.preguntas.length;
    (document.getElementById('crearTestCerrarBtn') as HTMLButtonElement)?.click();
    this.cargarTests();
  }
  agregarNuevoLogro(): void {
    if (!this.nuevoLogro.nombre?.trim()) return;
    const existe = this.selectedLogros.some(s => s.nombre.toLowerCase() === this.nuevoLogro.nombre.toLowerCase());
    if (existe) {
      this.alert.warning('Ya existe un logro con ese nombre.');
      return;
    }
    this.selectedLogros.push({
      nombre: this.nuevoLogro.nombre.trim(),
      iconoUrl: this.nuevoLogro.iconoUrl?.trim() || ''
    });
    this.nuevoLogro = { nombre: '', iconoUrl: '' };
    this.mostrarFormularioLogro = false;
  }

  cancelarNuevoLogro(): void {
    this.nuevoLogro = { nombre: '', iconoUrl: '' };
    this.mostrarFormularioLogro = false;
  }

  quitarLogroSeleccionado(index: number): void {
    if (index < 0 || index >= this.selectedLogros.length) return;
    this.selectedLogros.splice(index, 1);
  }
  abrirEditarTest(t: TestItem): void {
    this.testService.getOne(t._id!).subscribe(res => this.testEditar = { ...res });
  }

  guardarEdicionTest(): void {
    if (!this.testEditar?._id) return;
    const id = this.testEditar._id!;
    const { _id, ...rest } = this.testEditar as TestItem;
    this.testService.update(id, rest).subscribe({
      next: () => {
        (document.getElementById('editarTestCerrarBtn') as HTMLButtonElement)?.click();
        this.cargarTests();
        this.alert.successWithAutoClose('El test se actualizó correctamente.');
      },
      error: () => this.alert.error('No se pudo actualizar el test.')
    });
  }
  toggleTestStatus(t: TestItem): void {
    if (t.isDeleted) {
      this.alert.confirm(`¿Confirmas activar el test "${t.nombre}"?`).then(confirmed => {
        if (!confirmed || !t._id) return;
        this.testService.update(t._id, { isDeleted: false }).subscribe({
          next: () => {
            this.cargarTests();
            this.alert.successWithAutoClose('El test se activó correctamente.');
          },
          error: () => this.alert.error('No se pudo activar el test.')
        });
      });
    } else {
      this.alert.confirm(
        `¿Confirmas desactivar el test "${t.nombre}"?`,
        'Los usuarios dejarán de ver este test hasta que lo actives nuevamente.'
      ).then(confirmed => {
        if (!confirmed || !t._id) return;
        this.testService.update(t._id, { isDeleted: true }).subscribe({
          next: () => {
            this.cargarTests();
            this.alert.successWithAutoClose('El test se desactivó correctamente.');
          },
          error: () => this.alert.error('No se pudo desactivar el test.')
        });
      });
    }
  }

  confirmarEliminarTest(t: TestItem): void {
    this.alert.confirm(
      `¿Confirmas eliminar PERMANENTEMENTE el test "${t.nombre}"?`,
      '⚠️ ATENCIÓN: Esta acción NO se puede deshacer. El test será eliminado completamente de la base de datos.',
      'Sí, eliminar permanentemente',
      'Cancelar',
      'error'
    ).then(confirmed => {
      if (!confirmed || !t._id) return;
      this.testService.delete(t._id).subscribe({
        next: () => {
          this.cargarTests();
          this.alert.successWithAutoClose('El test se eliminó permanentemente.');
        },
        error: () => this.alert.error('No se pudo eliminar el test.')
      });
    });
  }
  private recalcularListasUsuario(): void {
    const userId = this.authService.id;
    if (!userId) {
      this.testsPendientes = [...(this.tests || [])];
      this.testsRealizados = [];
      return;
    }

    this.tareasService.getAll({ usuarioId: userId }).subscribe({
      next: (tareas) => {
        const tareasCompletadas = new Set<string>(
          (tareas || []).map((t: any) => String(t?.tareaCompletada || ''))
        );

        this.testsPendientes = [];
        this.testsRealizados = [];

        for (const test of this.tests || []) {
          // Solo incluir tests activos en las listas de usuarios
          if (test.isDeleted) continue;
          
          const testCompletado = `Test completado: ${test.nombre || 'Sin nombre'}`;
          const testNombreDirecto = test.nombre || 'Sin nombre';

          const encontradoCompletado = tareasCompletadas.has(testCompletado);
          const encontradoDirecto = tareasCompletadas.has(testNombreDirecto);

          if (encontradoCompletado || encontradoDirecto) {
            this.testsRealizados.push(test);
          } else {
            this.testsPendientes.push(test);
          }
        }
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.testsPendientes = [...(this.tests || [])];
        this.testsRealizados = [];
      }
    });
  }
}

