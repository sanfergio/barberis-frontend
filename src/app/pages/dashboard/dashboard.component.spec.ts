import { provideHttpClient, withInterceptors, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DashboardComponent } from './dashboard.component';
import { authInterceptor } from '../../core/auth/auth.interceptor';
import { NotificationsService } from '../../core/notifications/notifications.service';
import { signal } from '@angular/core';

describe('Agenda do parceiro', () => {
  let component: DashboardComponent;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('barberis.sessao', JSON.stringify({ token: 'token-de-teste', papel: 'Barbeiro' }));
    TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [provideRouter([]), provideHttpClient(withXhr(), withInterceptors([authInterceptor])), provideHttpClientTesting(),
        { provide: NotificationsService, useValue: { naoLidas: signal(0) } }]
    });
    component = TestBed.createComponent(DashboardComponent).componentInstance;
    http = TestBed.inject(HttpTestingController);
    component.profissionalId = 7;
    component.data = '2027-01-05';
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  function responderAgenda(): void {
    http.expectOne(r => r.url === '/api/agenda/mes' && r.params.get('data') === component.data).flush([]);
    http.expectOne(r => r.url === '/api/agenda' && r.params.get('data') === component.data).flush([
      { id: 1, clienteNome: 'Ana', profissionalNome: 'Carlos', servicos: [{ nome: 'Corte' }], total: 40, dataHoraInicio: '2027-01-05T09:00:00-03:00', dataHoraFim: '2027-01-05T09:30:00-03:00', status: 'Confirmado' }
    ]);
    http.expectOne(r => r.url === '/api/agenda/bloqueios' && r.params.get('data') === component.data).flush([
      { id: 2, profissionalId: 7, dataHoraInicio: '2027-01-05T12:00:00-03:00', dataHoraFim: '2027-01-05T13:00:00-03:00', motivo: 'Almoço' }
    ]);
  }

  it('envia arquivo e atualiza a foto de perfil pelo painel', () => {
    component.barbearia = { id: 1, nome: 'Barbearia', nickname: 'barbearia', endereco: 'Centro', latitude: 0, longitude: 0 };
    const arquivo = new File(['imagem'], 'foto.png', { type: 'image/png' });
    component.novaImagem = arquivo;
    component.adicionarImagem(document.createElement('input'));
    const upload = http.expectOne('/api/barbearias/1/imagens/upload');
    expect(upload.request.body.get('arquivo')).toBe(arquivo);
    upload.flush(null);
    const detalhe = { id: 1, nome: 'Barbearia', nickname: 'barbearia', endereco: 'Centro', descricao: '', horaAbertura: '09:00', horaFechamento: '19:00', imagens: [], fotos: [], barbeiros: [], servicos: [] };
    http.expectOne('/api/barbearias/minhas/1').flush(detalhe);
    component.definirImagemPrincipal(9);
    const principal = http.expectOne('/api/barbearias/1/imagens/9/principal');
    expect(principal.request.method).toBe('PUT');
    principal.flush(null);
    http.expectOne('/api/barbearias/minhas/1').flush(detalhe);
  });

  it('consulta agendamentos e bloqueios ao selecionar um dia', () => {
    component.selecionarDia('2027-01-05');
    responderAgenda();
    expect(component.agendamentos[0].clienteNome).toBe('Ana');
    expect(component.agendamentos[0].profissionalNome).toBe('Carlos');
    expect(component.bloqueios[0].motivo).toBe('Almoço');
    expect(component.carregandoAgenda).toBeFalse();
  });

  it('consulta agendamentos e bloqueios para os sete dias na visão semanal', () => {
    component.selecionarVisualizacaoAgenda('semana');
    const agendamentos = http.expectOne(r => r.url === '/api/agenda/semana' && r.params.get('data') === component.data);
    const bloqueios = http.expectOne(r => r.url === '/api/agenda/bloqueios/semana' && r.params.get('data') === component.data);
    http.expectOne(r => r.url === '/api/agenda/mes' && r.params.get('data') === component.data).flush([]);
    agendamentos.flush([]);
    bloqueios.flush([
      { id: 2, profissionalId: 7, dataHoraInicio: '2027-01-06T12:00:00-03:00', dataHoraFim: '2027-01-06T13:00:00-03:00', motivo: 'Almoço' }
    ]);

    expect(component.bloqueios[0].motivo).toBe('Almoço');
    expect(component.carregandoAgenda).toBeFalse();
  });

  it('exibe os detalhes e as folgas no calendário selecionado', () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();
    http.expectOne('/api/barbearias/minhas').flush([{ id: 1, nome: 'Barbearia' }]);
    http.expectOne('/api/barbearias/minhas/1').flush({
      id: 1, nome: 'Barbearia', nickname: 'barbearia', endereco: 'Centro',
      descricao: '', horaAbertura: '09:00', horaFechamento: '19:00',
      imagens: [], fotos: [], barbeiros: [{ id: 7, nome: 'Carlos' }], servicos: []
    });
    expect(fixture.componentInstance.profissionalId).toBe(7);
    http.expectOne(r => r.url === '/api/agenda').flush([]);
    http.expectOne(r => r.url === '/api/agenda/bloqueios').flush([]);
    http.expectOne(r => r.url === '/api/agenda/mes').flush([]);
    fixture.componentInstance.profissionalId = 7;
    fixture.componentInstance.data = '2027-01-01';
    fixture.detectChanges();
    const dia: HTMLButtonElement = fixture.nativeElement.querySelector('button[aria-label="2027-01-05"]');
    dia.click();
    responderAgenda();
    fixture.detectChanges();
    const texto: string = fixture.nativeElement.textContent;
    expect(texto).toContain('Ana');
    expect(texto).toContain('Carlos');
    expect(texto).toContain('Corte');
    expect(texto).toContain('40,00');
    expect(texto).toContain('Almoço');
    expect(texto).toContain('05/01/2027');
    fixture.destroy();
  });

  it('identifica os status dos agendamentos na agenda', () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();
    http.expectOne('/api/barbearias/minhas').flush([{ id: 1, nome: 'Barbearia' }]);
    http.expectOne('/api/barbearias/minhas/1').flush({
      id: 1, nome: 'Barbearia', nickname: 'barbearia', endereco: 'Centro',
      descricao: '', horaAbertura: '09:00', horaFechamento: '19:00',
      imagens: [], fotos: [], barbeiros: [{ id: 7, nome: 'Carlos' }], servicos: []
    });
    http.expectOne(r => r.url === '/api/agenda').flush([]);
    http.expectOne(r => r.url === '/api/agenda/bloqueios').flush([]);
    http.expectOne(r => r.url === '/api/agenda/mes').flush([]);
    const agenda = fixture.componentInstance;
    agenda.profissionalId = 7;
    const base = { clienteNome: 'Ana', clienteTelefone: '', profissionalId: 7, profissionalNome: 'Carlos', servicos: [], total: 40, duracaoMinutos: 30, dataHoraInicio: '2027-01-05T09:00:00-03:00', dataHoraFim: '2027-01-05T09:30:00-03:00' };
    agenda.agendamentos = [
      { ...base, id: 1, status: 'confirmado' },
      { ...base, id: 2, status: 'cancelado' },
      { ...base, id: 3, status: 'concluido' }
    ];
    fixture.detectChanges();

    const eventos: NodeListOf<HTMLElement> = fixture.nativeElement.querySelectorAll('article.evento');
    expect(eventos.length).toBe(3);
    expect(eventos[0].textContent).toContain('Agendado');
    expect(eventos[1].textContent).toContain('cancelado');
    expect(eventos[1].classList.contains('cancelado')).toBeTrue();
    expect(eventos[2].textContent).toContain('concluido');
    expect(eventos[2].classList.contains('concluido')).toBeTrue();
    const cores = Array.from(eventos, evento =>
      getComputedStyle(evento.querySelector('.status-agendamento')!).color
    );
    expect(cores).toEqual(['rgb(138, 90, 0)', 'rgb(185, 28, 28)', 'rgb(21, 128, 61)']);
    fixture.destroy();
  });

  it('colore os dias por status e combina cores no mesmo dia', () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();
    http.expectOne('/api/barbearias/minhas').flush([{ id: 1, nome: 'Barbearia' }]);
    http.expectOne('/api/barbearias/minhas/1').flush({
      id: 1, nome: 'Barbearia', nickname: 'barbearia', endereco: 'Centro',
      descricao: '', horaAbertura: '09:00', horaFechamento: '19:00',
      imagens: [], fotos: [], barbeiros: [{ id: 7, nome: 'Carlos' }], servicos: []
    });
    http.expectOne(r => r.url === '/api/agenda').flush([]);
    http.expectOne(r => r.url === '/api/agenda/bloqueios').flush([]);
    http.expectOne(r => r.url === '/api/agenda/mes').flush([]);
    fixture.componentInstance.data = '2027-01-01';
    fixture.componentInstance.diasComAgendamentos = [
      { data: '2027-01-01', agendado: true, confirmado: true, concluido: false, cancelado: false },
      { data: '2027-01-02', agendado: true, confirmado: false, concluido: true, cancelado: false },
      { data: '2027-01-03', agendado: false, confirmado: false, concluido: false, cancelado: true },
      { data: '2027-01-04', agendado: true, confirmado: true, concluido: true, cancelado: false },
      { data: '2027-01-05', agendado: true, confirmado: true, concluido: false, cancelado: true },
      { data: '2027-01-06', agendado: true, confirmado: false, concluido: true, cancelado: true },
      { data: '2027-01-07', agendado: true, confirmado: true, concluido: true, cancelado: true }
    ];
    fixture.detectChanges();
    const dias: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('.dias button'));
    expect(getComputedStyle(dias[0]).backgroundColor).toBe('rgb(212, 175, 55)');
    expect(getComputedStyle(dias[1]).backgroundColor).toBe('rgb(21, 128, 61)');
    expect(getComputedStyle(dias[2]).backgroundColor).toBe('rgb(185, 28, 28)');
    const amarelo = 'rgb(212, 175, 55)';
    const verde = 'rgb(21, 128, 61)';
    const vermelho = 'rgb(185, 28, 28)';
    for (const [indice, cores] of [[3, [amarelo, verde]], [4, [amarelo, vermelho]], [5, [verde, vermelho]], [6, [amarelo, verde, vermelho]]] as const) {
      const fundo = getComputedStyle(dias[indice]).backgroundImage;
      for (const cor of cores) expect(fundo).toContain(cor);
    }
    expect(dias[6].getAttribute('aria-label')).toContain('agendado e concluído e cancelado');
    fixture.destroy();
  });

  it('sinaliza API antiga que não diferencia os status do calendário', () => {
    component.consultarAgenda();
    http.expectOne(r => r.url === '/api/agenda').flush([]);
    http.expectOne(r => r.url === '/api/agenda/bloqueios').flush([]);
    http.expectOne(r => r.url === '/api/agenda/mes').flush([{ data: component.data, agendado: true, cancelado: false }]);
    expect(component.agendaFalhou).toBeTrue();
    expect(component.mensagem).toContain('API precisa ser atualizada');
    expect(component.diasComAgendamentos).toEqual([]);
  });

  it('permite cancelar e remarcar agendamentos confirmados pelo parceiro', () => {
    const agendamento = { id: 1, clienteNome: 'Ana', clienteTelefone: '', profissionalId: 7, profissionalNome: 'Carlos', servicos: [], total: 40, duracaoMinutos: 30, dataHoraInicio: '2027-01-05T09:00:00-03:00', dataHoraFim: '2027-01-05T09:30:00-03:00', status: 'confirmado' };
    spyOn(window, 'confirm').and.returnValue(true);
    component.cancelarAgendamento(agendamento);
    http.expectOne('/api/agenda/agendamentos/1/cancelar').flush({});
    responderAgenda();
    component.iniciarRemarcacao(agendamento);
    component.dataRemarcacao = '2027-01-06';
    component.horaRemarcacao = '14:30';
    component.confirmarRemarcacao();
    const request = http.expectOne('/api/agenda/agendamentos/1/remarcar');
    expect(request.request.body).toEqual({ dataHoraInicio: '2027-01-06T14:30:00' });
    request.flush({});
    responderAgenda();
  });

  it('exibe erro de conflito ao remarcar', () => {
    const agendamento = { id: 1, clienteNome: 'Ana', clienteTelefone: '', profissionalId: 7, profissionalNome: 'Carlos', servicos: [], total: 40, duracaoMinutos: 30, dataHoraInicio: '2027-01-05T09:00:00-03:00', dataHoraFim: '2027-01-05T09:30:00-03:00', status: 'confirmado' };
    component.iniciarRemarcacao(agendamento);
    component.horaRemarcacao = '10:00';
    component.confirmarRemarcacao();
    http.expectOne('/api/agenda/agendamentos/1/remarcar').flush({ mensagem: 'Horário já ocupado.' }, { status: 409, statusText: 'Conflict' });
    expect(component.mensagem).toContain('Horário já ocupado.');
    expect(component.remarcandoAgendamento).not.toBeNull();
  });

  it('cria e remove bloqueios, atualizando a agenda', () => {
    component.inicioBloqueio = '12:00';
    component.fimBloqueio = '13:00';
    component.motivoBloqueio = 'Almoço';
    component.criarBloqueio();
    const criar = http.expectOne('/api/agenda/bloqueios');
    expect(criar.request.body).toEqual({ profissionalId: 7, dataHoraInicio: '2027-01-05T12:00:00', dataHoraFim: '2027-01-05T13:00:00', motivo: 'Almoço' });
    criar.flush({});
    responderAgenda();
    component.removerBloqueio(2);
    http.expectOne('/api/agenda/bloqueios/2').flush(null);
    responderAgenda();
  });

  it('não bloqueia horário inválido e sinaliza falha de consulta', () => {
    component.inicioBloqueio = '13:00';
    component.fimBloqueio = '12:00';
    component.criarBloqueio();
    expect(component.mensagem).toContain('posterior');
    component.consultarAgenda();
    const bloqueios = http.expectOne(r => r.url === '/api/agenda/bloqueios');
    const mes = http.expectOne(r => r.url === '/api/agenda/mes');
    http.expectOne(r => r.url === '/api/agenda').flush('Erro', { status: 500, statusText: 'Erro' });
    expect(bloqueios.cancelled).toBeTrue();
    expect(mes.cancelled).toBeTrue();
    expect(component.agendaFalhou).toBeTrue();
    expect(component.mensagem).toContain('Não foi possível');
  });

  it('bloqueia um dia inteiro até a meia-noite do dia seguinte', () => {
    component.data = '2027-01-31';
    component.diaInteiro = true;
    component.criarBloqueio();
    const request = http.expectOne('/api/agenda/bloqueios');
    expect(request.request.body.dataHoraInicio).toBe('2027-01-31T00:00:00');
    expect(request.request.body.dataHoraFim).toBe('2027-02-01T00:00:00');
    request.flush({});
    responderAgenda();
  });

  it('consulta CEP sem enviar token e salva endereço preenchido', () => {
    component.barbearia = { id: 1, nome: 'Antiga', nickname: 'antiga', endereco: 'Antigo', latitude: 0, longitude: 0 };
    component.perfil = { nome: 'Nova', nickname: 'antiga', descricao: 'Descrição', endereco: 'Antigo', horaAbertura: '09:00', horaFechamento: '19:00' };
    component.alterandoEndereco = true;
    component.endereco.cep = '01001-000';
    component.consultarCep(component.endereco.cep);
    const consulta = http.expectOne('https://viacep.com.br/ws/01001000/json/');
    expect(consulta.request.headers.has('Authorization')).toBeFalse();
    consulta.flush({ logradouro: 'Praça da Sé', bairro: 'Sé', localidade: 'São Paulo', uf: 'SP' });
    component.endereco.numero = '10';
    component.endereco.complemento = 'Sala 1';
    component.salvarPerfil();
    const atualizar = http.expectOne('/api/barbearias/1');
    expect(atualizar.request.headers.get('Authorization')).toBe('Bearer token-de-teste');
    expect(atualizar.request.body.nome).toBe('Nova');
    expect(atualizar.request.body.endereco).toBe('Praça da Sé, 10, Sala 1 - Sé, São Paulo/SP - CEP 01001-000');
    atualizar.flush(null);
    http.expectOne('/api/barbearias/minhas/1').flush({ id: 1, nome: 'Nova', nickname: 'antiga', endereco: 'Novo', descricao: 'Descrição', horaAbertura: '09:00', horaFechamento: '19:00', imagens: [], barbeiros: [], servicos: [] });
  });

  it('preenche o formulário visual com dados bloqueados para edição', async () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    Object.defineProperty(fixture.componentInstance, 'secao', { value: 'pagina' });
    fixture.detectChanges();
    http.expectOne('/api/barbearias/minhas').flush([{ id: 1, nome: 'Barbearia' }]);
    http.expectOne('/api/barbearias/minhas/1').flush({ id: 1, nome: 'Barbearia', nickname: 'barbearia', endereco: 'Antigo', descricao: 'Descrição', horaAbertura: '09:00', horaFechamento: '19:00', imagens: [], fotos: [], barbeiros: [], servicos: [] });
    fixture.detectChanges();
    const botoes: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('button'));
    botoes.find(botao => botao.textContent?.includes('Alterar endereço'))!.click();
    fixture.detectChanges();
    const cep: HTMLInputElement = fixture.nativeElement.querySelector('input[name="cep"]');
    cep.value = '01001000';
    cep.dispatchEvent(new Event('input'));
    http.expectOne('https://viacep.com.br/ws/01001000/json/').flush({ logradouro: 'Rua Exemplo', bairro: 'Centro', localidade: 'Cidade', uf: 'SP' });
    await fixture.whenStable();
    fixture.detectChanges();
    const rua: HTMLInputElement = fixture.nativeElement.querySelector('input[name="logradouro"]');
    const bairro: HTMLInputElement = fixture.nativeElement.querySelector('input[name="bairro"]');
    expect(rua.value).toBe('Rua Exemplo');
    expect(rua.readOnly).toBeTrue();
    expect(bairro.value).toBe('Centro');
    expect(bairro.readOnly).toBeTrue();
    fixture.destroy();
  });

  it('não usa consulta antiga e bloqueia CEP inexistente ou incompleto', () => {
    component.endereco.cep = '01001000';
    component.consultarCep(component.endereco.cep);
    const anterior = http.expectOne('https://viacep.com.br/ws/01001000/json/');
    component.endereco.cep = '99999999';
    component.consultarCep(component.endereco.cep);
    expect(anterior.cancelled).toBeTrue();
    http.expectOne('https://viacep.com.br/ws/99999999/json/').flush({ erro: true });
    expect(component.mensagemCep).toContain('não encontrado');
    component.consultarCep(component.endereco.cep);
    http.expectOne('https://viacep.com.br/ws/99999999/json/').flush({ logradouro: '', bairro: '', localidade: 'Cidade', uf: 'SP' });
    expect(component.mensagemCep).toContain('CEP específico');
    component.endereco.numero = '10';
    component.criarBarbearia();
    expect(component.mensagemCep).toContain('CEP válido');
    http.expectNone('/api/barbearias');
  });

  it('apresenta falha de consulta e permite repetir', () => {
    component.endereco.cep = '01001000';
    component.consultarCep(component.endereco.cep);
    http.expectOne('https://viacep.com.br/ws/01001000/json/').flush('Erro', { status: 500, statusText: 'Erro' });
    expect(component.mensagemCep).toContain('Não foi possível');
    component.consultarCep(component.endereco.cep);
    http.expectOne('https://viacep.com.br/ws/01001000/json/').flush({ logradouro: 'Rua', bairro: 'Centro', localidade: 'Cidade', uf: 'SP' });
    expect(component.endereco.logradouro).toBe('Rua');
  });

  it('exibe conflito ao remover barbeiro com agendamento', () => {
    component.barbearia = { id: 1, nome: 'Nome', nickname: 'nome', endereco: 'Rua', latitude: 0, longitude: 0 };
    spyOn(window, 'confirm').and.returnValue(true);
    component.removerBarbeiro(7, 'Carlos');
    http.expectOne('/api/barbearias/1/profissionais/7').flush({ mensagem: 'O barbeiro possui agendamentos confirmados.' }, { status: 409, statusText: 'Conflict' });
    expect(component.mensagem).toContain('agendamentos confirmados');
    expect(component.salvandoProfissional).toBeFalse();
  });

  it('edita o nome do barbeiro e atualiza o painel', () => {
    component.barbearia = { id: 1, nome: 'Nome', nickname: 'nome', endereco: 'Rua', latitude: 0, longitude: 0 };
    component.iniciarEdicao(7, 'Carlos');
    component.nomeEditado = ' Carlos Silva ';
    component.salvarBarbeiro();
    const request = http.expectOne('/api/barbearias/1/profissionais/7');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ nome: 'Carlos Silva' });
    request.flush({ id: 7, nome: 'Carlos Silva' });
    http.expectOne('/api/barbearias/minhas/1').flush({ id: 1, nome: 'Nome', nickname: 'nome', endereco: 'Rua', descricao: 'Descrição', horaAbertura: '09:00', horaFechamento: '19:00', imagens: [], barbeiros: [{ id: 7, nome: 'Carlos Silva' }], servicos: [] });
    expect(component.detalhe!.barbeiros[0].nome).toBe('Carlos Silva');
  });

  it('mantém o endereço existente ao salvar o perfil sem alterá-lo', () => {
    component.barbearia = { id: 1, nome: 'Nome', nickname: 'nome', endereco: 'Endereço anterior', latitude: 0, longitude: 0 };
    component.perfil = { nome: 'Novo nome', nickname: 'nome', endereco: 'Endereço anterior', descricao: 'Descrição', horaAbertura: '09:00', horaFechamento: '19:00' };
    component.salvarPerfil();
    const request = http.expectOne('/api/barbearias/1');
    expect(request.request.body.endereco).toBe('Endereço anterior');
    request.flush(null);
    http.expectOne('/api/barbearias/minhas/1').flush({ id: 1, nome: 'Novo nome', nickname: 'nome', endereco: 'Endereço anterior', descricao: 'Descrição', horaAbertura: '09:00', horaFechamento: '19:00', imagens: [], barbeiros: [], servicos: [] });
  });

  it('não exibe cadastro ao falhar a consulta e permite editar anúncio indisponível após tentar novamente', () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    Object.defineProperty(fixture.componentInstance, 'secao', { value: 'barbeiros' });
    fixture.detectChanges();
    http.expectOne('/api/barbearias/minhas').flush('Erro', { status: 502, statusText: 'Bad Gateway' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Não foi possível carregar sua barbearia');
    expect(fixture.nativeElement.textContent).not.toContain('Cadastre sua barbearia');

    const botoes: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('button'));
    botoes.find(botao => botao.textContent?.includes('Tentar novamente'))!.click();
    http.expectOne('/api/barbearias/minhas').flush([{ id: 1, nome: 'Barbearia', adsStatus: false }]);
    http.expectOne('/api/barbearias/minhas/1').flush({
      id: 1, nome: 'Barbearia', nickname: 'barbearia', endereco: 'Centro',
      descricao: '', horaAbertura: '09:00', horaFechamento: '19:00', adsStatus: false,
      imagens: [], barbeiros: [{ id: 7, nome: 'Carlos', ativo: true }], servicos: []
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Seu anúncio ainda não está disponível');
    expect(fixture.nativeElement.textContent).toContain('Carlos');
    const editar: HTMLButtonElement = Array.from<HTMLButtonElement>(fixture.nativeElement.querySelectorAll('button'))
      .find(botao => botao.textContent?.trim() === 'Editar')!;
    editar.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('input[name="nomeEditado"]')).not.toBeNull();
    fixture.destroy();
  });

  it('distingue sessão expirada de barbearia inexistente', () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();
    http.expectOne('/api/barbearias/minhas').flush(null, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Sua sessão expirou');
    expect(fixture.nativeElement.textContent).not.toContain('Cadastre sua barbearia');
    fixture.destroy();
  });

  it('informa falha ao carregar detalhes da própria barbearia e permite tentar novamente', () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();
    http.expectOne('/api/barbearias/minhas').flush([{ id: 1, nome: 'Barbearia' }]);
    http.expectOne('/api/barbearias/minhas/1').flush(null, { status: 500, statusText: 'Erro' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Não foi possível carregar os dados da barbearia');
    expect(fixture.nativeElement.textContent).not.toContain('Cadastre sua barbearia');
    const botao: HTMLButtonElement = Array.from<HTMLButtonElement>(fixture.nativeElement.querySelectorAll('button'))
      .find(item => item.textContent?.includes('Tentar novamente'))!;
    botao.click();
    http.expectOne('/api/barbearias/minhas').flush([]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('cadastro de novas barbearias está temporariamente indisponível');
    fixture.destroy();
  });

  it('informa que o cadastro está indisponível quando não há barbearia', () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();
    http.expectOne('/api/barbearias/minhas').flush([]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('cadastro de novas barbearias está temporariamente indisponível');
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
    fixture.destroy();
  });

  it('abre a confirmação do endereço pendente na página do parceiro', () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    Object.defineProperty(fixture.componentInstance, 'secao', { value: 'pagina' });
    fixture.detectChanges();
    http.expectOne('/api/barbearias/minhas').flush([{ id: 1, nome: 'Barbearia' }]);
    http.expectOne('/api/barbearias/minhas/1').flush({
      id: 1, nome: 'Barbearia', nickname: 'barbearia', endereco: 'Endereço anterior',
      enderecoValidado: false, adsStatus: false, descricao: 'Descrição',
      horaAbertura: '09:00', horaFechamento: '19:00', imagens: [], fotos: [], barbeiros: [], servicos: []
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Confirme o CEP e o número abaixo');
    expect(fixture.nativeElement.querySelector('input[name="cep"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('input[name="numero"]')).not.toBeNull();
    fixture.destroy();
  });

  it('separa pacotes e permite editar ou remover com mensagens de conflito', () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    Object.defineProperty(fixture.componentInstance, 'secao', { value: 'pacotes' });
    fixture.detectChanges();
    const servico = { id: 2, barbeariaId: 1, nome: 'Corte', preco: 40, duracaoMinutos: 30, ativo: true, ehPacote: false, servicoIds: [] };
    const pacote = { id: 3, barbeariaId: 1, nome: 'Combo', preco: 60, duracaoMinutos: 60, ativo: true, ehPacote: true, servicoIds: [2] };
    const detalhe = { id: 1, nome: 'Barbearia', nickname: 'barbearia', endereco: 'Centro', descricao: '', horaAbertura: '09:00', horaFechamento: '19:00', imagens: [], barbeiros: [], servicos: [servico, pacote] };
    http.expectOne('/api/barbearias/minhas').flush([{ id: 1, nome: 'Barbearia' }]);
    http.expectOne('/api/barbearias/minhas/1').flush(detalhe);
    fixture.detectChanges();
    expect(fixture.componentInstance.itensCatalogo.map(s => s.nome)).toEqual(['Combo']);
    const editar = Array.from<HTMLButtonElement>(fixture.nativeElement.querySelectorAll('button'))
      .find(botao => botao.textContent?.trim() === 'Editar')!;
    editar.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.novoServico.servicoIds).toEqual([2]);
    fixture.componentInstance.novoServico.nome = 'Combo novo';
    fixture.componentInstance.adicionarServico();
    const atualizar = http.expectOne('/api/barbearias/1/servicos/3');
    expect(atualizar.request.method).toBe('PUT');
    expect(atualizar.request.body.nome).toBe('Combo novo');
    expect(atualizar.request.body.servicoIds).toEqual([2]);
    atualizar.flush(pacote);
    http.expectOne('/api/barbearias/minhas/1').flush(detalhe);
    spyOn(window, 'confirm').and.returnValue(true);
    fixture.componentInstance.removerServico(pacote);
    const remover = http.expectOne('/api/barbearias/1/servicos/3');
    expect(remover.request.method).toBe('DELETE');
    remover.flush({ mensagem: 'Não é possível remover.' }, { status: 409, statusText: 'Conflict' });
    expect(fixture.componentInstance.mensagem).toBe('Não é possível remover.');
    fixture.destroy();
  });
});
