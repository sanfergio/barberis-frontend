import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AppointmentsComponent } from './appointments.component';
import { NotificationsService } from '../../core/notifications/notifications.service';
import { signal } from '@angular/core';

describe('AppointmentsComponent', () => {
  let http: HttpTestingController;
  const agendamento = {
    id: 1, profissionalId: 2, profissionalNome: 'Carlos',
    dataHoraInicio: '2026-12-10T10:00:00', status: 'confirmado', servicos: [{ servicoId: 1, nome: 'Corte' }]
  };

  beforeEach(() => {
    localStorage.setItem('barberis.sessao', JSON.stringify({ token: 't', nome: 'Ana', papel: 'Cliente', telefone: '123' }));
    TestBed.configureTestingModule({
      imports: [AppointmentsComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: NotificationsService, useValue: { naoLidas: signal(0) } }]
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('exibe agendamentos e pede confirmação antes de cancelar', () => {
    const fixture = TestBed.createComponent(AppointmentsComponent);
    fixture.detectChanges();
    http.expectOne('/api/agendamentos').flush([agendamento]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Corte');
    const cancelar = Array.from<HTMLButtonElement>(fixture.nativeElement.querySelectorAll('button'))
      .find(botao => botao.textContent?.trim() === 'Cancelar')!;
    cancelar.click();
    fixture.detectChanges();
    http.expectNone('/api/agendamentos/1/cancelar');
    fixture.nativeElement.querySelector('.modal-perigo').click();
    http.expectOne('/api/agendamentos/1/cancelar').flush({});
    http.expectOne('/api/agendamentos').flush([{ ...agendamento, status: 'cancelado' }]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Agendamento cancelado.');
  });

  it('permite remarcar e recarrega a lista', () => {
    const fixture = TestBed.createComponent(AppointmentsComponent);
    fixture.detectChanges();
    http.expectOne('/api/agendamentos').flush([agendamento]);
    fixture.componentInstance.iniciarRemarcacao(fixture.componentInstance.agendamentos[0]);
    http.expectOne(r => r.url === '/api/horarios-disponiveis').flush(['2026-12-10T11:00:00']);
    fixture.componentInstance.selecionarHorario('2026-12-10T11:00:00');
    fixture.componentInstance.confirmarRemarcacao();
    http.expectOne('/api/agendamentos/1/remarcar').flush({});
    http.expectOne('/api/agendamentos').flush([agendamento]);
    expect(fixture.componentInstance.mensagem).toContain('Agendamento remarcado');
  });
});
