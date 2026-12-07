import { Component, ChangeDetectionStrategy } from '@angular/core';
import { inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { CookieConsentComponent } from './components/cookie-consent/cookie-consent.component';
import { FooterComponent } from './components/footer/footer.component';

@Component({
    selector: 'app-root',
    imports: [RouterOutlet, FooterComponent, CookieConsentComponent],
    changeDetection: ChangeDetectionStrategy.Eager,
    templateUrl: './app.component.html'
})
export class AppComponent {
  private readonly router = inject(Router);

  get mostrarRodape(): boolean {
    const caminho = this.router.url.split(/[?#]/)[0];
    return caminho === '/explorar' || caminho.startsWith('/barbearias/') || caminho.startsWith('/cliente/');
  }
}
