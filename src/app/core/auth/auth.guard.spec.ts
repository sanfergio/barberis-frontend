import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { AuthService } from './auth.service';
import { papelGuard, publicoGuard } from './auth.guard';

describe('Separação das áreas', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient()] });
  });

  afterEach(() => localStorage.clear());

  it('encaminha parceiro para o painel ao acessar a área pública', () => {
    const auth = TestBed.inject(AuthService);
    spyOn(auth, 'sessao').and.returnValue({ token: 't', nome: 'Parceiro', papel: 'Barbeiro', telefone: null });
    const resultado = TestBed.runInInjectionContext(() => publicoGuard({} as never, {} as never));
    expect(TestBed.inject(Router).serializeUrl(resultado as UrlTree)).toBe('/partner/painel');
  });

  it('encaminha acesso não autenticado do painel para o login de parceiro', () => {
    const resultado = TestBed.runInInjectionContext(() => papelGuard('Barbeiro')({} as never, {} as never));
    expect(TestBed.inject(Router).serializeUrl(resultado as UrlTree)).toBe('/partner/entrar');
  });
});
