import { TestBed } from '@angular/core/testing';
import { CookieConsentComponent } from './cookie-consent.component';

describe('Preferências de cookies', () => {
  beforeEach(() => {
    localStorage.removeItem('barberis.cookies');
    TestBed.configureTestingModule({ imports: [CookieConsentComponent] });
  });

  afterEach(() => localStorage.removeItem('barberis.cookies'));

  it('permite recusar, mantém a escolha e permite alterá-la', () => {
    const fixture = TestBed.createComponent(CookieConsentComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Sua privacidade');
    fixture.componentInstance.escolher('recusar');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).not.toContain('Sua privacidade');
    const outro = TestBed.createComponent(CookieConsentComponent);
    expect(outro.componentInstance.aberto).toBeFalse();
    outro.componentInstance.abrir();
    outro.componentInstance.escolher('aceitar');
    expect(localStorage.getItem('barberis.cookies')).toBe('aceitar');
    fixture.destroy();
    outro.destroy();
  });
});
