import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { NotificationsService } from './notifications.service';
import { AuthService } from '../auth/auth.service';

describe('Notificações em tempo real', () => {
  afterEach(() => localStorage.clear());

  it('atualiza a caixa após evento autenticado e marca a notificação como lida', async () => {
    localStorage.setItem('barberis.sessao', JSON.stringify({ token: 'token-teste', papel: 'Barbeiro', nome: 'Parceiro' }));
    let fluxo!: ReadableStreamDefaultController<Uint8Array>;
    const stream = new ReadableStream<Uint8Array>({ start(controller) { fluxo = controller; } });
    const requisicao = spyOn(window, 'fetch').and.resolveTo(new Response(stream, {
      status: 200, headers: { 'Content-Type': 'text/event-stream' }
    }));
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const service = TestBed.inject(NotificationsService);
    const http = TestBed.inject(HttpTestingController);
    TestBed.tick();
    http.expectOne('/api/notificacoes').flush([]);
    await new Promise(resolve => setTimeout(resolve, 0));
    const opcoes = requisicao.calls.mostRecent().args[1] as RequestInit;
    expect((opcoes.headers as Record<string, string>)['Authorization']).toBe('Bearer token-teste');
    fluxo.enqueue(new TextEncoder().encode('data: atual'));
    fluxo.enqueue(new TextEncoder().encode('izar\n\n'));
    await new Promise(resolve => setTimeout(resolve, 0));
    http.expectOne('/api/notificacoes').flush([{
      id: 5, tipo: 'confirmado', cliente: 'Ana', barbearia: 'Barbearia', profissional: 'Carlos',
      servicos: ['Corte'], dataHora: '2027-01-05T10:00:00-03:00', dataHoraAnterior: null,
      criadoEm: '2027-01-01T10:00:00Z', lida: false
    }]);
    expect(service.naoLidas()).toBe(1);
    service.marcarLida(5);
    http.expectOne('/api/notificacoes/5/lida').flush(null);
    http.expectOne('/api/notificacoes').flush([]);
    expect(service.naoLidas()).toBe(0);
    TestBed.inject(AuthService).sair();
    TestBed.tick();
    fluxo.close();
    http.verify();
  });

  it('carrega e atualiza notificações do cliente autenticado', async () => {
    localStorage.setItem('barberis.sessao', JSON.stringify({ token: 'cliente-teste', papel: 'Cliente', nome: 'Cliente' }));
    let fluxo!: ReadableStreamDefaultController<Uint8Array>;
    const stream = new ReadableStream<Uint8Array>({ start(controller) { fluxo = controller; } });
    const requisicao = spyOn(window, 'fetch').and.resolveTo(new Response(stream, {
      status: 200, headers: { 'Content-Type': 'text/event-stream' }
    }));
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const service = TestBed.inject(NotificationsService);
    const http = TestBed.inject(HttpTestingController);
    TestBed.tick();
    http.expectOne('/api/notificacoes').flush([]);
    await new Promise(resolve => setTimeout(resolve, 0));
    const opcoes = requisicao.calls.mostRecent().args[1] as RequestInit;
    expect((opcoes.headers as Record<string, string>)['Authorization']).toBe('Bearer cliente-teste');
    fluxo.enqueue(new TextEncoder().encode('data: atualizar\n\n'));
    await new Promise(resolve => setTimeout(resolve, 0));
    http.expectOne('/api/notificacoes').flush([{
      id: 8, tipo: 'cancelado', cliente: 'Ana', barbearia: 'Barbearia', profissional: 'Carlos',
      servicos: ['Corte'], dataHora: '2027-01-05T10:00:00-03:00', dataHoraAnterior: null,
      criadoEm: '2027-01-01T10:00:00Z', lida: false
    }]);
    expect(service.naoLidas()).toBe(1);
    service.marcarLida(8);
    http.expectOne('/api/notificacoes/8/lida').flush(null);
    http.expectOne('/api/notificacoes').flush([]);
    TestBed.inject(AuthService).sair();
    TestBed.tick();
    fluxo.close();
    http.verify();
  });
});
