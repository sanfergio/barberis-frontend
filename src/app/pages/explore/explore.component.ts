import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, OnDestroy, inject, ChangeDetectionStrategy } from '@angular/core';
import { Subscription } from 'rxjs';
import { HeaderComponent } from '../../components/header/header.component'; 
import { BackButtonComponent } from '../../components/back-button/back-button.component';
import { ModalComponent } from '../../components/modal/modal.component';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { BarbershopApiService } from '../../core/api/barbershop-api.service';
import { Agendamento, BarbeariaResumo } from '../../core/models/models';

@Component({
    selector: 'app-explore',
    imports: [FormsModule, RouterLink, HeaderComponent, BackButtonComponent, ModalComponent],
    templateUrl: './explore.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './explore.component.css'
})
export class ExploreComponent implements OnInit, OnDestroy {
  private readonly api = inject(BarbershopApiService);
  private readonly auth = inject(AuthService);

  latitude: number | null = null;
  longitude: number | null = null;
  raioKm: number | null = 10;
  termo = '';
  filtroAberto = false;
  barbearias: BarbeariaResumo[] = [];
  meusAgendamentos: Agendamento[] = [];
  remarcando: Agendamento | null = null;
  data = '';
  horarios: string[] = [];
  horarioSelecionado: string | null = null;
  carregando = false;
  localizando = false;
  avisoSemBarbearias = false;
  mensagem = '';
  mensagemLocalizacao = '';
  mensagemSucesso = false;
  erroBusca = '';
  erroAgendamentos = '';
  mensagemHorarios = '';
  cancelamento: Agendamento | null = null;
  private consultaBusca?: Subscription;
  private avisouSemBarbearias = false;
  private destruido = false;

  ngOnInit(): void {
    this.localizar();
    if (this.clienteLogado) {
      this.carregarMeusAgendamentos();
    }
  }

  ngOnDestroy(): void {
    this.destruido = true;
    this.consultaBusca?.unsubscribe();
  }

  get clienteLogado(): boolean {
    return this.auth.sessao()?.papel === 'Cliente';
  }

  get barbeariasFiltradas(): BarbeariaResumo[] {
    const termo = this.termo.trim().toLowerCase();
    if (!termo) {
      return this.barbearias;
    }
    return this.barbearias.filter(b =>
      b.nome.toLowerCase().includes(termo) || b.endereco.toLowerCase().includes(termo)
    );
  }

  localizar(): void {
    if (this.localizando) {
      return;
    }
    this.consultaBusca?.unsubscribe();
    this.carregando = false;
    this.localizando = true;
    this.barbearias = [];
    this.erroBusca = '';
    if (!navigator.geolocation) {
      this.mensagemLocalizacao = 'Seu navegador não informa a localização. Mostrando todas as barbearias.';
      this.latitude = null;
      this.longitude = null;
      this.localizando = false;
      this.buscar();
      return;
    }
    navigator.geolocation.getCurrentPosition(
      posicao => {
        if (this.destruido) return;
        this.latitude = posicao.coords.latitude;
        this.longitude = posicao.coords.longitude;
        this.localizando = false;
        this.mensagemLocalizacao = '';
        this.buscar();
      },
      () => {
        if (this.destruido) return;
        this.latitude = null;
        this.longitude = null;
        this.localizando = false;
        this.mensagemLocalizacao = 'Não foi possível obter sua localização. Mostrando todas as barbearias, sem distância.';
        this.buscar();
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 }
    );
  }

  buscar(): void {
    if (this.localizando) {
      return;
    }
    this.consultaBusca?.unsubscribe();
    if (this.raioKm === null || !Number.isFinite(this.raioKm) || this.raioKm <= 0) {
      this.carregando = false;
      this.barbearias = [];
      this.erroBusca = 'Informe um raio maior que zero.';
      return;
    }
    this.carregando = true;
    this.barbearias = [];
    this.erroBusca = '';
    this.consultaBusca = this.api.buscarBarbearias(this.latitude, this.longitude, this.raioKm).subscribe({
      next: barbearias => {
        this.barbearias = barbearias;
        this.carregando = false;
        if (this.latitude !== null && this.longitude !== null && barbearias.length === 0 && !this.avisouSemBarbearias) {
          this.avisouSemBarbearias = true;
          this.avisoSemBarbearias = true;
        }
      },
      error: () => {
        this.barbearias = [];
        this.carregando = false;
        this.erroBusca = 'Não foi possível buscar barbearias. Tente novamente.';
      }
    });
  }

  carregarMeusAgendamentos(): void {
    this.erroAgendamentos = '';
    this.api.meusAgendamentos().subscribe({
      next: agendamentos => this.meusAgendamentos = agendamentos,
      error: () => this.erroAgendamentos = 'Não foi possível buscar seus agendamentos.'
    });
  }

  cancelarAgendamento(agendamento: Agendamento): void {
    this.cancelamento = null;
    this.carregando = true;
    this.api.cancelarAgendamento(agendamento.id, this.telefone()).subscribe({
      next: () => {
        this.meusAgendamentos = this.meusAgendamentos.filter(a => a.id !== agendamento.id);
        this.carregando = false;
        this.informarSucesso('Agendamento cancelado.');
      },
      error: () => this.falhar('Não foi possível cancelar o agendamento.')
    });
  }

  iniciarRemarcacao(agendamento: Agendamento): void {
    this.remarcando = agendamento;
    this.data = agendamento.dataHoraInicio.slice(0, 10);
    this.horarioSelecionado = null;
    this.mensagem = '';
    this.carregarHorarios();
  }

  cancelarRemarcacao(): void {
    this.remarcando = null;
    this.horarioSelecionado = null;
    this.horarios = [];
    this.mensagem = '';
  }

  carregarHorarios(): void {
    this.horarioSelecionado = null;
    this.horarios = [];
    this.mensagemHorarios = '';
    if (!this.remarcando || !this.data) {
      return;
    }
    this.carregando = true;
    this.api.horariosDisponiveis(this.remarcando.profissionalId, this.data, this.remarcando.servicos.map(s => s.servicoId)).subscribe({
      next: horarios => {
        this.horarios = horarios;
        this.carregando = false;
        if (horarios.length === 0) {
          this.mensagemHorarios = 'Nenhum horário livre nesta data.';
        }
      },
      error: () => {
        this.carregando = false;
        this.mensagemHorarios = 'Não foi possível carregar os horários.';
      }
    });
  }

  selecionarHorario(horario: string): void {
    this.horarioSelecionado = horario;
    this.mensagem = '';
  }

  confirmarRemarcacao(): void {
    if (!this.remarcando || !this.horarioSelecionado) {
      return;
    }
    const hora = this.hora(this.horarioSelecionado);
    this.carregando = true;
    this.api.remarcarAgendamento(this.remarcando.id, {
      clienteTelefone: this.telefone(),
      dataHoraInicio: this.horarioSelecionado.slice(0, 19)
    }).subscribe({
      next: () => {
        this.remarcando = null;
        this.horarios = [];
        this.horarioSelecionado = null;
        this.carregando = false;
        this.informarSucesso(`Agendamento remarcado para ${this.data} às ${hora}.`);
        this.carregarMeusAgendamentos();
      },
      error: (erro: unknown) => this.tratarErroRemarcacao(erro)
    });
  }

  hora(dataHora: string): string {
    return dataHora.slice(11, 16);
  }

  nomesServicos(agendamento: Agendamento): string {
    return agendamento.servicos.map(s => s.nome).join(', ');
  }

  private telefone(): string {
    return this.auth.sessao()?.telefone ?? '';
  }

  private tratarErroRemarcacao(erro: unknown): void {
    if (erro instanceof HttpErrorResponse && erro.status === 409) {
      this.carregando = false;
      this.carregarHorarios();
      this.mensagemHorarios = 'Esse horário acabou de ser ocupado. Escolha outro.';
      return;
    }
    this.falhar('Não foi possível remarcar o agendamento.');
  }

  private falhar(mensagem: string): void {
    this.carregando = false;
    this.mensagemSucesso = false;
    this.mensagem = mensagem;
  }

  private informarSucesso(mensagem: string): void {
    this.mensagemSucesso = true;
    this.mensagem = mensagem;
  }
}
