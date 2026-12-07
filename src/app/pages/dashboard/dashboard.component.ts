import { Component, OnInit, OnDestroy, inject, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { NgTemplateOutlet } from '@angular/common';
import { ActivatedRoute, RouterLink, RouterLinkActive } from '@angular/router';
import { forkJoin, Subscription } from 'rxjs';
import { HeaderComponent } from '../../components/header/header.component';
import { BarbershopApiService } from '../../core/api/barbershop-api.service';
import { ViaCepService } from '../../core/api/viacep.service';
import { Agendamento, Barbearia, BarbeariaDetalhe, BarbeariaPerfilRequest, Bloqueio, DiaAgenda, Servico, ServicoRequest } from '../../core/models/models';

@Component({
    selector: 'app-dashboard',
    imports: [FormsModule, HeaderComponent, RouterLink, RouterLinkActive, NgTemplateOutlet],
    templateUrl: './dashboard.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit, OnDestroy {
  private readonly api = inject(BarbershopApiService);
  private readonly viaCep = inject(ViaCepService);
  readonly secao = inject(ActivatedRoute).snapshot.data['secao'] ?? 'agenda';

  barbearia: Barbearia | null = null;
  detalhe: BarbeariaDetalhe | null = null;
  carregando = false;
  mensagem = '';
  mensagemSucesso = false;
  erroCarregamento = '';

  nova = { nome: '', nickname: '', endereco: '' };
  novoBarbeiro = '';
  barbeiroEditandoId: number | null = null;
  nomeEditado = '';
  salvandoProfissional = false;
  novoServico: ServicoRequest = { nome: '', preco: 0, duracaoMinutos: 30, ativo: true, ehPacote: false, servicoIds: [] };
  servicoEditandoId: number | null = null;
  salvandoServico = false;
  perfil: BarbeariaPerfilRequest = { nome: '', nickname: '', descricao: '', endereco: '', horaAbertura: '09:00', horaFechamento: '19:00' };
  novaImagem: File | null = null;
  salvandoImagem = false;
  alterandoEndereco = false;
  endereco = { cep: '', logradouro: '', bairro: '', cidade: '', uf: '', numero: '', complemento: '' };
  cepValidado = '';
  consultandoCep = false;
  mensagemCep = '';
  private consultaCep?: Subscription;

  profissionalId: number | null = null;
  data = this.formatarData(new Date());
  visualizacaoAgenda: 'dia' | 'semana' = 'dia';
  agendamentos: Agendamento[] = [];
  bloqueios: Bloqueio[] = [];
  diasComAgendamentos: DiaAgenda[] = [];
  carregandoAgenda = false;
  agendaFalhou = false;
  salvandoBloqueio = false;
  alterandoAgendamento = false;
  remarcandoAgendamento: Agendamento | null = null;
  dataRemarcacao = '';
  horaRemarcacao = '';
  inicioBloqueio = '09:00';
  fimBloqueio = '10:00';
  diaInteiro = false;
  motivoBloqueio = '';
  private consultaAgenda?: Subscription;

  ngOnInit(): void {
    this.novoServico.ehPacote = this.secao === 'pacotes';
    this.carregarBarbearia();
  }

  carregarBarbearia(): void {
    this.carregando = true;
    this.erroCarregamento = '';
    this.api.minhasBarbearias().subscribe({
      next: lista => {
        if (lista.length > 0) {
          this.barbearia = lista[0];
          this.carregarDetalhe();
        } else {
          this.barbearia = null;
          this.detalhe = null;
          this.carregando = false;
        }
      },
      error: (erro: unknown) => this.falharCarregamento(erro, 'Não foi possível carregar sua barbearia. Verifique a conexão com a API e tente novamente.')
    });
  }

  ngOnDestroy(): void {
    this.consultaAgenda?.unsubscribe();
    this.consultaCep?.unsubscribe();
  }

  criarBarbearia(): void {
    const endereco = this.enderecoCompleto();
    if (!endereco) {
      return;
    }
    this.carregando = true;
    this.api.criarBarbearia({ ...this.nova, endereco, cep: this.endereco.cep, numero: this.endereco.numero, complemento: this.endereco.complemento }).subscribe({
      next: barbearia => {
        this.barbearia = barbearia;
        this.carregando = false;
        this.carregarDetalhe();
      },
      error: (erro: unknown) => this.falhar(this.mensagemDaApi(erro, 'Não foi possível criar a barbearia.'))
    });
  }

  iniciarEdicao(id: number, nome: string): void {
    this.barbeiroEditandoId = id;
    this.nomeEditado = nome;
    this.mensagem = '';
  }

  salvarBarbeiro(): void {
    if (!this.barbearia || this.barbeiroEditandoId === null || !this.nomeEditado.trim()) {
      this.mensagem = 'Informe o nome do barbeiro.';
      return;
    }
    this.salvandoProfissional = true;
    this.api.atualizarProfissional(this.barbearia.id, this.barbeiroEditandoId, { nome: this.nomeEditado.trim() }).subscribe({
      next: () => {
        this.salvandoProfissional = false;
        this.barbeiroEditandoId = null;
        this.informarSucesso('Barbeiro atualizado.');
        this.carregarDetalhe();
      },
      error: (erro: unknown) => this.falharProfissional(erro, 'Não foi possível atualizar o barbeiro.')
    });
  }

  removerBarbeiro(id: number, nome: string): void {
    if (!this.barbearia || !window.confirm(`Remover ${nome} da barbearia?`)) {
      return;
    }
    this.salvandoProfissional = true;
    this.api.removerProfissional(this.barbearia.id, id).subscribe({
      next: () => {
        this.salvandoProfissional = false;
        this.barbeiroEditandoId = null;
        this.informarSucesso('Barbeiro removido.');
        this.carregarDetalhe();
      },
      error: (erro: unknown) => this.falharProfissional(erro, 'Não foi possível remover o barbeiro.')
    });
  }

  adicionarBarbeiro(): void {
    if (!this.barbearia || !this.novoBarbeiro.trim()) {
      return;
    }
    this.api.adicionarProfissional(this.barbearia.id, { nome: this.novoBarbeiro.trim() }).subscribe({
      next: () => {
        this.novoBarbeiro = '';
        this.informarSucesso('Barbeiro adicionado.');
        this.carregarDetalhe();
      },
      error: () => this.falhar('Não foi possível adicionar o barbeiro.')
    });
  }

  get itensCatalogo(): Servico[] {
    return this.detalhe?.servicos.filter(s => s.ativo && s.ehPacote === (this.secao === 'pacotes')) ?? [];
  }

  get servicosDisponiveis(): Servico[] {
    return this.detalhe?.servicos.filter(s => s.ativo && !s.ehPacote) ?? [];
  }

  editarServico(servico: Servico): void {
    this.servicoEditandoId = servico.id;
    this.novoServico = { nome: servico.nome, preco: servico.preco, duracaoMinutos: servico.duracaoMinutos, ativo: servico.ativo, ehPacote: servico.ehPacote, servicoIds: [...servico.servicoIds] };
    this.mensagem = '';
  }

  cancelarEdicaoServico(): void {
    this.servicoEditandoId = null;
    this.novoServico = { nome: '', preco: 0, duracaoMinutos: 30, ativo: true, ehPacote: this.secao === 'pacotes', servicoIds: [] };
  }

  adicionarServico(): void {
    if (!this.barbearia) {
      return;
    }
    if (!this.novoServico.nome.trim() || !Number.isFinite(this.novoServico.preco) || this.novoServico.preco < 0.01 || this.novoServico.preco > 9999
      || !Number.isInteger(this.novoServico.duracaoMinutos) || this.novoServico.duracaoMinutos < 10 || this.novoServico.duracaoMinutos > 480) {
      this.mensagem = 'Informe nome, preço válido e duração entre 10 e 480 minutos.';
      return;
    }
    if (this.novoServico.ehPacote && this.novoServico.servicoIds.length === 0) {
      this.mensagem = 'Selecione ao menos um serviço para o pacote.';
      return;
    }
    const request: ServicoRequest = { ...this.novoServico, nome: this.novoServico.nome.trim() };
    const acao = this.servicoEditandoId === null
      ? this.api.criarServico(this.barbearia.id, request)
      : this.api.atualizarServico(this.barbearia.id, this.servicoEditandoId, request);
    this.salvandoServico = true;
    acao.subscribe({
      next: () => {
        this.salvandoServico = false;
        this.informarSucesso(this.servicoEditandoId === null ? 'Item adicionado.' : 'Item atualizado.');
        this.cancelarEdicaoServico();
        this.carregarDetalhe();
      },
      error: (erro: unknown) => {
        this.salvandoServico = false;
        this.falhar(this.mensagemDaApi(erro, 'Não foi possível salvar o item.'));
      }
    });
  }

  removerServico(servico: Servico): void {
    if (!this.barbearia || !window.confirm(`Remover ${servico.nome}?`)) {
      return;
    }
    this.salvandoServico = true;
    this.api.removerServico(this.barbearia.id, servico.id).subscribe({
      next: () => {
        this.salvandoServico = false;
        if (this.servicoEditandoId === servico.id) this.cancelarEdicaoServico();
        this.informarSucesso('Item removido.');
        this.carregarDetalhe();
      },
      error: (erro: unknown) => {
        this.salvandoServico = false;
        this.falhar(this.mensagemDaApi(erro, 'Não foi possível remover o item.'));
      }
    });
  }

  salvarPerfil(): void {
    if (!this.barbearia) {
      return;
    }
    const endereco = this.alterandoEndereco ? this.enderecoCompleto() : this.perfil.endereco;
    if (!endereco) {
      return;
    }
    const dadosEndereco = this.alterandoEndereco
      ? { cep: this.endereco.cep, numero: this.endereco.numero, complemento: this.endereco.complemento }
      : {};
    this.api.atualizarPerfil(this.barbearia.id, { ...this.perfil, endereco, ...dadosEndereco }).subscribe({
      next: () => {
        this.informarSucesso('Perfil atualizado.');
        this.alterandoEndereco = false;
        this.limparEndereco();
        this.carregarDetalhe();
      },
      error: (erro: unknown) => this.falhar(this.mensagemDaApi(erro, 'Não foi possível salvar o perfil.'))
    });
  }

  consultarCep(valor: string): void {
    this.consultaCep?.unsubscribe();
    this.cepValidado = '';
    this.consultandoCep = false;
    this.mensagemCep = '';
    this.endereco.logradouro = '';
    this.endereco.bairro = '';
    this.endereco.cidade = '';
    this.endereco.uf = '';
    if (!/^\d{5}-?\d{3}$/.test(valor)) {
      return;
    }
    const cep = valor.replace('-', '');
    this.consultandoCep = true;
    this.consultaCep = this.viaCep.consultar(cep).subscribe({
      next: resposta => {
        this.consultandoCep = false;
        if (resposta.erro) {
          this.mensagemCep = 'CEP não encontrado.';
        } else if (!resposta.logradouro?.trim() || !resposta.bairro?.trim() || !resposta.localidade?.trim() || !resposta.uf?.trim()) {
          this.mensagemCep = 'Este CEP não informa rua ou bairro. Informe um CEP específico do endereço.';
        } else {
          this.cepValidado = cep;
          this.endereco.logradouro = resposta.logradouro;
          this.endereco.bairro = resposta.bairro;
          this.endereco.cidade = resposta.localidade;
          this.endereco.uf = resposta.uf;
        }
      },
      error: () => {
        this.consultandoCep = false;
        this.mensagemCep = 'Não foi possível consultar o CEP. Tente novamente.';
      }
    });
  }

  private enderecoCompleto(): string | null {
    const cep = this.endereco.cep.replace('-', '');
    if (!this.cepValidado || cep !== this.cepValidado || !this.endereco.numero.trim()) {
      this.mensagemCep = 'Informe um CEP válido e o número do endereço.';
      return null;
    }
    const complemento = this.endereco.complemento.trim();
    const endereco = `${this.endereco.logradouro}, ${this.endereco.numero.trim()}${complemento ? `, ${complemento}` : ''} - ${this.endereco.bairro}, ${this.endereco.cidade}/${this.endereco.uf} - CEP ${cep.slice(0, 5)}-${cep.slice(5)}`;
    if (endereco.length > 160) {
      this.mensagemCep = 'O endereço completo deve ter até 160 caracteres.';
      return null;
    }
    return endereco;
  }

  private limparEndereco(): void {
    this.consultaCep?.unsubscribe();
    this.endereco = { cep: '', logradouro: '', bairro: '', cidade: '', uf: '', numero: '', complemento: '' };
    this.cepValidado = '';
    this.consultandoCep = false;
    this.mensagemCep = '';
  }

  selecionarImagem(evento: Event): void {
    this.novaImagem = (evento.target as HTMLInputElement).files?.item(0) ?? null;
  }

  adicionarImagem(campo: HTMLInputElement): void {
    if (!this.barbearia || !this.novaImagem || this.salvandoImagem) {
      return;
    }
    this.salvandoImagem = true;
    this.api.adicionarImagem(this.barbearia.id, this.novaImagem).subscribe({
      next: () => {
        this.salvandoImagem = false;
        this.novaImagem = null;
        campo.value = '';
        this.informarSucesso('Imagem adicionada.');
        this.carregarDetalhe();
      },
      error: (erro: unknown) => {
        this.salvandoImagem = false;
        this.falhar(this.mensagemDaApi(erro, 'Não foi possível adicionar a imagem.'));
      }
    });
  }

  definirImagemPrincipal(imagemId: number): void {
    if (!this.barbearia || this.salvandoImagem) return;
    this.salvandoImagem = true;
    this.api.definirImagemPrincipal(this.barbearia.id, imagemId).subscribe({
      next: () => {
        this.salvandoImagem = false;
        this.informarSucesso('Foto de perfil atualizada.');
        this.carregarDetalhe();
      },
      error: (erro: unknown) => {
        this.salvandoImagem = false;
        this.falhar(this.mensagemDaApi(erro, 'Não foi possível atualizar a foto de perfil.'));
      }
    });
  }

  removerImagem(imagemId: number): void {
    if (!this.barbearia || this.salvandoImagem || !confirm('Remover esta foto?')) return;
    this.salvandoImagem = true;
    this.api.removerImagem(this.barbearia.id, imagemId).subscribe({
      next: () => {
        this.salvandoImagem = false;
        this.informarSucesso('Foto removida.');
        this.carregarDetalhe();
      },
      error: (erro: unknown) => {
        this.salvandoImagem = false;
        this.falhar(this.mensagemDaApi(erro, 'Não foi possível remover a foto.'));
        this.carregarDetalhe();
      }
    });
  }

  nomesServicos(agendamento: Agendamento): string {
    return agendamento.servicos.map(s => s.nome).join(', ');
  }

  cancelarAgendamento(agendamento: Agendamento): void {
    if (this.alterandoAgendamento || !window.confirm(`Cancelar o agendamento de ${agendamento.clienteNome}?`)) return;
    this.alterandoAgendamento = true;
    this.api.cancelarAgendamentoParceiro(agendamento.id).subscribe({
      next: () => {
        this.alterandoAgendamento = false;
        this.remarcandoAgendamento = null;
        this.consultarAgenda();
        this.informarSucesso('Agendamento cancelado.');
      },
      error: (erro: unknown) => {
        this.alterandoAgendamento = false;
        this.falhar(this.mensagemDaApi(erro, 'Não foi possível cancelar o agendamento.'));
      }
    });
  }

  iniciarRemarcacao(agendamento: Agendamento): void {
    this.remarcandoAgendamento = agendamento;
    this.dataRemarcacao = agendamento.dataHoraInicio.slice(0, 10);
    this.horaRemarcacao = agendamento.dataHoraInicio.slice(11, 16);
  }

  confirmarRemarcacao(): void {
    if (!this.remarcandoAgendamento || !this.dataRemarcacao || !this.horaRemarcacao || this.alterandoAgendamento) return;
    this.alterandoAgendamento = true;
    this.api.remarcarAgendamentoParceiro(this.remarcandoAgendamento.id, `${this.dataRemarcacao}T${this.horaRemarcacao}:00`).subscribe({
      next: () => {
        this.alterandoAgendamento = false;
        this.remarcandoAgendamento = null;
        this.consultarAgenda();
        this.informarSucesso('Agendamento remarcado.');
      },
      error: (erro: unknown) => {
        this.alterandoAgendamento = false;
        this.falhar(this.mensagemDaApi(erro, 'Não foi possível remarcar o agendamento.'));
      }
    });
  }

  get mesAgenda(): string {
    const [ano, mes] = this.data.split('-').map(Number);
    return new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(new Date(ano, mes - 1, 1));
  }

  get diasCalendario(): (string | null)[] {
    const [ano, mes] = this.data.split('-').map(Number);
    const primeiroDia = new Date(ano, mes - 1, 1).getDay();
    const total = new Date(ano, mes, 0).getDate();
    return [
      ...Array<null>(primeiroDia).fill(null),
      ...Array.from({ length: total }, (_, i) => this.formatarData(new Date(ano, mes - 1, i + 1)))
    ];
  }

  mudarMes(quantidade: number): void {
    const [ano, mes] = this.data.split('-').map(Number);
    this.selecionarDia(this.formatarData(new Date(ano, mes - 1 + quantidade, 1)));
  }

  selecionarDia(data: string): void {
    this.data = data;
    this.consultarAgenda();
  }

  selecionarVisualizacaoAgenda(visualizacao: 'dia' | 'semana'): void {
    this.visualizacaoAgenda = visualizacao;
    this.consultarAgenda();
  }

  get intervaloSemana(): string {
    const data = new Date(`${this.data}T12:00:00`);
    const deslocamento = (data.getDay() + 6) % 7;
    const inicio = new Date(data);
    inicio.setDate(data.getDate() - deslocamento);
    const fim = new Date(inicio);
    fim.setDate(inicio.getDate() + 6);
    return `${this.dataCurta(this.formatarData(inicio))} – ${this.dataCurta(this.formatarData(fim))}`;
  }

  dataCurta(data: string): string {
    return `${data.slice(8, 10)}/${data.slice(5, 7)}/${data.slice(0, 4)}`;
  }

  estadoDoDia(data: string): DiaAgenda | undefined {
    return this.diasComAgendamentos.find(dia => dia.data === data);
  }

  descricaoDoDia(data: string): string {
    const estado = this.estadoDoDia(data);
    const estados = [estado?.confirmado ? 'agendado' : '', estado?.concluido ? 'concluído' : '', estado?.cancelado ? 'cancelado' : ''].filter(Boolean);
    return estados.length ? `${data}: ${estados.join(' e ')}` : data;
  }

  consultarAgenda(): void {
    this.consultaAgenda?.unsubscribe();
    this.agendamentos = [];
    this.bloqueios = [];
    this.diasComAgendamentos = [];
    this.agendaFalhou = false;
    this.mensagemSucesso = false;
    this.mensagem = '';
    if (this.profissionalId === null || !this.data) {
      this.carregandoAgenda = false;
      return;
    }
    this.carregandoAgenda = true;
    const agendamentos$ = this.visualizacaoAgenda === 'semana'
      ? this.api.agendaSemana(this.profissionalId, this.data)
      : this.api.agenda(this.profissionalId, this.data);
    this.consultaAgenda = forkJoin({
      agendamentos: agendamentos$,
      bloqueios: this.visualizacaoAgenda === 'semana'
        ? this.api.bloqueiosSemana(this.profissionalId, this.data)
        : this.api.bloqueios(this.profissionalId, this.data),
      dias: this.api.agendaMes(this.profissionalId, this.data)
    }).subscribe({
      next: resultado => {
        if (resultado.dias.some(dia => typeof dia.confirmado !== 'boolean' || typeof dia.concluido !== 'boolean' || typeof dia.cancelado !== 'boolean')) {
          this.carregandoAgenda = false;
          this.agendaFalhou = true;
          this.mensagem = 'A API precisa ser atualizada para exibir os status do calendário.';
          return;
        }
        this.agendamentos = resultado.agendamentos;
        this.bloqueios = resultado.bloqueios;
        this.diasComAgendamentos = resultado.dias;
        this.carregandoAgenda = false;
      },
      error: () => {
        this.carregandoAgenda = false;
        this.agendaFalhou = true;
        this.mensagemSucesso = false;
        this.mensagem = 'Não foi possível carregar a agenda e os bloqueios.';
      }
    });
  }

  criarBloqueio(): void {
    if (this.profissionalId === null || !this.data || (!this.diaInteiro && (!this.inicioBloqueio || !this.fimBloqueio))) {
      return;
    }
    if (!this.diaInteiro && this.fimBloqueio <= this.inicioBloqueio) {
      this.mensagem = 'O fim deve ser posterior ao início.';
      return;
    }
    const [ano, mes, dia] = this.data.split('-').map(Number);
    const diaSeguinte = this.formatarData(new Date(ano, mes - 1, dia + 1));
    this.salvandoBloqueio = true;
    this.mensagem = '';
    this.api.criarBloqueio({
      profissionalId: this.profissionalId,
      dataHoraInicio: `${this.data}T${this.diaInteiro ? '00:00' : this.inicioBloqueio}:00`,
      dataHoraFim: this.diaInteiro ? `${diaSeguinte}T00:00:00` : `${this.data}T${this.fimBloqueio}:00`,
      motivo: this.motivoBloqueio.trim()
    }).subscribe({
      next: () => {
        this.salvandoBloqueio = false;
        this.motivoBloqueio = '';
        this.consultarAgenda();
        this.informarSucesso('Bloqueio adicionado.');
      },
      error: (erro: unknown) => {
        this.salvandoBloqueio = false;
        this.mensagem = erro instanceof HttpErrorResponse && erro.status === 409
          ? 'Já existe agendamento ou bloqueio nesse período.'
          : 'Não foi possível bloquear o horário.';
      }
    });
  }

  removerBloqueio(id: number): void {
    this.salvandoBloqueio = true;
    this.api.removerBloqueio(id).subscribe({
      next: () => {
        this.salvandoBloqueio = false;
        this.consultarAgenda();
        this.informarSucesso('Bloqueio removido.');
      },
      error: () => {
        this.salvandoBloqueio = false;
        this.mensagem = 'Não foi possível remover o bloqueio.';
      }
    });
  }

  private formatarData(data: Date): string {
    return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
  }

  private carregarDetalhe(): void {
    if (!this.barbearia) {
      return;
    }
    this.carregando = true;
    this.erroCarregamento = '';
    this.api.detalharMinha(this.barbearia.id).subscribe({
      next: detalhe => {
        this.detalhe = detalhe;
        if (this.secao === 'agenda' && (!this.profissionalId || !detalhe.barbeiros.some(b => b.id === this.profissionalId))) {
          this.profissionalId = detalhe.barbeiros[0]?.id ?? null;
          if (this.profissionalId !== null) this.consultarAgenda();
        }
        if (this.secao === 'pagina' && detalhe.enderecoValidado === false) {
          this.alterandoEndereco = true;
        }
        this.perfil = {
          nome: detalhe.nome,
          nickname: detalhe.nickname,
          descricao: detalhe.descricao,
          endereco: detalhe.endereco,
          horaAbertura: detalhe.horaAbertura,
          horaFechamento: detalhe.horaFechamento
        };
        this.carregando = false;
      },
      error: (erro: unknown) => this.falharCarregamento(erro, 'Não foi possível carregar os dados da barbearia. Verifique a conexão com a API e tente novamente.')
    });
  }

  private falharCarregamento(erro: unknown, mensagem: string): void {
    this.carregando = false;
    this.erroCarregamento = erro instanceof HttpErrorResponse && erro.status === 401
      ? 'Sua sessão expirou. Entre novamente na conta de parceiro.'
      : mensagem;
  }

  private falhar(mensagem: string): void {
    this.carregando = false;
    this.mensagemSucesso = false;
    this.mensagem = mensagem;
  }

  private falharProfissional(erro: unknown, mensagem: string): void {
    this.salvandoProfissional = false;
    this.mensagemSucesso = false;
    this.mensagem = this.mensagemDaApi(erro, mensagem);
  }

  private informarSucesso(mensagem: string): void {
    this.mensagemSucesso = true;
    this.mensagem = mensagem;
  }

  private mensagemDaApi(erro: unknown, mensagem: string): string {
    return erro instanceof HttpErrorResponse && typeof erro.error?.mensagem === 'string'
      ? erro.error.mensagem
      : mensagem;
  }
}
