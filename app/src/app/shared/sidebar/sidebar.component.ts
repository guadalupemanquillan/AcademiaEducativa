import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, NavigationEnd } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { UserService } from '../../core/services/user.service';
import { CategoriaService } from '../../core/services/categoria.service';
// import { TodoService } from '../../core/services/todo.service';
// import { TareasService } from '../../core/services/tareas.service';
import { User } from '../../core/models/user.model';
import { Categoria } from '../../core/models/categoria.model';
import { filter } from 'rxjs';

interface MenuItem {
  label: string;
  icon: string;
  route: string;
}

interface CategoriaMenuItem {
  id: string;
  nombre: string;
  expanded: boolean;
  subcategoriasExpanded: boolean;
  subcategorias: SubcategoriaMenuItem[];
  items: {
    label: string;
    icon: string;
    route: string;
    count?: number;
  }[];
}

interface SubcategoriaMenuItem {
  id: string;
  nombre: string;
  expanded: boolean;
  items: {
    label: string;
    icon: string;
    route: string;
    count?: number;
  }[];
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  templateUrl: './sidebar.component.html',
  imports: [CommonModule, RouterModule]
})
export class SidebarComponent implements OnInit {
  tramitex: boolean = false;
  tramideudas: boolean = false;
  categorias: CategoriaMenuItem[] = [];
  categoriasExpanded: boolean = false;
  // private updateSubscription?: Subscription;

  constructor(
    public authService: AuthService,
    private userService: UserService,
    private categoriaService: CategoriaService,
    // private todoService: TodoService,
    // private tareasService: TareasService,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.obtenerEmpresaDelUsuario();
    this.suscribirseACambiosDeRuta();
  }

  suscribirseACambiosDeRuta(): void {
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event: NavigationEnd) => {
        this.expandirCategoriaSiEsNecesario(event.url);
      });
  }

  expandirCategoriaSiEsNecesario(url: string): void {
    // Verificar si la URL contiene una ruta de categoría específica
    const categoriaMatch = url.match(/\/usuario\/categoria\/([^\/]+)/);
    if (categoriaMatch && this.categorias.length > 0) {
      const categoriaId = categoriaMatch[1];
      
      // Expandir el menú principal de categorías
      this.categoriasExpanded = true;
      
      // Buscar en categorías principales
      const categoria = this.categorias.find(cat => cat.id === categoriaId);
      if (categoria) {
        categoria.expanded = true;
        return;
      }
      
      // Buscar en subcategorías
      for (const categoriaPrincipal of this.categorias) {
        const subcategoria = categoriaPrincipal.subcategorias.find(sub => sub.id === categoriaId);
        if (subcategoria) {
          categoriaPrincipal.expanded = true;
          categoriaPrincipal.subcategoriasExpanded = true;
          subcategoria.expanded = true;
          return;
        }
      }
    }
  }

  adminMenu: MenuItem[] = [
    { label: 'Dashboard', icon: 'bi-house-fill', route: '/dashboard/admin' },
    { label: 'Empresas', icon: 'bi-building-fill', route: '/admin/empresa' },
    { label: 'Categorías', icon: 'bi-tags-fill', route: '/admin/categoria' },
    { label: 'Tests', icon: 'bi-clipboard2-check-fill', route: '/admin/tests' },
    { label: 'Tareas', icon: 'bi-clipboard2-data-fill', route: '/admin/tareas' },
    { label: 'Checklist', icon: 'bi-list-task', route: '/admin/todo' },
    { label: 'Video', icon: 'bi-camera-video-fill', route: '/admin/video' },
    { label: 'Logros', icon: 'bi-trophy-fill', route: '/admin/logro' },
    { label: 'Artículos', icon: 'bi-journal-text', route: '/admin/articulos' },
    { label: 'Usuarios', icon: 'bi-people-fill', route: '/admin/users' },
  ];

  userMenu: MenuItem[] = [
    { label: 'Inicio', icon: 'bi-house-fill', route: '/dashboard/usuario' },
    { label: 'Logros', icon: 'bi-trophy-fill', route: '/usuario/logro' },
  ];

  obtenerEmpresaDelUsuario(): void {
    const userId = this.authService.id;
    if (!userId) return;

    this.userService.getOne(userId).subscribe({
      next: (user: User) => {
        const empresaNombre = String(user?.empresa || '').trim();

        if (empresaNombre && empresaNombre.toLowerCase().includes('tramitex')) {
          this.tramitex = true;
        } else if (empresaNombre && empresaNombre.toLowerCase().includes('tramideudas')) {
          this.tramideudas = true;
        }
        // Cargar categorías para cualquier empresa del usuario
        if (empresaNombre) {
          // CategoriaService acepta ahora empresa (string) para filtrar por nombre.
          this.cargarCategorias(empresaNombre);
        }
      },
      error: (error) => {
        console.error('Error al obtener empresa del usuario:', error);
      }
    });
  }

  cargarCategorias(userEmpresa?: string): void {
    this.categoriaService.getAll(1, 100, '', userEmpresa).subscribe({
      next: (response) => {
        const categoriasData = response.items || [];
        
        const categoriasFiltradas = categoriasData.filter((categoria: Categoria) => {
          const categoriaEmpresa = typeof (categoria as any).empresa === 'string'
            ? ((categoria as any).empresa as string)
            : '';

          // Incluir categorías que pertenecen a la empresa del usuario o categorías sin empresa asignada
          if (!categoriaEmpresa) return true;

          const categoriaEmpresaNormalized = categoriaEmpresa.trim().toLowerCase();
          const userEmpresaNormalized = String(userEmpresa || '').trim().toLowerCase();
          return categoriaEmpresaNormalized === userEmpresaNormalized;
        });
        
        // Separar categorías principales (sin padre) y subcategorías
        const categoriasPrincipales = categoriasFiltradas.filter((cat: Categoria) => !cat.categoriaPadre);
        const subcategorias = categoriasFiltradas.filter((cat: Categoria) => cat.categoriaPadre);

        // Crear las categorías del menú basadas en las categorías principales
        this.categorias = categoriasPrincipales.map((categoria: Categoria) => {
          // Buscar subcategorías de esta categoría
          const subcategoriasDeEstaCategoria = subcategorias.filter(
            (sub: Categoria) => sub.categoriaPadre === categoria._id
          );

          return {
            id: categoria._id!,
            nombre: categoria.nombre,
            expanded: false,
            subcategoriasExpanded: false,
            subcategorias: subcategoriasDeEstaCategoria.map((subcategoria: Categoria) => ({
              id: subcategoria._id!,
              nombre: subcategoria.nombre,
              expanded: false,
              items: [
                { label: 'Avance de tareas', icon: 'bi-list-check', route: `/usuario/categoria/${subcategoria._id}/todos` },
                { label: 'Artículos', icon: 'bi-journal-text', route: `/usuario/categoria/${subcategoria._id}/articulos` },
                { label: 'Videos', icon: 'bi-camera-video', route: `/usuario/categoria/${subcategoria._id}/videos` },
                { label: 'Tests', icon: 'bi-clipboard-check', route: `/usuario/categoria/${subcategoria._id}/tests` }
              ]
            })),
            items: [
              { label: 'Avance de tareas', icon: 'bi-list-check', route: `/usuario/categoria/${categoria._id}/todos` },
              { label: 'Artículos', icon: 'bi-journal-text', route: `/usuario/categoria/${categoria._id}/articulos` },
              { label: 'Videos', icon: 'bi-camera-video', route: `/usuario/categoria/${categoria._id}/videos` },
              { label: 'Tests', icon: 'bi-clipboard-check', route: `/usuario/categoria/${categoria._id}/tests` }
            ]
          };
        });
        
        if (this.categorias.length === 0) {
          console.log('No se encontraron categorías para la empresa del usuario');
        } else {

          this.expandirCategoriaSiEsNecesario(this.router.url);
        }
      },
      error: (error) => {
        console.error('Error al cargar categorías:', error);
        this.categorias = [];
      }
    });
  }

  toggleCategorias(): void {
    this.categoriasExpanded = !this.categoriasExpanded;
  }

  toggleCategoria(categoria: CategoriaMenuItem): void {
    categoria.expanded = !categoria.expanded;
  }

  toggleSubcategoriasSeccion(categoria: CategoriaMenuItem): void {
    categoria.subcategoriasExpanded = !categoria.subcategoriasExpanded;
  }

  toggleSubcategoria(subcategoria: SubcategoriaMenuItem): void {
    subcategoria.expanded = !subcategoria.expanded;
  }

  get filteredMenu(): MenuItem[] {
    return this.authService.role === 'editor' ? this.adminMenu : this.userMenu;
  }
  
  get role(): string | null { return this.authService.role; }
}
