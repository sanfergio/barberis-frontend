import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, ChangeDetectionStrategy } from '@angular/core';
import { HeaderComponent } from '../../components/header/header.component'; 
import { BackButtonComponent } from '../../components/back-button/back-button.component';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { BarbershopApiService } from '../../core/api/barbershop-api.service';
import { Agendamento, BarbeariaResumo } from '../../core/models/models';

@Component({
    selector: 'app-explore',
    imports: [FormsModule, RouterLink, HeaderComponent, BackButtonComponent],
    templateUrl: './explore.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './explore.component.css'
})
export class ExploreComponent implements OnInit {
  private readonly api = inject(BarbershopApiService);
  private readonly auth = inject(AuthService);

  latitude: number | null = null;
  longitude: number | null = null;
  raioKm = 10;
  termo = '';
  filtroAberto = false;
  barbearias: BarbeariaResumo[] = [];
  meusAgendamentos: Agendamento[] = [];
  remarcando: Agendamento | null = null;
  data = '';
  horarios: string[] = [];
  horarioSelecionado: string | null = null;
  carregando = false;
  mensagem = '';

  ngOnInit(): void {
    this.buscar();
    this.localizar();
    if (this.clienteLogado) {
      this.carregarMeusAgendamentos();
    }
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
    if (!navigator.geolocation) {
      this.mensagem = 'Seu navegador não informa a localização. Mostrando todas as barbearias.';
      this.buscar();
      return;
    }
    navigator.geolocation.getCurrentPosition(
      posicao => {
        this.latitude = posicao.coords.latitude;
        this.longitude = posicao.coords.longitude;
        this.mensagem = '';
        this.buscar();
      },
      () => {
        this.latitude = null;
        this.longitude = null;
        this.mensagem = 'Localização não permitida. Mostrando todas as barbearias.';
        this.buscar();
      }
    );
  }

  buscar(): void {
    this.carregando = true;
    this.api.buscarBarbearias(this.latitude, this.longitude, this.raioKm).subscribe({
      next: barbearias => {
        this.barbearias = barbearias;
        this.carregando = false;
      },
      error: () => this.falhar('Não foi possível buscar barbearias.')
    });
  }

  carregarMeusAgendamentos(): void {
    this.api.meusAgendamentos().subscribe({
      next: agendamentos => this.meusAgendamentos = agendamentos,
      error: () => this.mensagem = 'Não foi possível buscar seus agendamentos.'
    });
  }

  cancelarAgendamento(agendamento: Agendamento): void {
    this.carregando = true;
    this.api.cancelarAgendamento(agendamento.id, this.telefone()).subscribe({
      next: () => {
        this.meusAgendamentos = this.meusAgendamentos.filter(a => a.id !== agendamento.id);
        this.carregando = false;
        this.mensagem = 'Agendamento cancelado.';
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
    if (!this.remarcando || !this.data) {
      return;
    }
    this.carregando = true;
    this.api.horariosDisponiveis(this.remarcando.profissionalId, this.data, this.remarcando.servicos.map(s => s.servicoId)).subscribe({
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
        this.mensagem = `Agendamento remarcado para ${this.data} às ${hora}.`;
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
      this.mensagem = 'Esse horário acabou de ser ocupado. Escolha outro.';
      this.carregarHorarios();
      return;
    }
    this.falhar('Não foi possível remarcar o agendamento.');
  }

  private falhar(mensagem: string): void {
    this.carregando = false;
    this.mensagem = mensagem;
  }
}
