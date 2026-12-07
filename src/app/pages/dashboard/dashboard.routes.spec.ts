import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../app.routes';
import { AuthService } from '../../core/auth/auth.service';
import { NotificationsService } from '../../core/notifications/notifications.service';
import { signal } from '@angular/core';

describe('Páginas do painel', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('barberis.sessao', JSON.stringify({ token: 't', nome: 'Parceiro', papel: 'Barbeiro', telefone: null }));
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(withXhr()), provideHttpClientTesting(),
        { provide: NotificationsService, useValue: { naoLidas: signal(0) } }]
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('navega entre páginas protegidas exibindo apenas a seção escolhida', async () => {
    const harness = await RouterTestingHarness.create();
    const secoes = [
      { url: '/partner/painel/agenda', titulo: 'Agenda', ausente: 'Perfil da barbearia' },
      { url: '/partner/painel/barbeiros', titulo: 'Barbeiros', ausente: 'Serviços e pacotes' },
      { url: '/partner/painel/pagina', titulo: 'Perfil da barbearia', ausente: 'Bloquear horário ou folga' },
      { url: '/partner/painel/feedbacks', titulo: 'Feedbacks', ausente: 'Perfil da barbearia' },
      { url: '/partner/painel/servicos', titulo: 'Adicionar serviço', ausente: 'Adicionar pacote' },
      { url: '/partner/painel/pacotes', titulo: 'Adicionar pacote', ausente: 'Adicionar serviço' }
    ];

    for (const secao of secoes) {
      await harness.navigateByUrl(secao.url);
      http.expectOne('/api/barbearias/minhas').flush([{ id: 1, nome: 'Barbearia' }]);
      http.expectOne('/api/barbearias/minhas/1').flush({
        id: 1, nome: 'Barbearia', nickname: 'barbearia', endereco: 'Centro',
        descricao: '', horaAbertura: '09:00', horaFechamento: '19:00',
        imagens: [], fotos: [], barbeiros: [{ id: 7, nome: 'Carlos' }], servicos: []
      });
      if (secao.url.endsWith('/agenda')) {
        http.expectOne(r => r.url === '/api/agenda' && r.params.get('profissionalId') === '7').flush([]);
        http.expectOne(r => r.url === '/api/agenda/bloqueios').flush([]);
        http.expectOne(r => r.url === '/api/agenda/mes').flush([
          { data: new Date().toLocaleDateString('en-CA'), agendado: true, confirmado: true, concluido: false, cancelado: true }
        ]);
      }
      harness.detectChanges();
      if (secao.url.endsWith('/agenda')) {
        const dia = harness.routeNativeElement?.querySelector('button.com-agendamento.com-cancelamento');
        expect(dia).not.toBeNull();
        expect(dia?.getAttribute('aria-label')).toContain('agendado e cancelado');
      }
      const secoesVisiveis = harness.routeNativeElement?.querySelectorAll('main > section');
      const conteudo = Array.from(secoesVisiveis ?? []).map(elemento => elemento.textContent ?? '').join(' ');
      expect(conteudo).toContain(secao.titulo);
      expect(conteudo).not.toContain(secao.ausente);
      expect(harness.routeNativeElement?.querySelector('nav[aria-label="Seções do painel"] a[aria-current="page"]')?.getAttribute('href')).toBe(secao.url);
      const indicadores = harness.routeNativeElement?.querySelectorAll('.indicador strong');
      if (secao.url.endsWith('/barbeiros')) {
        expect(indicadores?.length).toBe(2);
        expect(indicadores?.[0]?.textContent?.trim()).toBe('1');
        expect(indicadores?.[1]?.textContent?.trim()).toBe('0');
      } else {
        expect(indicadores?.length).toBe(0);
      }
      expect(harness.routeNativeElement?.textContent).not.toContain('Faturamento');
    }

    await harness.navigateByUrl('/partner/painel');
    expect(TestBed.inject(Router).url).toBe('/partner/painel/agenda');
    http.expectOne('/api/barbearias/minhas').flush([]);
    await harness.navigateByUrl('/partner');
    expect(TestBed.inject(Router).url).toBe('/partner/painel/agenda');
  });

  it('encaminha acesso sem sessão para o login de parceiro', async () => {
    localStorage.clear();
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/partner');
    expect(TestBed.inject(Router).url).toBe('/partner/entrar');
    http.expectNone('/api/barbearias/minhas');
  });

  it('desativa os endereços de cadastro de parceiros', async () => {
    localStorage.clear();
    const harness = await RouterTestingHarness.create();
    for (const url of ['/partner/cadastro', '/barbeiro/cadastro']) {
      await harness.navigateByUrl(url);
      expect(TestBed.inject(Router).url).toBe('/partner/entrar');
      expect(harness.routeNativeElement?.querySelector('a[href="/partner/cadastro"]')).toBeNull();
    }
  });

  it('protege os agendamentos e permite acesso ao cliente', async () => {
    localStorage.clear();
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/cliente/agendamentos');
    expect(TestBed.inject(Router).url).toBe('/cliente/entrar');
    TestBed.inject(AuthService).login('Cliente', { email: 'cliente@exemplo.com', codigo: '1234' }).subscribe();
    http.expectOne('/api/auth/cliente/login').flush({ token: 't', nome: 'Cliente', papel: 'Cliente', telefone: '123' });
    await harness.navigateByUrl('/cliente/agendamentos');
    http.expectOne('/api/agendamentos').flush([]);
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('Nenhum agendamento encontrado');
  });

  it('abre a prévia privada de anúncio ainda não publicado', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/partner/painel/pagina');
    http.expectOne('/api/barbearias/minhas').flush([{ id: 1, nome: 'Barbearia' }]);
    http.expectOne('/api/barbearias/minhas/1').flush({
      id: 1, nome: 'Barbearia', nickname: 'barbearia', endereco: 'Centro',
      descricao: '', horaAbertura: '09:00', horaFechamento: '19:00', adsStatus: false,
      imagens: [], fotos: [], barbeiros: [], servicos: []
    });
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('Seu anúncio ainda não está disponível');
    expect(harness.routeNativeElement?.querySelector('a[href="/partner/anuncio/1"]')?.textContent).toContain('Visualizar meu anúncio');
    await harness.navigateByUrl('/partner/anuncio/1');
    http.expectOne('/api/barbearias/minhas/1').flush({
      id: 1, nome: 'Barbearia', nickname: 'barbearia', endereco: 'Centro',
      descricao: '', horaAbertura: '09:00', horaFechamento: '19:00', adsStatus: false,
      imagens: [], fotos: [], barbeiros: [], servicos: []
    });
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('Prévia do anúncio');
    expect(harness.routeNativeElement?.textContent).toContain('modo de leitura');
    expect(harness.routeNativeElement?.querySelector('.resumo')).toBeNull();
    http.expectNone('/api/barbearias/1/avaliacoes');
  });
});
