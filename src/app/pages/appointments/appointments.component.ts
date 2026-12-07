import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { BackButtonComponent } from '../../components/back-button/back-button.component';
import { HeaderComponent } from '../../components/header/header.component';
import { ModalComponent } from '../../components/modal/modal.component';
import { BarbershopApiService } from '../../core/api/barbershop-api.service';
import { AuthService } from '../../core/auth/auth.service';
import { Agendamento } from '../../core/models/models';

@Component({
  selector: 'app-appointments',
  imports: [FormsModule, RouterLink, HeaderComponent, BackButtonComponent, ModalComponent],
  templateUrl: './appointments.component.html',
  styleUrl: './appointments.component.css',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class AppointmentsComponent implements OnInit, OnDestroy {
  private readonly api = inject(BarbershopApiService);
  private readonly auth = inject(AuthService);

  agendamentos: Agendamento[] = [];
  remarcando: Agendamento | null = null;
  cancelamento: Agendamento | null = null;
  data = '';
  horarios: string[] = [];
  horarioSelecionado: string | null = null;
  carregando = false;
  erroAgendamentos = '';
  mensagemHorarios = '';
  mensagem = '';
  mensagemSucesso = false;
  salvandoRemarcacao = false;
  private consultaHorarios?: Subscription;

  ngOnInit(): void {
    this.carregarAgendamentos();
  }

  ngOnDestroy(): void {
    this.consultaHorarios?.unsubscribe();
  }

  carregarAgendamentos(): void {
    this.erroAgendamentos = '';
    this.carregando = true;
    this.api.meusAgendamentos().subscribe({
      next: agendamentos => {
        this.agendamentos = agendamentos;
        this.carregando = false;
      },
      error: () => {
        this.carregando = false;
        this.erroAgendamentos = 'Não foi possível buscar seus agendamentos.';
      }
    });
  }

  cancelarAgendamento(agendamento: Agendamento): void {
    this.cancelamento = null;
    this.carregando = true;
    this.api.cancelarAgendamento(agendamento.id, this.telefone()).subscribe({
      next: () => {
        this.agendamentos = this.agendamentos.filter(a => a.id !== agendamento.id);
        if (this.remarcando?.id === agendamento.id) this.cancelarRemarcacao();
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
    this.consultaHorarios?.unsubscribe();
    this.carregando = false;
    this.remarcando = null;
    this.horarioSelecionado = null;
    this.horarios = [];
    this.mensagem = '';
  }

  carregarHorarios(): void {
    this.consultaHorarios?.unsubscribe();
    this.horarioSelecionado = null;
    this.horarios = [];
    this.mensagemHorarios = '';
    if (!this.remarcando || !this.data) {
      this.carregando = false;
      return;
    }
    this.carregando = true;
    this.consultaHorarios = this.api.horariosDisponiveis(this.remarcando.profissionalId, this.data, this.remarcando.servicos.map(s => s.servicoId)).subscribe({
      next: horarios => {
        this.horarios = horarios;
        this.carregando = false;
        if (horarios.length === 0) this.mensagemHorarios = 'Nenhum horário livre nesta data.';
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
    if (!this.remarcando || !this.horarioSelecionado) return;
    const hora = this.hora(this.horarioSelecionado);
    this.carregando = true;
    this.salvandoRemarcacao = true;
    this.api.remarcarAgendamento(this.remarcando.id, {
      clienteTelefone: this.telefone(),
      dataHoraInicio: this.horarioSelecionado.slice(0, 19)
    }).subscribe({
      next: () => {
        this.salvandoRemarcacao = false;
        this.remarcando = null;
        this.horarios = [];
        this.horarioSelecionado = null;
        this.carregando = false;
        this.informarSucesso(`Agendamento remarcado para ${this.data} às ${hora}.`);
        this.carregarAgendamentos();
      },
      error: (erro: unknown) => {
        this.salvandoRemarcacao = false;
        this.tratarErroRemarcacao(erro);
      }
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
