import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HeaderComponent } from '../../components/header/header.component';
import { BackButtonComponent } from '../../components/back-button/back-button.component';
import { AuthService } from '../../core/auth/auth.service';
import { BarbershopApiService } from '../../core/api/barbershop-api.service';
import { BarbeariaDetalhe } from '../../core/models/models';

@Component({
    selector: 'app-barbershop',
    imports: [FormsModule, RouterLink, HeaderComponent, BackButtonComponent],
    templateUrl: './barbershop.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './barbershop.component.css'
})
export class BarbershopComponent implements OnInit {
  private readonly api = inject(BarbershopApiService);
  private readonly auth = inject(AuthService);
  private readonly rota = inject(ActivatedRoute);

  barbearia: BarbeariaDetalhe | null = null;
  profissionalId: number | null = null;
  servicoIds: number[] = [];
  data = '';
  deslocamento = 0;
  horarios: string[] = [];
  horarioSelecionado: string | null = null;
  carregando = false;
  confirmado = false;
  mensagem = '';
  mostrarTodasFotos = false;
  entrandoNoCheckout = false;
  modoCadastroCheckout = false;
  nomeCheckout = '';
  emailCheckout = '';
  telefoneCheckout = '';
  codigoEnviado = false;
  codigoCheckout = '';

  ngOnInit(): void {
    this.data = this.somarDias(0);
    this.carregando = true;
    this.api.detalharPorNickname(this.rota.snapshot.paramMap.get('nickname') ?? '').subscribe({
      next: barbearia => {
        this.barbearia = barbearia;
        this.carregando = false;
      },
      error: (erro: unknown) => this.falhar(
        erro instanceof HttpErrorResponse && erro.status === 404
          ? 'Esta barbearia não foi encontrada ou seu anúncio ainda não está disponível.'
          : 'Não foi possível carregar a barbearia. Tente novamente.'
      )
    });
  }

  get clienteLogado(): boolean {
    return this.auth.sessao()?.papel === 'Cliente';
  }

  get inicial(): string {
    return this.barbearia?.nome.charAt(0) ?? '';
  }

  get barbeirosAtivos() {
    return this.barbearia?.barbeiros.filter(b => b.ativo) ?? [];
  }

  get servicosAtivos() {
    return this.barbearia?.servicos.filter(s => s.ativo) ?? [];
  }

  get servicosIndividuais() {
    return this.servicosAtivos.filter(s => !s.ehPacote);
  }

  get pacotesAtivos() {
    return this.servicosAtivos.filter(s => s.ehPacote);
  }

  get rotaMaps(): string {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(this.barbearia?.endereco ?? '')}`;
  }

  irPara(secao: string): void {
    document.getElementById(secao)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  get profissionalSelecionado() {
    return this.barbeirosAtivos.find(b => b.id === this.profissionalId) ?? null;
  }

  get podeAgendar(): boolean {
    return this.profissionalId !== null && this.servicoIds.length > 0 && this.horarioSelecionado !== null;
  }

  get servicosSelecionados() {
    return this.servicosAtivos.filter(s => this.servicoIds.includes(s.id));
  }

  get valorTotal(): number {
    return this.servicosSelecionados.reduce((soma, s) => soma + s.preco, 0);
  }

  get duracaoTotal(): number {
    return this.servicosSelecionados.reduce((soma, s) => soma + s.duracaoMinutos, 0);
  }

  get dias(): string[] {
    return [0, 1, 2].map(i => this.somarDias(this.deslocamento + i));
  }

  rotuloDia(dia: string): string {
    if (dia === this.somarDias(0)) {
      return 'Hoje';
    }
    if (dia === this.somarDias(1)) {
      return 'Amanhã';
    }
    return `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;
  }

  mudarPeriodo(dias: number): void {
    this.deslocamento = Math.max(0, this.deslocamento + dias);
  }

  escolherProfissional(id: number): void {
    this.profissionalId = id;
    this.aoAlterarBusca();
  }

  alternarServico(id: number): void {
    this.servicoIds = this.servicoIds.includes(id)
      ? this.servicoIds.filter(s => s !== id)
      : [...this.servicoIds, id];
    this.aoAlterarBusca();
  }

  escolherDia(dia: string): void {
    this.data = dia;
    this.aoAlterarBusca();
  }

  aoAlterarBusca(): void {
    this.horarioSelecionado = null;
    this.horarios = [];
    this.mensagem = '';
    if (this.profissionalId !== null && this.servicoIds.length > 0 && this.data) {
      this.carregarHorarios();
    }
  }

  selecionarHorario(horario: string): void {
    this.horarioSelecionado = horario;
    this.mensagem = '';
  }

  confirmar(): void {
    if (!this.clienteLogado) {
      this.entrandoNoCheckout = true;
      return;
    }

    const sessao = this.auth.sessao();
    if (!sessao?.telefone || this.profissionalId === null || this.servicoIds.length === 0 || !this.horarioSelecionado) {
      return;
    }

    const hora = this.hora(this.horarioSelecionado);
    this.carregando = true;
    this.api.criarAgendamento({
      clienteNome: sessao.nome,
      clienteTelefone: sessao.telefone,
      profissionalId: this.profissionalId,
      servicoIds: [...this.servicoIds],
      dataHoraInicio: this.horarioSelecionado.slice(0, 19)
    }).subscribe({
      next: () => {
        this.carregando = false;
        this.confirmado = true;
        this.entrandoNoCheckout = false;
        this.mensagem = `Agendamento confirmado para ${this.data} às ${hora}.`;
      },
      error: (erro: unknown) => this.tratarErroAgendamento(erro)
    });
  }

  enviarAutenticacao(): void {
    if (!this.codigoEnviado) {
      this.solicitarCodigoCheckout();
      return;
    }

    this.carregando = true;
    this.mensagem = '';
    const acao = this.modoCadastroCheckout
      ? this.auth.cadastro('Cliente', { nome: this.nomeCheckout, email: this.emailCheckout, telefone: this.telefoneCheckout, codigo: this.codigoCheckout })
      : this.auth.login('Cliente', { email: this.emailCheckout, codigo: this.codigoCheckout });

    acao.subscribe({
      next: () => {
        this.carregando = false;
        this.confirmar();
      },
      error: (erro: unknown) => {
        this.carregando = false;
        this.mensagem = this.mensagemDeAutenticacao(erro);
      }
    });
  }

  hora(horario: string): string {
    return horario.slice(11, 16);
  }

  trocarEmailCheckout(): void {
    this.codigoEnviado = false;
    this.codigoCheckout = '';
    this.mensagem = '';
  }

  private solicitarCodigoCheckout(): void {
    this.carregando = true;
    this.mensagem = '';
    this.auth.solicitarCodigo('Cliente', this.modoCadastroCheckout ? 'cadastro' : 'login', this.emailCheckout).subscribe({
      next: () => {
        this.carregando = false;
        this.codigoEnviado = true;
      },
      error: (erro: unknown) => {
        this.carregando = false;
        this.mensagem = this.mensagemDeAutenticacao(erro);
      }
    });
  }

  private mensagemDeAutenticacao(erro: unknown): string {
    if (erro instanceof HttpErrorResponse && erro.status === 401) {
      return 'E-mail ou código inválidos.';
    }
    if (erro instanceof HttpErrorResponse && erro.error?.mensagem) {
      return erro.error.mensagem;
    }
    return 'Não foi possível entrar agora. Tente novamente.';
  }

  private somarDias(quantidade: number): string {
    const data = new Date();
    data.setDate(data.getDate() + quantidade);
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const dia = String(data.getDate()).padStart(2, '0');
    return `${data.getFullYear()}-${mes}-${dia}`;
  }

  private carregarHorarios(): void {
    this.carregando = true;
    this.api.horariosDisponiveis(this.profissionalId!, this.data, this.servicoIds).subscribe({
      next: horarios => {
        this.horarios = horarios;
        this.carregando = false;
        if (horarios.length === 0) {
          this.mensagem = 'Nenhum horário livre nesta data.';
        }
      },
      error: () => this.falhar('Não foi possível carregar os horários.')
    });
  }

  private tratarErroAgendamento(erro: unknown): void {
    if (erro instanceof HttpErrorResponse && erro.status === 409) {
      this.horarioSelecionado = null;
      this.carregando = false;
      this.mensagem = 'Esse horário acabou de ser ocupado. Escolha outro.';
      this.carregarHorarios();
      return;
    }
    if (erro instanceof HttpErrorResponse && erro.status === 400) {
      this.falhar('Dados inválidos ou horário fora do funcionamento.');
      return;
    }
    this.falhar('Não foi possível confirmar o agendamento. Tente novamente.');
  }

  private falhar(mensagem: string): void {
    this.carregando = false;
    this.mensagem = mensagem;
  }
}
