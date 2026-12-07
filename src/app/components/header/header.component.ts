import { Component, inject, signal, ChangeDetectionStrategy, HostListener } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { NotificationsService } from '../../core/notifications/notifications.service';

const LIMITE_MOBILE_PX = 768;
const LIMITE_ROLAGEM_PX = 20;

@Component({
    selector: 'app-header',
    imports: [RouterLink, RouterLinkActive],
    templateUrl: './header.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './header.component.css'
})
export class HeaderComponent {
  readonly auth = inject(AuthService);
  readonly notificacoes = inject(NotificationsService);
  private readonly router = inject(Router);

  readonly menuAberto = signal(false);
  readonly rolado = signal(false);

  get areaParceiro(): boolean {
    return this.auth.sessao()?.papel === 'Barbeiro' || this.router.url.startsWith('/partner');
  }

  @HostListener('window:scroll')
  aoRolar(): void {
    this.rolado.set(window.scrollY > LIMITE_ROLAGEM_PX);
  }

  @HostListener('window:resize')
  aoRedimensionar(): void {
    if (window.innerWidth >= LIMITE_MOBILE_PX) {
      this.fecharMenu();
    }
  }

  @HostListener('document:keydown.escape')
  aoPressionarEsc(): void {
    this.fecharMenu();
  }

  alternarMenu(): void {
    this.menuAberto.update((aberto) => !aberto);
  }

  fecharMenu(): void {
    this.menuAberto.set(false);
  }

  sair(): void {
    const destino = this.areaParceiro ? '/partner/entrar' : '/';
    this.auth.sair();
    this.router.navigateByUrl(destino);
  }
}
