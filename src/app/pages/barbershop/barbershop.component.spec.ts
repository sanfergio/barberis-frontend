import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { BarbershopComponent } from './barbershop.component';
import { AuthService } from '../../core/auth/auth.service';
import { NotificationsService } from '../../core/notifications/notifications.service';
import { signal } from '@angular/core';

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
        { provide: NotificationsService, useValue: { naoLidas: signal(0) } },
        { provide: ActivatedRoute, useValue: { snapshot: { data: {}, paramMap: convertToParamMap({ nickname: 'barbeariacentral' }) } } }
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
    httpMock.expectOne('/api/barbearias/1/avaliacoes').flush([]);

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
    httpMock.expectOne('/api/barbearias/1/avaliacoes').flush([]);
    fixture.detectChanges();
    const destino: HTMLElement = fixture.nativeElement.querySelector('#avaliacoes');
    const rolar = spyOn(destino, 'scrollIntoView');
    const botao = Array.from<HTMLButtonElement>(fixture.nativeElement.querySelectorAll('.abas button'))
      .find(item => item.textContent?.trim() === 'Avaliações')!;
    botao.click();
    expect(rolar).toHaveBeenCalled();
  });

  it('carrega o mapa automaticamente e mantém as fotos no carrossel', () => {
    fixture.detectChanges();
    httpMock.expectOne('/api/barbearias/apelido/barbeariacentral').flush({ ...detalhe, imagens: ['1.jpg', '2.jpg', '3.jpg', '4.jpg', '5.jpg'] });
    httpMock.expectOne('/api/barbearias/1/avaliacoes').flush([]);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.galeria img').length).toBe(5);
    expect(fixture.nativeElement.querySelector('iframe')?.getAttribute('src')).toContain('google.com/maps');
    expect(fixture.nativeElement.querySelector('.contador-fotos').textContent).toContain('1/5');
    expect(fixture.nativeElement.querySelector('.controles-fotos')).toBeNull();
  });

  it('libera serviço, data e horários na ordem e descarta horários antigos', () => {
    fixture.detectChanges();
    httpMock.expectOne('/api/barbearias/apelido/barbeariacentral').flush(detalhe);
    httpMock.expectOne('/api/barbearias/1/avaliacoes').flush([]);
    fixture.detectChanges();
    const servico: HTMLButtonElement = fixture.nativeElement.querySelector('#servicos ~ .chips button');
    expect(servico.disabled).toBeTrue();
    component.escolherProfissional(1);
    fixture.detectChanges();
    expect(servico.disabled).toBeFalse();
    component.alternarServico(1);
    expect(component.data).toBe('');
    component.escolherDia(component.dias[0]);
    const consulta = httpMock.expectOne(r => r.url === '/api/horarios-disponiveis');
    component.escolherDia(component.dias[1]);
    expect(consulta.cancelled).toBeTrue();
    httpMock.expectOne(r => r.url === '/api/horarios-disponiveis').flush(['2027-01-05T09:00:00']);
    expect(component.horarios.length).toBe(1);
  });

  it('mostra avaliações sem login e bloqueia apenas o formulário', () => {
    TestBed.inject(AuthService).sair();
    fixture.detectChanges();
    httpMock.expectOne('/api/barbearias/apelido/barbeariacentral').flush(detalhe);
    httpMock.expectOne('/api/barbearias/1/avaliacoes').flush([{ id: 1, autor: 'Ana', nota: 5, comentario: 'Ótimo', criadaEm: '2026-01-01T12:00:00Z' }]);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#avaliacoes').textContent).toContain('Ótimo');
    expect(fixture.nativeElement.querySelector('.aviso-login').textContent).toContain('Entre na sua conta');
    expect(fixture.nativeElement.querySelector('.avaliar fieldset').disabled).toBeTrue();
  });

  it('envia nota e comentário do usuário autenticado', () => {
    fixture.detectChanges();
    httpMock.expectOne('/api/barbearias/apelido/barbeariacentral').flush(detalhe);
    httpMock.expectOne('/api/barbearias/1/avaliacoes').flush([]);
    component.nota = 5;
    component.profissionalAvaliacaoId = 1;
    component.comentario = ' Ótimo ';
    component.avaliar();
    const request = httpMock.expectOne('/api/barbearias/1/avaliacoes');
    expect(request.request.body).toEqual({ profissionalId: 1, nota: 5, comentario: 'Ótimo' });
    request.flush({ id: 1, autor: 'Ana', profissionalId: 1, profissional: 'Carlos', nota: 5, comentario: 'Ótimo', criadaEm: '2026-01-01T12:00:00Z' });
    expect(component.avaliacoes.length).toBe(1);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#avaliacoes').textContent).toContain('Avaliação enviada.');
  });

  it('desmarca e bloqueia serviço incluído em pacote até removê-lo', () => {
    fixture.detectChanges();
    const pacote = { id: 2, barbeariaId: 1, nome: 'Combo', preco: 60, duracaoMinutos: 60, ativo: true, ehPacote: true, servicoIds: [1] };
    httpMock.expectOne('/api/barbearias/apelido/barbeariacentral').flush({ ...detalhe, servicos: [...detalhe.servicos, pacote] });
    httpMock.expectOne('/api/barbearias/1/avaliacoes').flush([]);
    component.escolherProfissional(1);
    component.alternarServico(1);
    component.alternarServico(2);
    fixture.detectChanges();
    const servico: HTMLButtonElement = fixture.nativeElement.querySelector('#servicos ~ .chips button');
    expect(component.servicoIds).toEqual([2]);
    expect(servico.disabled).toBeTrue();
    expect(servico.textContent).toContain('incluso no pacote');
    component.alternarServico(1);
    expect(component.servicoIds).toEqual([2]);
    component.alternarServico(2);
    fixture.detectChanges();
    expect(servico.disabled).toBeFalse();
  });

  it('apresenta convite quando não há avaliações e abre checkout em modal', () => {
    TestBed.inject(AuthService).sair();
    fixture.detectChanges();
    httpMock.expectOne('/api/barbearias/apelido/barbeariacentral').flush(detalhe);
    httpMock.expectOne('/api/barbearias/1/avaliacoes').flush([]);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#avaliacoes').textContent).toContain('Seja o primeiro a avaliar a Barbearia Central');
    component.escolherProfissional(1);
    component.alternarServico(1);
    component.horarioSelecionado = '2027-01-05T09:00:00';
    component.confirmar();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('dialog[open]').textContent).toContain('Finalize seu agendamento');
    component.escolherModoCheckout(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('dialog input[name=nome]')).not.toBeNull();
  });

  it('exige aceite dos termos para cadastrar durante o agendamento', () => {
    TestBed.inject(AuthService).sair();
    component.modoCadastroCheckout = true;
    component.emailCheckout = 'cliente@exemplo.com';
    component.enviarAutenticacao();
    expect(component.mensagem).toContain('aceite os termos');
    httpMock.expectNone('/api/auth/cliente/cadastro/codigo');
    component.aceitouTermosCheckout = true;
    component.enviarAutenticacao();
    httpMock.expectOne('/api/auth/cliente/cadastro/codigo').flush(null);
    expect(component.codigoEnviado).toBeTrue();
  });

  it('não confunde erro de carregamento com ausência de avaliações', () => {
    fixture.detectChanges();
    httpMock.expectOne('/api/barbearias/apelido/barbeariacentral').flush(detalhe);
    httpMock.expectOne('/api/barbearias/1/avaliacoes').flush(null, { status: 500, statusText: 'Erro' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#avaliacoes').textContent).not.toContain('Seja o primeiro');
    expect(fixture.nativeElement.querySelector('dialog[open]')).toBeNull();
    expect(fixture.nativeElement.querySelector('#avaliacoes').textContent).toContain('Não foi possível carregar');
  });

  it('permite ao parceiro visualizar o anúncio sem agendar ou avaliar', () => {
    const auth = TestBed.inject(AuthService);
    auth.login('Barbeiro', { email: 'b@teste.com', codigo: '1234' }).subscribe();
    httpMock.expectOne('/api/auth/barbeiro/login').flush({ token: 't', nome: 'Parceiro', papel: 'Barbeiro', telefone: null });
    fixture.detectChanges();
    httpMock.expectOne('/api/barbearias/apelido/barbeariacentral').flush(detalhe);
    httpMock.expectOne('/api/barbearias/1/avaliacoes').flush([]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('modo de leitura');
    expect(fixture.nativeElement.querySelector('.resumo')).toBeNull();
    expect(fixture.nativeElement.querySelector('.avaliar')).toBeNull();
    component.escolherProfissional(1);
    expect(component.profissionalId).toBeNull();
  });
});
