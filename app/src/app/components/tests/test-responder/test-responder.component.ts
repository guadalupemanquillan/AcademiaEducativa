import { Component, ChangeDetectorRef, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { HttpClientModule } from '@angular/common/http';
import { TestService } from '../../../core/services/test.service';
import { AlertService } from '../../../core/services/alert.service';
import { AuthService } from '../../../core/services/auth.service';
import { TestItem } from '../../../core/models/test.model';

@Component({
  selector: 'app-test-responder',
  standalone: true,
  imports: [CommonModule, FormsModule, HttpClientModule, RouterModule],
  templateUrl: './test-responder.component.html'
})
export class TestResponderComponent implements OnInit {
  test: TestItem | null = null;
  respuestasUsuario: string[] = [];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private testService: TestService,
    private alert: AlertService,
    public authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) { this.router.navigate(['/usuario/test']); return; }
    this.testService.getOne(id).subscribe({
      next: t => { this.test = t; this.respuestasUsuario = (t.preguntas || []).map(() => ''); this.cdr.detectChanges(); },
      error: () => { this.alert.error('No se pudo cargar el test.'); this.router.navigate(['/usuario/test']); }
    });
  }

  enviar(): void {
    const userId = this.authService.id;
    const testActual = this.test;
    if (!userId || !testActual?._id) return;
    if (this.respuestasUsuario.some(r => !r?.trim())) { this.alert.warning('Responde todas las preguntas.'); return; }
    const respuestas = (testActual.preguntas || []).map((p, i) => ({ pregunta: p.tituloPregunta, respuesta: this.respuestasUsuario[i] }));
    this.testService.verificarTest(userId, String(testActual._id), respuestas).subscribe({
      next: (res) => {
        const aprobado: boolean = !!res?.resultado?.aprobado;
        const nombresLogros = Array.isArray(res?.resultado?.logrosOtorgados)
          ? res.resultado.logrosOtorgados.map((l: any) => (l && typeof l.nombre === 'string' ? l.nombre : '')).filter((n: string) => n.length > 0).join(', ')
          : '';
        if (aprobado) this.alert.success(nombresLogros ? `Aprobado. Logros: ${nombresLogros}` : 'Aprobado');
        else this.alert.info('No aprobado. Sigue intentando.');
        this.router.navigate(['/usuario/test']);
      },
      error: (err) => this.alert.error(err?.error?.message || 'No se pudo verificar el test.')
    });
  }
}
