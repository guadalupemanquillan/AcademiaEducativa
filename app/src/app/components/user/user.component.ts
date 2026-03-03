import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { CascadingSelectComponent, CascadingItem } from '../cascading-select/cascading-select.component';
import { PaginatorComponent } from '../../shared/paginator/paginator.component';
import { UserService } from '../../core/services/user.service';
import { EmpresaService } from '../../core/services/empresa.service';
import { AlertService } from '../../core/services/alert.service';
import { User } from '../../core/models/user.model';
import { Observable, of } from 'rxjs';
 

@Component({
  selector: 'app-user',
  standalone: true,
  imports: [CommonModule, HttpClientModule, FormsModule, CascadingSelectComponent, PaginatorComponent],
  templateUrl: './user.component.html'
})
export class UserComponent implements OnInit {
  users$: Observable<User[]> = of([]);
  totalUsuarios = 0;
  page = 1;
  limit = 10;
  empresas: { _id?: string; nombre: string }[] = [];
  users: User[] = [];
  usuariosFiltro = '';
  empresaFiltro = '';
  rolFiltro = '';
  rolItems: CascadingItem[] = [
    { label: 'Todos los roles', value: '' },
    { label: 'Editores', value: 'editor' },
    { label: 'Usuarios', value: 'usuario' },
  ];
  rolNodo: CascadingItem | null = { label: 'Todos los roles', value: '' };
  empresaItems: CascadingItem[] = [ { label: 'Todas las empresas', value: '' } ];
  empresaNodo: CascadingItem | null = { label: 'Todas las empresas', value: '' };
  newUser: Partial<User> = {
    nombre: '',
    nombreCompleto: '',
    roles: 'usuario',
    password: '',
    empresa: ''
  };

  isSubmitting = false;
  errorMsg = '';
  editandoUsuario: Partial<User> = {};
  editErrorMsg = '';

  constructor(
    private userService: UserService,
    private empresaService: EmpresaService,
    private alert: AlertService,
    
  ) { }
  ngOnInit(): void {
    this.cargarUsuarios();
    this.empresaService.getAll().subscribe((list: any[]) => {
      this.empresas = list;
      this.empresaItems = [ { label: 'Todas las empresas', value: '' },
        ...((list || []).map(e => ({ label: e.nombre, value: e.nombre } as CascadingItem)))
      ];
    });
  }
 
  cargarUsuarios(): void {
    const q = this.usuariosFiltro.trim();
    const role = this.rolFiltro;
    const empresa = this.empresaFiltro;
    this.userService.getAllWithMeta({ page: this.page, limit: this.limit, q, role, empresa }).subscribe({
      next: (resp) => {
        this.users = resp?.data || [];
        this.users$ = of(this.users);
        this.totalUsuarios = resp?.meta?.total || 0;
      },
      error: (error) => { }
    });
  }

  onPageChange(newPage: number): void {
    this.page = newPage;
    this.cargarUsuarios();
  }

  onLimitChange(newLimit: number): void {
    this.limit = newLimit;
    this.page = 1;
    this.cargarUsuarios();
  }

  onModalShow(): void {
    this.errorMsg = '';
    this.newUser = { nombre: '', nombreCompleto: '', roles: 'usuario', password: '', empresa: '' };
  }

  onModalHidden(): void {
    this.newUser = { nombre: '', nombreCompleto: '', roles: 'usuario', password: '', empresa: '' };
    this.errorMsg = '';
  }

  closeModal(): void {
    if (this.isSubmitting) return;

    const modalEl = document.getElementById('modalCrearUsuario');
    if (modalEl) {
      const modal = (window as any).bootstrap.Modal.getInstance(modalEl);
      if (modal) {
        modal.hide();
      }
    }
  }

  private getModalInstance(modalId: string): any {
    const modalEl = document.getElementById(modalId);
    if (modalEl && typeof window !== 'undefined') {
      const anyWin = window as any;
      return anyWin.bootstrap?.Modal?.getOrCreateInstance
        ? anyWin.bootstrap.Modal.getOrCreateInstance(modalEl)
        : new anyWin.bootstrap.Modal(modalEl);
    }
    return null;
  }

  createUser(): void {
    if (this.isSubmitting) return;
    this.errorMsg = '';
    const { nombre, nombreCompleto, password, empresa } = this.newUser;
    if (!nombre && !nombreCompleto) {
      this.errorMsg = 'Nombre o nombre completo requerido';
      return;
    }
    if (nombre && nombre.trim().length < 3) {
      this.errorMsg = 'El nombre de usuario debe tener al menos 3 caracteres';
      return;
    }
    if (nombreCompleto && nombreCompleto.trim().length < 3) {
      this.errorMsg = 'El nombre completo debe tener al menos 3 caracteres';
      return;
    }
    if (!password) {
      this.errorMsg = 'La contraseña es requerida';
      return;
    }
    if (!empresa) {
      this.errorMsg = 'La empresa es requerida';
      return;
    }
    
    this.isSubmitting = true;
    this.userService.create(this.newUser).subscribe({
      next: (response) => {
        this.newUser = { nombre: '', nombreCompleto: '', roles: 'usuario', password: '', empresa: '' };
        this.cargarUsuarios();
        this.isSubmitting = false;
        (document.getElementById('crearUsuarioCerrarBtn') as HTMLButtonElement)?.click();
        this.alert.successWithAutoClose('Usuario creado correctamente.');
      },
      error: (err) => {
        this.errorMsg = err?.error?.message || 'Error al crear el usuario';
        this.isSubmitting = false;
      }
    });
  }

  usuarioVer: User | null = null;

  async verUsuario(user: User): Promise<void> {
    if (user._id) {
      this.userService.getOne(user._id).subscribe({
        next: (userCompleto: User) => {
          this.usuarioVer = userCompleto;
          
          this.mostrarModalUsuario();
        },
        error: () => {
          this.usuarioVer = user;
          this.mostrarModalUsuario();
        }
      });
    } else {
      this.usuarioVer = user;
      this.mostrarModalUsuario();
    }
  }

  private async mostrarModalUsuario(): Promise<void> {
    const modal = this.getModalInstance('modalVerUsuario');
    if (modal) {
      modal.show();
    }
  }

  editarUsuario(user: User): void {
    this.editandoUsuario = { ...user, password: '' };
    this.editErrorMsg = '';

    const modal = this.getModalInstance('modalEditarUsuario');
    if (modal) {
      const modalEl = document.getElementById('modalEditarUsuario');
      if (modalEl) {
        modalEl.addEventListener('hidden.bs.modal', () => {
          this.editandoUsuario = {};
          this.editErrorMsg = '';
        }, { once: true });
      }
      modal.show();
    }
  }

  guardarEdicionUsuario(): void {
    if (this.isSubmitting) return;
    this.editErrorMsg = '';

    const { nombre, nombreCompleto, password } = this.editandoUsuario;
    if (!nombre && !nombreCompleto) {
      this.editErrorMsg = 'Nombre o nombre completo requerido';
      return;
    }
    // Como editor, no requerimos contraseña para editar datos generales.

    this.isSubmitting = true;
    const { _id, password: pwd, ...rest } = this.editandoUsuario as any;
    // Si se proporcionó una nueva contraseña no vacía, incluirla; si no, omitirla del payload
    const userData: any = (pwd && String(pwd).trim() !== '') ? { ...rest, password: pwd } : { ...rest };

    this.userService.update(_id!, userData).subscribe({
      next: () => {
        this.cargarUsuarios();
        this.isSubmitting = false;
        this.editandoUsuario = {};
        (document.getElementById('editarUsuarioCerrarBtn') as HTMLButtonElement)?.click();
        this.alert.successWithAutoClose('Usuario actualizado correctamente.');
      },
      error: (err) => {
        this.editErrorMsg = err?.error?.message || 'Error al actualizar el usuario';
        this.isSubmitting = false;
      }
    });
  }

  cancelarEdicion(): void {
    if (this.isSubmitting) return;
    this.editandoUsuario = {};
    this.editErrorMsg = '';
  }

  eliminarUsuario(user: User): void {
    if (!user._id) {
      this.alert.error('No se puede eliminar un usuario sin ID válido.');
      return;
    }

    this.alert.confirm(
      `¿Estás seguro de que quieres eliminar al usuario "${user.nombreCompleto || user.nombre}"?`,
      'Esta acción no se puede deshacer.',
      'Sí, eliminar',
      'Cancelar',
      'warning'
    ).then(confirmed => {
      if (confirmed) {
        this.userService.delete(user._id!).subscribe({
          next: () => {
            this.alert.successWithAutoClose('Usuario eliminado correctamente.');
            this.cargarUsuarios();
          },
          error: (err) => {
            this.alert.error(err?.error?.message || 'Error al eliminar el usuario.');
          }
        });
      }
    });
  }

  getEmpresaNombre(empresa: string | undefined): string { return empresa || '—'; }

  get usuariosFiltrados(): User[] { return this.users; }

  onBuscarInput(): void {
    this.page = 1;
    this.cargarUsuarios();
  }

  limpiarFiltros(): void {
    this.empresaFiltro = '';
    this.rolFiltro = '';
    this.rolNodo = { label: 'Todos los roles', value: '' };
    this.empresaNodo = { label: 'Todas las empresas', value: '' };
    this.usuariosFiltro = '';
    this.page = 1;
    this.cargarUsuarios();
  }

  onPickRol(item: CascadingItem | null): void {
    this.rolFiltro = (item?.value as string) ?? '';
    this.rolNodo = item;
    this.page = 1;
    this.cargarUsuarios();
  }

  onPickEmpresa(item: CascadingItem | null): void {
    this.empresaFiltro = (item?.value as string) ?? '';
    this.empresaNodo = item;
    this.page = 1;
    this.cargarUsuarios();
  }
}


