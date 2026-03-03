import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';
import { Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { UserService } from '../../core/services/user.service';
import { User } from '../../core/models/user.model';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  standalone: true,
  imports: [CommonModule, RouterModule]
})
export class NavbarComponent implements OnInit {
  tramitex: boolean = false;
  tramideudas: boolean = false;

  constructor(
    private authService: AuthService, 
    private router: Router, 
    @Inject(PLATFORM_ID) private platformId: Object,
    private userService: UserService
  ) { }

  ngOnInit(): void {
    this.obtenerEmpresaDelUsuario();
  }

  get displayName(): string {
    return this.authService.name || 'usuario';
  }

  obtenerEmpresaDelUsuario(): void {
    const userId = this.authService.id;
    if (!userId) return;

    this.userService.getOne(userId).subscribe({
      next: (user: User) => {
        const empresaNombre = String(user?.empresa || '').trim();

        // Verificar si pertenece a tramitex o tramideudas
        if (empresaNombre && empresaNombre.toLowerCase().includes('tramitex')) {
          this.tramitex = true;
        } else if (empresaNombre && empresaNombre.toLowerCase().includes('tramideudas')) {
          this.tramideudas = true;
        }
      },
      error: (error) => {
        console.error('Error al obtener empresa del usuario:', error);
      }
    });
  }

  logout(): void {
    this.authService.logout();
    if (isPlatformBrowser(this.platformId)) {
      this.router.navigate(['/login']);
    }
  }
}


