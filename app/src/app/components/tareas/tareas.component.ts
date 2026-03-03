import { Component, ChangeDetectorRef, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';
import { PaginatorComponent } from '../../shared/paginator/paginator.component';
import { TareasService } from '../../core/services/tareas.service';
import { UsuarioTareas } from '../../core/models/tareas.model';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-tareas',
  templateUrl: './tareas.component.html',
  standalone: true,
  imports: [CommonModule, FormsModule, HttpClientModule, PaginatorComponent]
})
export class TareasComponent implements OnInit {
  usuariosTareas: UsuarioTareas[] = [];
  loading = true;
  page = 1;
  limit = 12;
  total = 0;
  usuarioId = '';

  constructor(
    private tareasService: TareasService,
    private cdr: ChangeDetectorRef,
    public auth: AuthService
  ) { }

  ngOnInit(): void {
    this.cargarTareas();
  }

  cargarTareas(): void {
    this.loading = true;
    this.tareasService.getAllWithMeta({ usuarioId: this.usuarioId || undefined as any, page: this.page, limit: this.limit, groupBy: 'usuario' } as any).subscribe({
      next: resp => {
        const grupos = (resp?.data || []).map((g: any) => ({
          usuarioId: String(g?.usuarioId || ''),
          nombreUsuario: String(g?.nombreUsuario || 'Usuario'),
          totalTareas: Number(g?.totalTareas || (g?.tareas?.length || 0)),
          tareas: Array.isArray(g?.tareas) ? g.tareas : [],
          expanded: false
        })) as UsuarioTareas[];
        this.total = resp?.meta?.total || 0;
        this.usuariosTareas = grupos;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  filtroNombre: string = '';

  get usuariosTareasFiltrados(): any[] {
    return this.usuariosTareas;
  }

  toggleExpansion(usuario: UsuarioTareas): void {
    usuario.expanded = !usuario.expanded;
  }
}
