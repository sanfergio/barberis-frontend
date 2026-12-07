import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, OnDestroy, inject, ChangeDetectionStrategy } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { HeaderComponent } from '../../components/header/header.component';
import { BackButtonComponent } from '../../components/back-button/back-button.component';
import { ModalComponent } from '../../components/modal/modal.component';
import { AuthService } from '../../core/auth/auth.service';
import { BarbershopApiService } from '../../core/api/barbershop-api.service';
import { Avaliacao, BarbeariaDetalhe, VERSAO_TERMOS_USO } from '../../core/models/models';

@Component({
    selector: 'app-barbershop',
    imports: [DatePipe, FormsModule, RouterLink, HeaderComponent, BackButtonComponent, ModalComponent],
    templateUrl: './barbershop.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './barbershop.component.css'
})
export class BarbershopComponent implements OnInit, OnDestroy {
  private readonly api = inject(BarbershopApiService);
  private readonly auth = inject(AuthService);
  private readonly rota = inject(ActivatedRoute);
  private readonly sanitizer = inject(DomSanitizer);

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
  alertaAberto = false;
  alertaSucesso = false;
  mostrarTodasFotos = false;
  mapaEmbed: SafeResourceUrl | null = null;
  fotoAtual = 1;
  avaliacoes: Avaliacao[] = [];
  nota = 0;
  profissionalAvaliacaoId: number | null = null;
  comentario = '';
  enviandoAvaliacao = false;
  carregandoAvaliacoes = false;
  erroAvaliacoes = false;
  mensagemAvaliacao = '';
  readonly previa = this.rota.snapshot.data['previa'] === true;
  private consultaHorarios?: Subscription;
  entrandoNoCheckout = false;
  modoCadastroCheckout = false;
  nomeCheckout = '';
  emailCheckout = '';
  telefoneCheckout = '';
  codigoEnviado = false;
  codigoCheckout = '';
  aceitouTermosCheckout = false;

  ngOnInit(): void {
    this.carregando = true;
    const consulta = this.previa
      ? this.api.detalharMinha(Number(this.rota.snapshot.paramMap.get('id')))
      : this.api.detalharPorNickname(this.rota.snapshot.paramMap.get('nickname') ?? '');
    consulta.subscribe({
      next: barbearia => {
        this.barbearia = barbearia;
        this.mapaEmbed = this.sanitizer.bypassSecurityTrustResourceUrl(`https://www.google.com/maps?q=${encodeURIComponent(barbearia.endereco)}&output=embed`);
        this.carregando = false;
        if (!this.previa || barbearia.adsStatus) this.carregarAvaliacoes();
      },
      error: (erro: unknown) => this.falhar(
        erro instanceof HttpErrorResponse && erro.status === 404
          ? 'Esta barbearia não foi encontrada ou seu anúncio ainda não está disponível.'
          : 'Não foi possível carregar a barbearia. Tente novamente.'
      )
    });
  }

  ngOnDestroy(): void {
    this.consultaHorarios?.unsubscribe();
  }

  get clienteLogado(): boolean {
    return this.auth.sessao()?.papel === 'Cliente';
  }

  get modoLeitura(): boolean {
    return this.auth.sessao()?.papel === 'Barbeiro';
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

  get usuarioLogado(): boolean {
    return this.auth.sessao() !== null;
  }

  get mediaAvaliacoes(): string {
    const media = this.avaliacoes.reduce((total, item) => total + item.nota, 0) / this.avaliacoes.length;
    return media.toFixed(1).replace('.', ',');
  }

  atualizarFotoAtual(galeria: HTMLElement): void {
    const total = this.barbearia?.imagens.length ?? 0;
    const deslocamento = galeria.scrollWidth - galeria.clientWidth;
    this.fotoAtual = deslocamento > 0 ? Math.max(1, Math.min(total, Math.round(galeria.scrollLeft / deslocamento * (total - 1)) + 1)) : 1;
  }

  carregarAvaliacoes(): void {
    if (!this.barbearia) return;
    this.carregandoAvaliacoes = true;
    this.erroAvaliacoes = false;
    this.api.avaliacoes(this.barbearia.id).subscribe({
      next: avaliacoes => {
        this.avaliacoes = avaliacoes;
        this.carregandoAvaliacoes = false;
      },
      error: () => {
        this.carregandoAvaliacoes = false;
        this.erroAvaliacoes = true;
      }
    });
  }

  avaliar(): void {
    if (!this.barbearia || !this.clienteLogado || this.enviandoAvaliacao) return;
    if (!this.profissionalAvaliacaoId || this.nota < 1 || this.nota > 5 || !this.comentario.trim()) {
      this.mensagemAvaliacao = 'Escolha o barbeiro, de 1 a 5 estrelas e escreva um comentário.';
      return;
    }
    this.enviandoAvaliacao = true;
    this.mensagemAvaliacao = '';
    this.api.avaliar(this.barbearia.id, this.profissionalAvaliacaoId, this.nota, this.comentario.trim()).subscribe({
      next: avaliacao => {
        this.avaliacoes = [avaliacao, ...this.avaliacoes];
        this.nota = 0;
        this.profissionalAvaliacaoId = null;
        this.comentario = '';
        this.enviandoAvaliacao = false;
        this.mensagemAvaliacao = 'Avaliação enviada.';
      },
      error: (erro: unknown) => {
        this.enviandoAvaliacao = false;
        this.mensagemAvaliacao = erro instanceof HttpErrorResponse && erro.status === 401
          ? 'Sua sessão expirou. Entre novamente para avaliar.'
          : 'Não foi possível enviar sua avaliação. Tente novamente.';
      }
    });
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
    if (this.modoLeitura) return;
    if (this.profissionalId === id) return;
    this.profissionalId = id;
    this.servicoIds = [];
    this.data = '';
    this.aoAlterarBusca();
  }

  alternarServico(id: number): void {
    if (this.modoLeitura || this.profissionalId === null || this.servicoIncluidoEmPacote(id)) return;
    const selecionado = this.servicoIds.includes(id);
    const servico = this.servicosAtivos.find(s => s.id === id);
    if (!servico) return;
    this.servicoIds = selecionado
      ? this.servicoIds.filter(s => s !== id)
      : [...this.servicoIds.filter(s => !servico.ehPacote || !servico.servicoIds.includes(s)), id];
    if (this.servicoIds.length === 0) this.data = '';
    this.aoAlterarBusca();
  }

  servicoIncluidoEmPacote(id: number): boolean {
    return this.pacotesAtivos.some(p => this.servicoIds.includes(p.id) && p.servicoIds.includes(id));
  }

  escolherDia(dia: string): void {
    if (this.modoLeitura || this.profissionalId === null || this.servicoIds.length === 0) return;
    this.data = dia;
    this.aoAlterarBusca();
  }

  aoAlterarBusca(): void {
    this.consultaHorarios?.unsubscribe();
    this.carregando = false;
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
    if (this.modoLeitura || !this.podeAgendar) return;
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
        this.avisar(`Agendamento confirmado para ${this.data} às ${hora}.`, true);
      },
      error: (erro: unknown) => this.tratarErroAgendamento(erro)
    });
  }

  enviarAutenticacao(): void {
    if (this.modoLeitura) return;
    if (this.modoCadastroCheckout && !this.aceitouTermosCheckout) {
      this.mensagem = 'Leia e aceite os termos de uso para continuar.';
      return;
    }
    if (!this.codigoEnviado) {
      this.solicitarCodigoCheckout();
      return;
    }

    this.carregando = true;
    this.mensagem = '';
    const acao = this.modoCadastroCheckout
      ? this.auth.cadastro('Cliente', { nome: this.nomeCheckout, email: this.emailCheckout, telefone: this.telefoneCheckout, codigo: this.codigoCheckout, versaoTermos: VERSAO_TERMOS_USO })
      : this.auth.login('Cliente', { email: this.emailCheckout, codigo: this.codigoCheckout });

    acao.subscribe({
      next: () => {
        this.carregando = false;
        this.entrandoNoCheckout = false;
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

  escolherModoCheckout(cadastro: boolean): void {
    if (this.modoCadastroCheckout !== cadastro) {
      this.modoCadastroCheckout = cadastro;
      this.trocarEmailCheckout();
    }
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
    this.consultaHorarios = this.api.horariosDisponiveis(this.profissionalId!, this.data, this.servicoIds).subscribe({
      next: horarios => {
        this.horarios = horarios;
        this.carregando = false;
        if (horarios.length === 0) {
          if (!this.mensagem) this.mensagem = 'Nenhum horário livre nesta data.';
        }
      },
      error: () => {
        this.carregando = false;
        this.mensagem = 'Não foi possível carregar os horários.';
      }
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

  private avisar(mensagem: string, sucesso = false): void {
    this.mensagem = mensagem;
    this.alertaSucesso = sucesso;
    this.alertaAberto = true;
  }
}
