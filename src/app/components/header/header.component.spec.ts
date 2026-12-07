import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HeaderComponent } from './header.component';

describe('Notificações no cabeçalho', () => {
  afterEach(() => localStorage.clear());

  it('mostra o link para lembretes somente ao parceiro autenticado', () => {
    localStorage.setItem('barberis.sessao', JSON.stringify({ token: 'teste', papel: 'Barbeiro', nome: 'Parceiro' }));
    TestBed.configureTestingModule({ imports: [HeaderComponent], providers: [provideRouter([]), provideHttpClient()] });
    const fixture = TestBed.createComponent(HeaderComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('a[aria-label="Ver lembretes"]').getAttribute('href')).toBe('/partner/painel/lembretes');
  });

  it('não mostra o link para um cliente', () => {
    localStorage.setItem('barberis.sessao', JSON.stringify({ token: 'teste', papel: 'Cliente', nome: 'Cliente' }));
    TestBed.configureTestingModule({ imports: [HeaderComponent], providers: [provideRouter([]), provideHttpClient()] });
    const fixture = TestBed.createComponent(HeaderComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('a[aria-label="Ver lembretes"]')).toBeNull();
  });
});
