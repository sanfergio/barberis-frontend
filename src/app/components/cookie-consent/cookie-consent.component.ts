import { ChangeDetectionStrategy, Component } from '@angular/core';

const CHAVE = 'barberis.cookies';
type Preferencia = 'aceitar' | 'recusar';

@Component({
  selector: 'app-cookie-consent',
  templateUrl: './cookie-consent.component.html',
  styleUrl: './cookie-consent.component.css',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class CookieConsentComponent {
  aberto = !this.preferenciaSalva();

  abrir(): void {
    this.aberto = true;
  }

  escolher(preferencia: Preferencia): void {
    localStorage.setItem(CHAVE, preferencia);
    this.aberto = false;
  }

  private preferenciaSalva(): boolean {
    const valor = localStorage.getItem(CHAVE);
    return valor === 'aceitar' || valor === 'recusar';
  }
}
