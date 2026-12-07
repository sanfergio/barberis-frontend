import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RemindersComponent } from './reminders.component';

describe('Lembretes do parceiro', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('barberis.sessao', JSON.stringify({ token: 'teste', papel: 'Barbeiro', nome: 'Parceiro' }));
    TestBed.configureTestingModule({
      imports: [RemindersComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    });
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    localStorage.clear();
  });

  it('exibe agendamento e estado real do envio', () => {
    const fixture = TestBed.createComponent(RemindersComponent);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne('/api/agenda/lembretes').flush([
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
    http.expectOne('/api/agenda/lembretes').flush(null, { status: 500, statusText: 'Erro' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Não foi possível carregar');
    fixture.componentInstance.carregar();
    http.expectOne('/api/agenda/lembretes').flush([]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Não há agendamentos');
  });
});
