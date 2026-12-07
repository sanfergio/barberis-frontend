import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ClientRegisterComponent } from './client-register.component';

describe('ClientRegisterComponent', () => {
  it('exige o aceite antes de solicitar código e criar conta', () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [ClientRegisterComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    });
    const fixture = TestBed.createComponent(ClientRegisterComponent);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.solicitarCodigo();
    component.cadastrar();
    http.expectNone(r => r.url.startsWith('/api/auth'));
    expect(component.mensagem).toContain('aceite os termos');
    expect(fixture.nativeElement.querySelector('a[href="/termos"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('button[type="submit"]').disabled).toBeTrue();
    component.email = 'cliente@exemplo.com';
    component.aceitouTermos = true;
    component.solicitarCodigo();
    http.expectOne('/api/auth/cliente/cadastro/codigo').flush(null);
    expect(component.etapa).toBe('codigo');
    component.nome = 'Cliente';
    component.telefone = '(11) 99999-0000';
    component.codigo = '1234';
    component.cadastrar();
    const cadastro = http.expectOne('/api/auth/cliente/cadastro');
    expect(cadastro.request.body.versaoTermos).toBe('1.0');
    cadastro.flush({ token: 'token', nome: 'Cliente', papel: 'Cliente', telefone: component.telefone });
    http.verify();
  });
});
