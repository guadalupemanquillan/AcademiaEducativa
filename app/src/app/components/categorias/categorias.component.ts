import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CascadingSelectComponent, CascadingItem } from '../cascading-select/cascading-select.component';
import { HttpClientModule } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { CategoriaService } from '../../core/services/categoria.service';
import { Categoria, CategoriaPaginatedResponse } from '../../core/models/categoria.model';
import { EmpresaService } from '../../core/services/empresa.service';
import { Empresa } from '../../core/models/empresa.model';
import { AlertService } from '../../core/services/alert.service';
import { AuthService } from '../../core/services/auth.service';
import { UserService } from '../../core/services/user.service';
import { User } from '../../core/models/user.model';
@Component({
  selector: 'app-categorias',
  standalone: true,
  imports: [CommonModule, FormsModule, HttpClientModule, CascadingSelectComponent],
  templateUrl: './categorias.component.html',
})
export class CategoriasComponent implements OnInit {
  filtroNombre: string = '';
  filtroEmpresa: string = '';
  empresaItems: CascadingItem[] = [ { label: 'Todas las empresas', value: '' } ];
  empresaNodo: CascadingItem | null = { label: 'Todas las empresas', value: '' };
  
  nuevaCategoria: Partial<Categoria> = { nombre: '', categoriaPadre: null, jerarquia: 0, empresa: '' };
  categoriaEditar: Partial<Categoria> | null = null;
  todasCategorias: Categoria[] = [];
  empresas: Empresa[] = [];
  categoriasPrincipales: Categoria[] = [];
  categoriaExpandida: string | null = null;
  categoriasPorEmpresa: Categoria[] = []; 
  categoriaHover: Categoria | null = null;
  isUserMode: boolean = false;
  userEmpresaNombre: string = '';

  constructor(
    private categoriaService: CategoriaService, 
    private alert: AlertService, 
    private empresaService: EmpresaService,
    private route: ActivatedRoute,
    private authService: AuthService,
    private userService: UserService,
    private router: Router
  ) {}

  ngOnInit(): void {
    const currentUrl = window.location.pathname;
    this.isUserMode = currentUrl.includes('/usuario/categoria');
    
    if (this.isUserMode) {
      this.cargarCategoriasUsuario();
    } else {
      this.cargarTodasCategorias();
      this.cargarEmpresas();
    }
  }

  cargarCategoriasUsuario(): void {
    const userId = this.authService.id;
    if (!userId) return;

    this.userService.getOne(userId).subscribe({
      next: (user: User) => {
        this.userEmpresaNombre = String(user?.empresa || '').trim();
        
        this.categoriaService.getAll(1, 1000, '', this.userEmpresaNombre || '').subscribe({ 
          next: resp => {
            this.todasCategorias = resp.items || [];
            this.organizarCategoriasPrincipales();
          }, 
          error: () => this.todasCategorias = [] 
        });
      },
      error: (error) => { }
    });
  }

  cargarTodasCategorias(): void {
    let filtroNombre = this.filtroNombre || '';
    let filtroEmpresa = this.filtroEmpresa || '';
    
    this.categoriaService.getAll(1, 1000, filtroNombre, filtroEmpresa).subscribe({ 
      next: resp => {
        this.todasCategorias = resp.items || [];
        this.organizarCategoriasPrincipales();
      }, 
      error: () => this.todasCategorias = [] 
    });
  }

  cargarEmpresas(): void {
    this.empresaService.getAll().subscribe({ next: emps => {
      this.empresas = emps || [];
      this.empresaItems = [ { label: 'Todas las empresas', value: '' },
        ...this.empresas.map(e => ({ label: e.nombre, value: e.nombre } as CascadingItem))
      ];
    }, error: () => { this.empresas = []; this.empresaItems = [ { label: 'Todas las empresas', value: '' } ]; } });
  }

  crearCategoria(): void {
    if (!this.nuevaCategoria.nombre) return;
    this.categoriaService.create(this.nuevaCategoria).subscribe({
      next: () => {
        this.nuevaCategoria = { nombre: '', categoriaPadre: null, jerarquia: 0, empresa: '' };
        (document.getElementById('crearCategoriaCerrarBtn') as HTMLButtonElement)?.click();
        this.cargarTodasCategorias();
        this.alert.successWithAutoClose('La categoría se creó correctamente.');
      },
      error: err => this.alert.error(err?.error?.error || 'No se pudo crear la categoría.')
    });
  }

  categoriaNombrePorId(id?: string | null): string {
    return this.todasCategorias.find(c => c._id === id)?.nombre || '-';
  }

  empresaNombrePorId(id?: string | null): string {
    const name = String(id || '').trim();
    if (!name) return 'Sin empresa';
    return name;
  }

  abrirEditarCategoria(cat: Categoria): void {
    if (!cat._id) return;
    this.categoriaService.getOne(cat._id).subscribe(c => this.categoriaEditar = { ...c });
  }

  guardarEdicionCategoria(): void {
    if (!this.categoriaEditar?._id) return;
    this.categoriaService.update(this.categoriaEditar._id, this.categoriaEditar).subscribe({
      next: () => {
        (document.getElementById('editarCategoriaCerrarBtn') as HTMLButtonElement)?.click();
        this.cargarTodasCategorias();
        this.alert.successWithAutoClose('La categoría se actualizó correctamente.');
      },
      error: () => this.alert.error('No se pudo actualizar la categoría.')
    });
  }

  confirmarEliminarCategoria(cat: Categoria): void {
    if (!cat._id) return;
    this.alert.confirm(`¿Confirmas eliminar la categoría "${cat.nombre}"?`, 'Esta acción no se puede deshacer.', 'Sí, eliminar', 'Cancelar', 'warning')
      .then(confirmed => confirmed && this.categoriaService.delete(cat._id!).subscribe({
        next: () => { this.cargarTodasCategorias(); this.alert.successWithAutoClose('La categoría se eliminó correctamente.'); },
        error: () => this.alert.error('No se pudo eliminar la categoría.')
      }));
  }

  trackCategoria(index: number, c: Categoria): string | number { return c?._id || index; }
  static getParentCount(categorias: Categoria[]): number {
    if (!Array.isArray(categorias)) return 0;
    return categorias.filter(cat => !cat.categoriaPadre).length;
  }

  organizarCategoriasPrincipales(): void {
    this.categoriasPrincipales = this.todasCategorias.filter(cat => !cat.categoriaPadre);
  }

  getSubcategorias(categoriaId: string): Categoria[] {
    return this.todasCategorias.filter(cat => cat.categoriaPadre === categoriaId);
  }

  getSubcategoriasTodas(): Categoria[] {
    return this.todasCategorias.filter(cat => cat.categoriaPadre !== null);
  }

  toggleSubcategorias(categoria: Categoria): void {
    if (this.categoriaExpandida === categoria._id) {
      this.categoriaExpandida = null;
    } else {
      this.categoriaExpandida = categoria._id!;
    }
  }

  isCategoriaExpandida(categoriaId: string): boolean {
    return this.categoriaExpandida === categoriaId;
  }

  onEmpresaChange(): void {
    if (this.nuevaCategoria.empresa) {
      this.categoriasPorEmpresa = this.todasCategorias.filter(cat => 
        !cat.categoriaPadre && String((cat as any).empresa || '').trim().toLowerCase() === String(this.nuevaCategoria.empresa || '').trim().toLowerCase()
      );
    } else {
      this.categoriasPorEmpresa = [];
    }
    this.nuevaCategoria.categoriaPadre = null;
  }
  getCategoriasPadrePorEmpresa(empresaNombre: string): Categoria[] {
    const target = String(empresaNombre || '').trim().toLowerCase();
    return this.todasCategorias.filter(cat => 
      !cat.categoriaPadre && String((cat as any).empresa || '').trim().toLowerCase() === target
    );
  }

  onEmpresaChangeEdit(categoria: Partial<Categoria>): void {
    if (categoria.empresa) {
      const target = String(categoria.empresa || '').trim().toLowerCase();
      this.categoriasPorEmpresa = this.todasCategorias.filter(cat => 
        !cat.categoriaPadre && String((cat as any).empresa || '').trim().toLowerCase() === target
      );
    } else {
      this.categoriasPorEmpresa = [];
    }
    categoria.categoriaPadre = null;
  }

  mostrarSubcategorias(categoria: Categoria): void {
    this.categoriaHover = categoria;
  }

  ocultarSubcategorias(): void {
    this.categoriaHover = null;
  }

  toggleSubcategoriasClick(categoria: Categoria): void {
    if (this.categoriaHover && this.categoriaHover._id === categoria._id) {
      this.categoriaHover = null;
    } else {
      this.categoriaHover = categoria;
    }
  }
 
  onFiltroNombreChange(): void {
    this.cargarTodasCategorias();
  }

  onFiltroEmpresaChange(): void {
    this.cargarTodasCategorias();
  }

  onPickEmpresa(item: CascadingItem | null): void {
    this.filtroEmpresa = (item?.value as string) ?? '';
    this.empresaNodo = item;
    this.onFiltroEmpresaChange();
  }

  limpiarFiltros(): void {
    this.filtroNombre = '';
    this.filtroEmpresa = '';
    this.empresaNodo = { label: 'Todas las empresas', value: '' };
    this.cargarTodasCategorias();
  }

  irAContenido(categoriaId?: string | null): void {
    if (!categoriaId) { return; }
    this.router.navigate(['/usuario/categoria', categoriaId]);
  }
}
