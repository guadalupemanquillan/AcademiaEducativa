import { Routes } from '@angular/router';
import { AuthGuard } from './core/guards/auth.guard';
import { RoleGuard } from './core/guards/role.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  {
    path: 'login',
    title:'TramiAcademia - Login',
    loadComponent: () => import('./components/auth/login.component').then(m => m.LoginComponent)

  },
  {
    path: 'dashboard',
    title:'TramiAcademia - Dashboard',
    loadComponent: () => import('./components/dashboard/dashboard.component').then(m => m.DashboardComponent),
    canActivate: [AuthGuard]
  },
  {
    path: 'dashboard/admin',
    title:'TramiAcademia - Dashboard',
    loadComponent: () => import('./components/dashboard/dashboard.component').then(m => m.DashboardComponent),
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['editor'] }
  },
  {
    path: 'dashboard/usuario',
    title:'TramiAcademia - Dashboard',
    loadComponent: () => import('./components/dashboard/dashboard.component').then(m => m.DashboardComponent),
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['usuario', 'editor'] }
  },
  {
    path: 'admin',
    title:'TramiAcademia - Administración',
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['editor'] },
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'categoria' },
      {
        path: 'empresa',
        title:'TramiAcademia - Empresas',
        loadComponent: () => import('./components/empresas/empresas.component').then(m => m.EmpresasComponent)
      },
      {
        path: 'categoria',
        title:'TramiAcademia - Categorías',
        loadComponent: () => import('./components/categorias/categorias.component').then(m => m.CategoriasComponent)
      },
      {
        path: 'tests',
        title:'TramiAcademia - Tests',
        loadComponent: () => import('./components/tests/tests.component').then(m => m.TestsComponent)
      },
      {
        path: 'tareas',
        title:'TramiAcademia - Tareas',
        loadComponent: () => import('./components/tareas/tareas.component').then(m => m.TareasComponent)
      },
      {
        path: 'todo',
        title:'TramiAcademia - Todos',
        loadComponent: () => import('./components/todo/todo.component').then(m => m.TodoComponent)
      },
      {
        path: 'video',
        title:'TramiAcademia - Videos',
        loadComponent: () => import('./components/video/video.component').then(m => m.VideoComponent)
      },
      {
        path: 'logro',
        title:'TramiAcademia - Logros',
        loadComponent: () => import('./components/logros/logros.component').then(m => m.LogrosComponent)
      },
      {
        path: 'articulos',
        title:'TramiAcademia - Artículos',
        loadComponent: () => import('./components/articulo/articulo.component').then(m => m.ArticuloComponent)
      },
      {
        path: 'articulos/:id',
        title:'TramiAcademia - Detalle de Artículo',
        loadComponent: () => import('./components/articulo/articulo-detalle/articulo-detalle.component').then(m => m.ArticuloDetalleComponent)
      }
    ]
  },
  {
    path: 'articulos/nuevo',
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['editor'] },
    title:'TramiAcademia - Nuevo Artículo',
    loadComponent: () => import('./components/articulo/articulo-detalle/articulo-detalle.component').then(m => m.ArticuloDetalleComponent)
  },
  {
    path: 'articulos/:id',
    canActivate: [AuthGuard],
    title:'TramiAcademia - Detalle de Artículo',
    loadComponent: () => import('./components/articulo/articulo-detalle/articulo-detalle.component').then(m => m.ArticuloDetalleComponent)
  },
  {
    path: 'admin/users',
    title:'Tramicademia - Usuarios',
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['editor'] },
    loadComponent: () => import('./components/user/user.component').then(m => m.UserComponent)
  },
  {
    path: 'usuario',
    title:'TramiAcademia - Usuario',
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['usuario', 'editor'] },
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'test' },
      {
        path: 'test',
        title:'TramiAcademia - Tests',
        loadComponent: () => import('./components/tests/tests.component').then(m => m.TestsComponent)
      },
      {
        path: 'test/:id',
        title:'TramiAcademia - Responder Test',
        loadComponent: () => import('./components/tests/test-responder/test-responder.component').then(m => m.TestResponderComponent)
      },
      {
        path: 'tareas',
        title:'TramiAcademia - Tareas',
        loadComponent: () => import('./components/tareas/tareas.component').then(m => m.TareasComponent)
      },
      {
        path: 'todo',
        title:'TramiAcademia - Todos',
        loadComponent: () => import('./components/todo/todo.component').then(m => m.TodoComponent)
      },
      {
        path: 'video',
        title:'TramiAcademia - Videos',
        loadComponent: () => import('./components/video/video.component').then(m => m.VideoComponent)
      },
      {
        path: 'logro',
        title:'TramiAcademia - Logros',
        loadComponent: () => import('./components/logros/logros.component').then(m => m.LogrosComponent)
      },
      {
        path: 'articulos',
        title:'TramiAcademia - Artículos',
        loadComponent: () => import('./components/articulo/articulo.component').then(m => m.ArticuloComponent)
      },
      {
        path: 'articulos/:id',
        title:'TramiAcademia - Detalle de Artículo',
        loadComponent: () => import('./components/articulo/articulo-detalle/articulo-detalle.component').then(m => m.ArticuloDetalleComponent)
      },
      {
        path: 'categoria',
        title:'TramiAcademia - Categorías',
        loadComponent: () => import('./components/categorias/categorias.component').then(m => m.CategoriasComponent)
      },
      {
        path: 'categoria/:categoriaId',
        title:'TramiAcademia - Contenido de Categoría',
        loadComponent: () => import('./components/categoria-contenido/categoria-contenido.component').then(m => m.CategoriaContenidoComponent)
      },
      {
        path: 'categoria/:categoriaId/tests',
        title:'TramiAcademia - Tests de Categoría',
        loadComponent: () => import('./components/tests/tests.component').then(m => m.TestsComponent)
      },
      {
        path: 'categoria/:categoriaId/videos',
        title:'TramiAcademia - Videos de Categoría',
        loadComponent: () => import('./components/video/video.component').then(m => m.VideoComponent)
      },
      {
        path: 'video/:id',
        title:'TramiAcademia - Detalle de Video',
        loadComponent: () => import('./components/video/video-detalle/video-detalle.component').then(m => m.VideoDetalleComponent)
      },
      {
        path: 'categoria/:categoriaId/articulos',
        title:'TramiAcademia - Artículos de Categoría',
        loadComponent: () => import('./components/articulo/articulo.component').then(m => m.ArticuloComponent)
      },
      {
        path: 'categoria/:categoriaId/todos',
        title:'TramiAcademia - Todos de Categoría',
        loadComponent: () => import('./components/todo/todo.component').then(m => m.TodoComponent)
      }
    ]
  },
  { path: '**', redirectTo: 'login' }
];

