import { HttpClient, provideHttpClient, withInterceptors, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';
import { authInterceptor } from './auth.interceptor';

describe('AuthService e interceptor', () => {
  let auth: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withXhr(), withInterceptors([authInterceptor])), provideHttpClientTesting()]
    });
    auth = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('AuthService_LoginBarbeiroGuardaSessaoEEnviaToken', () => {
    auth.login('Barbeiro', { email: 'barbeiro@barberis.local', codigo: '1234' }).subscribe();
    httpMock.expectOne('/api/auth/barbeiro/login').flush({ token: 'token-1', nome: 'Barbeiro', papel: 'Barbeiro', telefone: null });

    expect(auth.sessao()?.papel).toBe('Barbeiro');
    expect(auth.paginaInicial()).toBe('/partner/painel');
    expect(localStorage.getItem('barberis.sessao')).toContain('token-1');

    TestBed.inject(HttpClient).get('/api/agenda?profissionalId=1&data=2027-01-05').subscribe();
    const req = httpMock.expectOne('/api/agenda?profissionalId=1&data=2027-01-05');
    expect(req.request.headers.get('Authorization')).toBe('Bearer token-1');
    req.flush([]);
  });

  it('AuthService_SolicitarCodigoEnviaEmail', () => {
    auth.solicitarCodigo('Cliente', 'cadastro', 'ana@teste.local').subscribe();
    const req = httpMock.expectOne('/api/auth/cliente/cadastro/codigo');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'ana@teste.local' });
    req.flush(null, { status: 202, statusText: 'Accepted' });
  });

  it('AuthService_SairLimpaSessao', () => {
    auth.login('Cliente', { email: 'ana@teste.local', codigo: '4821' }).subscribe();
    httpMock.expectOne('/api/auth/cliente/login').flush({ token: 't', nome: 'Ana', papel: 'Cliente', telefone: '(11) 99999-0000' });

    auth.sair();

    expect(auth.sessao()).toBeNull();
    expect(localStorage.getItem('barberis.sessao')).toBeNull();
  });
});
