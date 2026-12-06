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
});
