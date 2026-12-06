import { Component, OnInit, inject, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HeaderComponent } from '../../components/header/header.component';
import { BarbershopApiService } from '../../core/api/barbershop-api.service';
import { Agendamento, Barbearia, BarbeariaDetalhe, BarbeariaPerfilRequest, ServicoRequest } from '../../core/models/models';

@Component({
    selector: 'app-dashboard',
    imports: [FormsModule, RouterLink, HeaderComponent],
    templateUrl: './dashboard.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit {
  private readonly api = inject(BarbershopApiService);

  barbearia: Barbearia | null = null;
  detalhe: BarbeariaDetalhe | null = null;
  carregando = false;
  mensagem = '';

  nova = { nome: '', nickname: '', endereco: '', latitude: -22.9069, longitude: -43.1094 };
  novoBarbeiro = '';
  novoServico: ServicoRequest = { nome: '', preco: 0, duracaoMinutos: 30, ativo: true, ehPacote: false, servicoIds: [] };
  perfil: BarbeariaPerfilRequest = { nickname: '', descricao: '', endereco: '', horaAbertura: '09:00', horaFechamento: '19:00' };
  novaImagem = '';

  profissionalId: number | null = null;
  data = new Date().toISOString().slice(0, 10);
  agendamentos: Agendamento[] = [];

  ngOnInit(): void {
    this.carregando = true;
    this.api.minhasBarbearias().subscribe({
      next: lista => {
        this.carregando = false;
        if (lista.length > 0) {
          this.barbearia = lista[0];
          this.carregarDetalhe();
        }
      },
      error: () => this.falhar('Não foi possível carregar sua barbearia.')
    });
  }

  criarBarbearia(): void {
    this.carregando = true;
    this.api.criarBarbearia(this.nova).subscribe({
      next: barbearia => {
        this.barbearia = barbearia;
        this.carregando = false;
        this.carregarDetalhe();
      },
      error: () => this.falhar('Não foi possível criar a barbearia.')
    });
  }

  adicionarBarbeiro(): void {
    if (!this.barbearia || !this.novoBarbeiro.trim()) {
      return;
    }
    this.api.adicionarProfissional(this.barbearia.id, { nome: this.novoBarbeiro.trim() }).subscribe({
      next: () => {
        this.novoBarbeiro = '';
        this.mensagem = 'Barbeiro adicionado.';
        this.carregarDetalhe();
      },
      error: () => this.falhar('Não foi possível adicionar o barbeiro.')
    });
  }

  adicionarServico(): void {
    if (!this.barbearia || !this.novoServico.nome.trim()) {
      return;
    }
    if (this.novoServico.ehPacote && this.novoServico.servicoIds.length === 0) {
      return;
    }
    const request: ServicoRequest = { ...this.novoServico, nome: this.novoServico.nome.trim() };
    this.api.criarServico(this.barbearia.id, request).subscribe({
      next: () => {
        this.novoServico = { nome: '', preco: 0, duracaoMinutos: 30, ativo: true, ehPacote: false, servicoIds: [] };
        this.mensagem = 'Serviço adicionado.';
        this.carregarDetalhe();
      },
      error: () => this.falhar('Não foi possível adicionar o serviço.')
    });
  }

  salvarPerfil(): void {
    if (!this.barbearia) {
      return;
    }
    this.api.atualizarPerfil(this.barbearia.id, this.perfil).subscribe({
      next: () => {
        this.mensagem = 'Perfil atualizado.';
        this.carregarDetalhe();
      },
      error: () => this.falhar('Não foi possível salvar o perfil.')
    });
  }

  adicionarImagem(): void {
    if (!this.barbearia || !this.novaImagem.trim()) {
      return;
    }
    const ordem = (this.detalhe?.imagens.length ?? 0) + 1;
    this.api.adicionarImagem(this.barbearia.id, { url: this.novaImagem.trim(), ordem }).subscribe({
      next: () => {
        this.novaImagem = '';
        this.mensagem = 'Imagem adicionada.';
        this.carregarDetalhe();
      },
      error: () => this.falhar('Não foi possível adicionar a imagem.')
    });
  }

  nomesServicos(agendamento: Agendamento): string {
    return agendamento.servicos.map(s => s.nome).join(', ');
  }

  consultarAgenda(): void {
    if (this.profissionalId === null || !this.data) {
      return;
    }
    this.carregando = true;
    this.api.agenda(this.profissionalId, this.data).subscribe({
      next: agendamentos => {
        this.agendamentos = agendamentos;
        this.carregando = false;
      },
      error: () => this.falhar('Não foi possível carregar a agenda.')
    });
  }

  private carregarDetalhe(): void {
    if (!this.barbearia) {
      return;
    }
    this.api.detalhar(this.barbearia.id).subscribe({
      next: detalhe => {
        this.detalhe = detalhe;
        this.perfil = {
          nickname: detalhe.nickname,
          descricao: detalhe.descricao,
          endereco: detalhe.endereco,
          horaAbertura: detalhe.horaAbertura,
          horaFechamento: detalhe.horaFechamento
        };
        this.carregando = false;
      },
      error: () => this.falhar('Não foi possível carregar os dados da barbearia.')
    });
  }

  private falhar(mensagem: string): void {
    this.carregando = false;
    this.mensagem = mensagem;
  }
}
