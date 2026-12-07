import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RemindersComponent } from './reminders.component';
import { NotificationsService } from '../../core/notifications/notifications.service';
import { signal } from '@angular/core';
import { NotificacaoParceiro } from '../../core/models/models';

describe('Lembretes do parceiro', () => {
  const notificacoes = signal<NotificacaoParceiro[]>([]);
  const servico = {
    naoLidas: signal(0), conectado: signal(true), erro: signal(''), notificacoes,
    carregar: jasmine.createSpy('carregar'), marcarLida: jasmine.createSpy('marcarLida')
  };
  beforeEach(() => {
    notificacoes.set([]);
    localStorage.clear();
    localStorage.setItem('barberis.sessao', JSON.stringify({ token: 'teste', papel: 'Barbeiro', nome: 'Parceiro' }));
    TestBed.configureTestingModule({
      imports: [RemindersComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: NotificationsService, useValue: servico }]
    });
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    localStorage.clear();
  });

  it('exibe agendamento e estado real do envio', () => {
    const fixture = TestBed.createComponent(RemindersComponent);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne('/api/notificacoes/lembretes').flush([
      { id: 1, barbearia: 'Barbearia', cliente: 'Ana', profissional: 'Carlos', servicos: ['Corte'], dataHoraInicio: '2027-01-05T09:30:00-03:00', emailEnviado: false }
    ]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Ana');
    expect(fixture.nativeElement.textContent).toContain('05/01/2027 às 09:30');
    expect(fixture.nativeElement.textContent).toContain('E-mail pendente');
  });

  it('informa falha e permite tentar novamente', () => {
    const fixture = TestBed.createComponent(RemindersComponent);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/notificacoes/lembretes').flush(null, { status: 500, statusText: 'Erro' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Não foi possível carregar');
    fixture.componentInstance.carregar();
    http.expectOne('/api/notificacoes/lembretes').flush([]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Não há agendamentos');
  });

  it('exibe atualizações e permite marcar como lida', () => {
    notificacoes.set([{ id: 8, tipo: 'remarcado', cliente: 'Ana', barbearia: 'Barbearia', profissional: 'Carlos',
      servicos: ['Corte'], dataHora: '2027-01-05T10:00:00-03:00', dataHoraAnterior: '2027-01-05T09:00:00-03:00',
      criadoEm: '2027-01-01T10:00:00Z', lida: false }]);
    const fixture = TestBed.createComponent(RemindersComponent);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne('/api/notificacoes/lembretes').flush([]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Agendamento remarcado');
    expect(fixture.nativeElement.textContent).toContain('05/01/2027 às 09:00');
    (fixture.nativeElement.querySelector('.nao-lida button') as HTMLButtonElement).click();
    expect(servico.marcarLida).toHaveBeenCalledWith(8);
  });

  it('exibe notificações para cliente sem consultar lembretes do parceiro', () => {
    localStorage.setItem('barberis.sessao', JSON.stringify({ token: 'teste', papel: 'Cliente', nome: 'Cliente' }));
    notificacoes.set([{ id: 9, tipo: 'cancelado', cliente: 'Ana', barbearia: 'Barbearia', profissional: 'Carlos',
      servicos: ['Corte'], dataHora: '2027-01-05T10:00:00-03:00', dataHoraAnterior: null,
      criadoEm: '2027-01-01T10:00:00Z', lida: false }]);
    const fixture = TestBed.createComponent(RemindersComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Agendamento cancelado');
    expect(fixture.nativeElement.textContent).not.toContain('Próximos lembretes');
    (fixture.nativeElement.querySelector('.nao-lida button') as HTMLButtonElement).click();
    expect(servico.marcarLida).toHaveBeenCalledWith(9);
  });
});
