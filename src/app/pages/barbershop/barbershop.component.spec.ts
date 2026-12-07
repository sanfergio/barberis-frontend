import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { BarbershopComponent } from './barbershop.component';

describe('BarbershopComponent', () => {
  let fixture: ComponentFixture<BarbershopComponent>;
  let component: BarbershopComponent;
  let httpMock: HttpTestingController;

  const detalhe = {
    id: 1,
    nome: 'Barbearia Central',
    nickname: 'barbeariacentral',
    endereco: 'Icaraí',
    latitude: -22.9,
    longitude: -43.1,
    descricao: '',
    horaAbertura: '09:00',
    horaFechamento: '19:00',
    imagens: [],
    barbeiros: [{ id: 1, barbeariaId: 1, nome: 'Carlos', ativo: true }],
    servicos: [{ id: 1, barbeariaId: 1, nome: 'Corte', preco: 40, duracaoMinutos: 40, ativo: true, ehPacote: false, servicoIds: [] }]
  };

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('barberis.sessao', JSON.stringify({ token: 't', nome: 'Ana', papel: 'Cliente', telefone: '(21) 99999-0000' }));
    TestBed.configureTestingModule({
      imports: [BarbershopComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ nickname: 'barbeariacentral' }) } } }
      ]
    });
    fixture = TestBed.createComponent(BarbershopComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('BarbershopComponent_ConflitoDeHorarioRecarregaHorarios', () => {
    component.ngOnInit();
    httpMock.expectOne('/api/barbearias/apelido/barbeariacentral').flush(detalhe);

    component.profissionalId = 1;
    component.servicoIds = [1];
    component.data = '2027-01-05';
    component.aoAlterarBusca();
    httpMock.expectOne(r => r.url === '/api/horarios-disponiveis').flush(['2027-01-05T09:00:00', '2027-01-05T09:30:00']);

    component.selecionarHorario('2027-01-05T09:00:00');
    component.confirmar();
    httpMock.expectOne('/api/agendamentos').flush({ message: 'conflito' }, { status: 409, statusText: 'Conflict' });
    httpMock.expectOne(r => r.url === '/api/horarios-disponiveis').flush(['2027-01-05T09:30:00']);

    expect(component.horarioSelecionado).toBeNull();
    expect(component.horarios).toEqual(['2027-01-05T09:30:00']);
    expect(component.mensagem).toContain('acabou de ser ocupado');
  });

  it('informa quando o anúncio não existe ou ainda não está disponível', () => {
    component.ngOnInit();
    httpMock.expectOne('/api/barbearias/apelido/barbeariacentral').flush(null, { status: 404, statusText: 'Not Found' });
    expect(component.mensagem).toContain('não foi encontrada ou seu anúncio ainda não está disponível');
  });

  it('navega às seções do anúncio sem sair da página', () => {
    fixture.detectChanges();
    httpMock.expectOne('/api/barbearias/apelido/barbeariacentral').flush(detalhe);
    fixture.detectChanges();
    const destino: HTMLElement = fixture.nativeElement.querySelector('#avaliacoes');
    const rolar = spyOn(destino, 'scrollIntoView');
    const botao = Array.from<HTMLButtonElement>(fixture.nativeElement.querySelectorAll('.abas button'))
      .find(item => item.textContent?.trim() === 'Avaliações')!;
    botao.click();
    expect(rolar).toHaveBeenCalled();
  });
});
