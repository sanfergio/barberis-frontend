import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { ExploreComponent } from './explore.component';

describe('ExploreComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [ExploreComponent],
      providers: [provideRouter([]), provideHttpClient(withXhr()), provideHttpClientTesting()]
    });
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('ExploreComponent_BuscaEnviaCoordenadasEAtualizaRaio', () => {
    const fixture = TestBed.createComponent(ExploreComponent);
    const component = fixture.componentInstance;

    component.latitude = -22.9069;
    component.longitude = -43.1094;
    component.raioKm = 5;
    component.buscar();

    const req = httpMock.expectOne(r => r.url === '/api/barbearias');
    expect(req.request.params.get('latitude')).toBe('-22.9069');
    expect(req.request.params.get('longitude')).toBe('-43.1094');
    expect(req.request.params.get('raioKm')).toBe('5');
    req.flush([{ id: 1, nome: 'Barbearia Central', endereco: 'Icaraí', latitude: -22.9, longitude: -43.1, distanciaKm: 1.2, quantidadeBarbeiros: 1 }]);

    expect(component.barbearias.length).toBe(1);
  });

  it('cancela consultas anteriores e informa falha de busca sem abrir modal', () => {
    spyOn(navigator.geolocation, 'getCurrentPosition').and.callFake((_sucesso, erro) =>
      erro?.({ code: 1, message: 'Negada' } as GeolocationPositionError));
    const fixture = TestBed.createComponent(ExploreComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();
    httpMock.expectOne('/api/barbearias?raioKm=10').flush([]);
    component.buscar();
    const primeira = httpMock.expectOne('/api/barbearias?raioKm=10');
    component.buscar();
    expect(primeira.cancelled).toBeTrue();
    httpMock.expectOne('/api/barbearias?raioKm=10').flush(null, { status: 500, statusText: 'Erro' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Não foi possível buscar barbearias');
    expect(fixture.nativeElement.textContent).not.toContain('Nenhuma barbearia encontrada');
    expect(fixture.nativeElement.querySelector('dialog')).toBeNull();
    component.buscar();
    httpMock.expectOne('/api/barbearias?raioKm=10').flush([]);
    expect(component.erroBusca).toBe('');
  });

  it('pede confirmação antes de cancelar um agendamento', () => {
    localStorage.setItem('barberis.sessao', JSON.stringify({ token: 't', nome: 'Ana', papel: 'Cliente', telefone: '123' }));
    spyOn(navigator.geolocation, 'getCurrentPosition').and.callFake((_sucesso, erro) =>
      erro?.({ code: 1, message: 'Negada' } as GeolocationPositionError));
    const fixture = TestBed.createComponent(ExploreComponent);
    fixture.detectChanges();
    httpMock.expectOne('/api/barbearias?raioKm=10').flush([]);
    httpMock.expectOne('/api/agendamentos').flush([{
      id: 1, profissionalId: 2, profissionalNome: 'Carlos',
      dataHoraInicio: '2026-12-10T10:00:00', servicos: [{ servicoId: 1, nome: 'Corte' }]
    }]);
    fixture.detectChanges();
    const cancelar = Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>)
      .find(botao => botao.textContent?.trim() === 'Cancelar');
    cancelar!.click();
    fixture.detectChanges();
    httpMock.expectNone('/api/agendamentos/1/cancelar');
    const confirmar = Array.from(fixture.nativeElement.querySelectorAll('dialog button') as NodeListOf<HTMLButtonElement>)
      .find(botao => botao.textContent?.trim() === 'Sim, cancelar');
    expect(confirmar).toBeDefined();
    confirmar!.click();
    httpMock.expectOne('/api/agendamentos/1/cancelar').flush({});
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Agendamento cancelado.');
  });

  it('usa a posição atual e avisa apenas uma vez quando não há barbearias próximas', () => {
    let receberPosicao: PositionCallback | undefined;
    const localizacao = spyOn(navigator.geolocation, 'getCurrentPosition').and.callFake((sucesso) => {
      receberPosicao = sucesso;
    });
    const fixture = TestBed.createComponent(ExploreComponent);
    fixture.detectChanges();
    httpMock.expectNone('/api/barbearias?raioKm=10');
    expect(localizacao.calls.mostRecent().args[2]).toEqual({ enableHighAccuracy: true, maximumAge: 0, timeout: 15000 });
    receberPosicao!({
      coords: { latitude: -22.9069, longitude: -43.1094, accuracy: 10, altitude: null, altitudeAccuracy: null, heading: null, speed: null },
      timestamp: Date.now()
    } as GeolocationPosition);
    const busca = httpMock.expectOne(r => r.url === '/api/barbearias');
    expect(busca.request.params.get('latitude')).toBe('-22.9069');
    expect(busca.request.params.get('longitude')).toBe('-43.1094');
    busca.flush([]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Nenhuma barbearia encontrada perto de você neste raio.');
    expect(fixture.nativeElement.querySelector('dialog')?.textContent).toContain('Nenhuma barbearia por perto');
    fixture.nativeElement.querySelector('dialog .modal-acao').click();
    fixture.detectChanges();
    fixture.componentInstance.buscar();
    httpMock.expectOne(r => r.url === '/api/barbearias').flush([]);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('dialog')).toBeNull();
  });

  it('não informa ausência de barbearias próximas quando a localização é negada', () => {
    spyOn(navigator.geolocation, 'getCurrentPosition').and.callFake((_sucesso, erro) =>
      erro?.({ code: 1, message: 'Negada' } as GeolocationPositionError));
    const fixture = TestBed.createComponent(ExploreComponent);
    fixture.detectChanges();
    httpMock.expectOne('/api/barbearias?raioKm=10').flush([]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('sem distância');
    expect(fixture.nativeElement.textContent).toContain('Nenhuma barbearia disponível');
    expect(fixture.nativeElement.querySelector('dialog')).toBeNull();
  });

  it('não envia um raio vazio ou inválido à API', () => {
    const component = TestBed.createComponent(ExploreComponent).componentInstance;
    for (const raio of [null, 0, -1]) {
      component.raioKm = raio;
      component.buscar();
      httpMock.expectNone(r => r.url === '/api/barbearias');
      expect(component.erroBusca).toContain('raio maior que zero');
    }
  });
});
