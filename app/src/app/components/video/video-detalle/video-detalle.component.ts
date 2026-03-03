import { Component, ChangeDetectorRef, OnDestroy, OnInit } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { HttpClientModule } from '@angular/common/http';
import { VideoService } from '../../../core/services/video.service';
import { VideoItem } from '../../../core/models/video.model';
import { AlertService } from '../../../core/services/alert.service';
import { AuthService } from '../../../core/services/auth.service';
import { TareasService } from '../../../core/services/tareas.service';

@Component({
  selector: 'app-video-detalle',
  standalone: true,
  imports: [CommonModule, HttpClientModule, RouterModule],
  templateUrl: './video-detalle.component.html'
})
export class VideoDetalleComponent implements OnInit, OnDestroy {
  video: VideoItem | null = null;
  private ytPlayer: any = null;
  private lastAllowedTime = 0;
  ended = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private videoService: VideoService,
    private tareas: TareasService,
    private alert: AlertService,
    public authService: AuthService,
    private cdr: ChangeDetectorRef,
    private location: Location
  ) {}

  volver(): void { this.location.back(); }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) { this.router.navigate(['/usuario/video']); return; }
    this.videoService.getOne(id).subscribe({
      next: v => { this.video = v; this.cdr.detectChanges(); setTimeout(() => this.initPlayer(), 0); },
      error: () => { this.alert.error('No se pudo cargar el video.'); this.router.navigate(['/usuario/video']); }
    });
  }

  ngOnDestroy(): void { this.destroyPlayer(); }

  private initPlayer(): void {
    const url = this.video?.urlYouTube || '';
    const videoId = this.extractYouTubeId(url);
    if (!videoId) { this.alert.warning('URL de YouTube inválida.'); return; }
    this.destroyPlayer();
    const YT: any = (window as any).YT;
    const onReady = () => {
      this.ytPlayer = new YT.Player('yt-player-detail', {
        videoId,
        playerVars: { controls: 1, disablekb: 1, modestbranding: 1 },
        events: {
          onReady: (e: any) => { e.target.playVideo(); this.lastAllowedTime = 0; this.guardSeek(e.target); },
          onStateChange: (e: any) => { if (e.data === 0) { this.ended = true; this.cdr.detectChanges(); } }
        }
      });
    };
    if (YT?.Player) { onReady(); }
    else { (window as any).onYouTubeIframeAPIReady = onReady; }
  }

  private guardSeek(player: any): void {
    const tick = () => {
      if (!player || typeof player.getCurrentTime !== 'function') return;
      const current = player.getCurrentTime();
      if (current > this.lastAllowedTime + 1.5) player.seekTo(this.lastAllowedTime, true);
      else this.lastAllowedTime = Math.max(this.lastAllowedTime, current);
      if (player.getPlayerState?.() === 0) return;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  private destroyPlayer(): void {
    try { this.ytPlayer?.destroy?.(); } catch {}
    this.ytPlayer = null;
    const el = document.getElementById('yt-player-detail');
    if (el) el.innerHTML = '';
  }

  marcarVisto(): void {
    if (!this.video) return;
    const userId = this.authService.id;
    if (!userId) { this.alert.warning('Debes iniciar sesión.'); return; }
    const nombre = `Video visualizado: ${this.video.titulo}`;
    this.tareas.create({ usuarioId: userId, tareaCompletada: nombre } as any).subscribe({
      next: () => this.alert.success('Marcado como visto.'),
      error: () => this.alert.error('No se pudo registrar la visualización.')
    });
  }

  private extractYouTubeId(url: string): string | null {
    const m = (url || '').match(/(?:v=|\.be\/|embed\/)([A-Za-z0-9_-]{11})/);
    return m && m[1] ? m[1] : null;
  }
}
