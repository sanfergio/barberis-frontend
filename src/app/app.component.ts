import { Component, ChangeDetectionStrategy } from '@angular/core';
import { inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { FooterComponent } from './components/footer/footer.component';

@Component({
    selector: 'app-root',
    imports: [RouterOutlet, FooterComponent],
    changeDetection: ChangeDetectionStrategy.Eager,
    templateUrl: './app.component.html'
})
export class AppComponent {
  private readonly router = inject(Router);

  get landing(): boolean {
    return this.router.url.split(/[?#]/)[0] === '/';
  }

  get mostrarRodape(): boolean {
    const caminho = this.router.url.split(/[?#]/)[0];
    return caminho === '/explorar' || caminho.startsWith('/barbearias/') || caminho.startsWith('/cliente/');
  }
}
