import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
// import removed: CascadingSelectComponent
import { PaginatorComponent } from '../../shared/paginator/paginator.component';
import { HttpClientModule } from '@angular/common/http';
import { LogrosService } from '../../core/services/logros.service';
import { Logros } from '../../core/models/logros.model';
import { AuthService } from '../../core/services/auth.service';
import { AlertService } from '../../core/services/alert.service';

@Component({
  selector: 'app-logros',
  standalone: true,
  imports: [CommonModule, FormsModule, HttpClientModule, PaginatorComponent],
  templateUrl: './logros.component.html'
})
export class LogrosComponent implements OnInit {
  logros: Logros[] = [];
  logroEditar: Partial<Logros> | null = null;
  loading: boolean = true;
  usuariosLogros: any[] = [];
  page = 1;
  limit = 12;
  total = 0;
  q = '';
  usuarioIdFiltro = '';
  celebratingLogros: Set<string> = new Set();

  constructor(
    private logrosService: LogrosService,
    public authService: AuthService,
    private cdr: ChangeDetectorRef,
    private alert: AlertService
  ) { }

  ngOnInit(): void {
    this.cargarLogros();
  }
  static getUserLogrosCount(user: any | null | undefined, allLogros: any[] | null | undefined): number {
    if (user && Array.isArray(user.logros)) return user.logros.length;
    if (!user || !Array.isArray(allLogros)) return 0;
    return allLogros.filter((l: any) => String(l?.usuarioId) === String(user._id)).length;
  }

  static getMostRecentLogroDisplay(logros: any[] | null | undefined, users: any[] | null | undefined): string {
    if (!Array.isArray(logros) || logros.length === 0) return '';
    let latest = logros[0] as any;
    let latestTime = new Date(latest?.createdAt || latest?.updatedAt || 0).getTime();
    for (let i = 1; i < logros.length; i++) {
      const t = new Date((logros[i] as any)?.createdAt || (logros[i] as any)?.updatedAt || 0).getTime();
      if (t > latestTime) { latest = logros[i]; latestTime = t; }
    }
    const logroName = latest?.nombre || latest?.titulo || '';
    if (!Array.isArray(users) || users.length === 0) return logroName;
    const latestId = String(latest?._id || '');
    const targetUser = users.find(u => (u?.logros || []).some((id: any) => String(id) === latestId) || String(u?._id) === String((latest as any)?.usuarioId));
    const userName = targetUser?.nombreCompleto || targetUser?.nombre || '';
    return userName ? `${logroName} — ${userName}` : logroName;
  }

  static getTopUserByLogros(users: any[] | null | undefined): { name: string; count: number } | null {
    if (!Array.isArray(users) || users.length === 0) return null;
    let best: { name: string; count: number } | null = null;
    for (const u of users) {
      const count = (u?.logros || []).length;
      const name = u?.nombreCompleto || u?.nombre || 'Usuario';
      if (!best || count > best!.count) best = { name, count };
    }
    return best;
  }

  cargarLogros(): void {
    this.loading = true;
    const role = this.authService.role;
    if (role === 'usuario' && this.authService.id) {
      const uid = String(this.authService.id);
      this.logrosService.getAllWithMeta({ page: this.page, limit: this.limit, usuarioId: uid, q: this.q }).subscribe(resp => {
        this.logros = resp?.data || [];
        this.total = resp?.meta?.total || 0;
        this.loading = false;
        this.cdr.detectChanges();
      });
    } else {
      this.logrosService.getAllWithMeta({ page: this.page, limit: this.limit, q: this.q, usuarioId: (this.usuarioIdFiltro || undefined) as any, groupBy: 'usuario' } as any).subscribe(resp => {
        this.usuariosLogros = resp?.data || [];
        this.total = resp?.meta?.total || 0;
        this.loading = false;
        this.cdr.detectChanges();
      });
    }
  }

  nextPage(): void {
    if (this.page * this.limit < this.total) {
      this.page++;
      this.cargarLogros();
    }
  }

  prevPage(): void {
    if (this.page > 1) {
      this.page--;
      this.cargarLogros();
    }
  }

  toggleExpansion(usuario: any): void {
    usuario.expanded = !usuario.expanded;
  }

  abrirEditarLogro(lg: Logros): void {
    this.logrosService.getOne(lg._id as string).subscribe(x => {
      this.logroEditar = { ...x };
    });
  }

  guardarEdicionLogro(): void {
    if (!this.logroEditar || !this.logroEditar._id) return;
    const { _id, ...rest } = this.logroEditar as Logros;
    this.logrosService.update(_id!, rest).subscribe({
      next: () => {
        (document.getElementById('editarLogroCerrarBtn') as HTMLButtonElement)?.click();
        this.cargarLogros();
        this.alert.successWithAutoClose('El logro se actualizó correctamente.');
      },
      error: () => {
        this.alert.error('No se pudo actualizar el logro.');
      }
    });
  }
  confirmarEliminarLogro(lg: Logros): void {
    this.alert.confirm(
      `¿Confirmas eliminar el logro "${lg.nombre}"?`,
      'Esta acción no se puede deshacer.',
      'Sí, eliminar',
      'Cancelar',
      'warning'
    ).then(confirmed => {
      if (!confirmed || !lg._id) return;
      this.logrosService.delete(lg._id).subscribe({
        next: () => {
          this.cargarLogros();
          this.alert.successWithAutoClose('El logro se eliminó correctamente.');
        },
        error: () => {
          this.alert.error('No se pudo eliminar el logro.');
        }
      });
    });
  }

  trackLogro(index: number, l: Logros): string | number { return l?._id || index; }

  getUsuarioNombre(logro: Logros): string {
    if (!logro.usuarioId || typeof logro.usuarioId === 'string') {
      return '—';
    }
    return logro.usuarioId.nombreCompleto || logro.usuarioId.nombre || logro.usuarioId.email || 'Usuario';
  }

  celebrateAchievement(logro: Logros): void {
    const logroId = logro._id || '';
    if (this.celebratingLogros.has(logroId)) return;
    this.celebratingLogros.add(logroId);
    setTimeout(() => {
      this.celebratingLogros.delete(logroId);
      this.cdr.detectChanges();
    }, 2000);
  }

  isLogroCelebrating(logro: Logros): boolean {
    return this.celebratingLogros.has(logro._id || '');
  }

}
