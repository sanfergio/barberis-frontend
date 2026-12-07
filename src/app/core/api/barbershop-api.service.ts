import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { timeout } from 'rxjs';
import {
  Agendamento,
  AgendamentoRequest,
  Avaliacao,
  Barbearia,
  BarbeariaDetalhe,
  BarbeariaPerfilRequest,
  BarbeariaRequest,
  BarbeariaResumo,
  Bloqueio,
  BloqueioRequest,
  DiaAgenda,
  CancelarAgendamentoRequest,
  Profissional,
  ProfissionalRequest,
  RemarcarAgendamentoRequest,
  Servico,
  ServicoRequest
} from '../models/models';

const TEMPO_LIMITE_MS = 3000;

@Injectable({ providedIn: 'root' })
export class BarbershopApiService {
  private readonly http = inject(HttpClient);

  buscarBarbearias(latitude: number | null, longitude: number | null, raioKm: number) {
    let params = new HttpParams().set('raioKm', raioKm);
    if (latitude !== null && longitude !== null) {
      params = params.set('latitude', latitude).set('longitude', longitude);
    }
    return this.http.get<BarbeariaResumo[]>('/api/barbearias', { params }).pipe(timeout(15000));
  }

  detalhar(id: number) {
    return this.http.get<BarbeariaDetalhe>(`/api/barbearias/${id}`).pipe(timeout(TEMPO_LIMITE_MS));
  }

  detalharMinha(id: number) {
    return this.http.get<BarbeariaDetalhe>(`/api/barbearias/minhas/${id}`).pipe(timeout(TEMPO_LIMITE_MS));
  }

  detalharPorNickname(nickname: string) {
    return this.http.get<BarbeariaDetalhe>(`/api/barbearias/apelido/${nickname}`).pipe(timeout(TEMPO_LIMITE_MS));
  }

  minhasBarbearias() {
    return this.http.get<Barbearia[]>('/api/barbearias/minhas').pipe(timeout(TEMPO_LIMITE_MS));
  }

  avaliacoes(barbeariaId: number) {
    return this.http.get<Avaliacao[]>(`/api/barbearias/${barbeariaId}/avaliacoes`).pipe(timeout(TEMPO_LIMITE_MS));
  }

  avaliar(barbeariaId: number, profissionalId: number, nota: number, comentario: string) {
    return this.http.post<Avaliacao>(`/api/barbearias/${barbeariaId}/avaliacoes`, { profissionalId, nota, comentario }).pipe(timeout(TEMPO_LIMITE_MS));
  }

  criarBarbearia(request: BarbeariaRequest) {
    return this.http.post<Barbearia>('/api/barbearias', request).pipe(timeout(15000));
  }

  adicionarProfissional(barbeariaId: number, request: ProfissionalRequest) {
    return this.http.post<Profissional>(`/api/barbearias/${barbeariaId}/profissionais`, request).pipe(timeout(TEMPO_LIMITE_MS));
  }

  atualizarProfissional(barbeariaId: number, profissionalId: number, request: ProfissionalRequest) {
    return this.http.put<Profissional>(`/api/barbearias/${barbeariaId}/profissionais/${profissionalId}`, request).pipe(timeout(TEMPO_LIMITE_MS));
  }

  removerProfissional(barbeariaId: number, profissionalId: number) {
    return this.http.delete<void>(`/api/barbearias/${barbeariaId}/profissionais/${profissionalId}`).pipe(timeout(TEMPO_LIMITE_MS));
  }

  criarServico(barbeariaId: number, request: ServicoRequest) {
    return this.http.post<Servico>(`/api/barbearias/${barbeariaId}/servicos`, request).pipe(timeout(TEMPO_LIMITE_MS));
  }

  atualizarServico(barbeariaId: number, id: number, request: ServicoRequest) {
    return this.http.put<Servico>(`/api/barbearias/${barbeariaId}/servicos/${id}`, request).pipe(timeout(TEMPO_LIMITE_MS));
  }

  removerServico(barbeariaId: number, id: number) {
    return this.http.delete<void>(`/api/barbearias/${barbeariaId}/servicos/${id}`).pipe(timeout(TEMPO_LIMITE_MS));
  }

  atualizarPerfil(barbeariaId: number, request: BarbeariaPerfilRequest) {
    return this.http.put<void>(`/api/barbearias/${barbeariaId}`, request).pipe(timeout(15000));
  }

  adicionarImagem(barbeariaId: number, arquivo: File) {
    const dados = new FormData();
    dados.append('arquivo', arquivo);
    return this.http.post<void>(`/api/barbearias/${barbeariaId}/imagens/upload`, dados).pipe(timeout(60000));
  }

  definirImagemPrincipal(barbeariaId: number, imagemId: number) {
    return this.http.put<void>(`/api/barbearias/${barbeariaId}/imagens/${imagemId}/principal`, {}).pipe(timeout(TEMPO_LIMITE_MS));
  }

  removerImagem(barbeariaId: number, imagemId: number) {
    return this.http.delete<void>(`/api/barbearias/${barbeariaId}/imagens/${imagemId}`).pipe(timeout(60000));
  }

  horariosDisponiveis(profissionalId: number, data: string, servicoIds: number[]) {
    let params = new HttpParams().set('profissionalId', profissionalId).set('data', data);
    for (const servicoId of servicoIds) {
      params = params.append('servicoIds', servicoId);
    }
    return this.http.get<string[]>('/api/horarios-disponiveis', { params }).pipe(timeout(TEMPO_LIMITE_MS));
  }

  criarAgendamento(request: AgendamentoRequest) {
    return this.http.post<Agendamento>('/api/agendamentos', request).pipe(timeout(TEMPO_LIMITE_MS));
  }

  meusAgendamentos() {
    return this.http.get<Agendamento[]>('/api/agendamentos').pipe(timeout(TEMPO_LIMITE_MS));
  }

  cancelarAgendamento(id: number, telefone: string) {
    const corpo: CancelarAgendamentoRequest = { clienteTelefone: telefone };
    return this.http.post<Agendamento>(`/api/agendamentos/${id}/cancelar`, corpo).pipe(timeout(TEMPO_LIMITE_MS));
  }

  remarcarAgendamento(id: number, request: RemarcarAgendamentoRequest) {
    return this.http.post<Agendamento>(`/api/agendamentos/${id}/remarcar`, request).pipe(timeout(TEMPO_LIMITE_MS));
  }

  cancelarAgendamentoParceiro(id: number) {
    return this.http.post<Agendamento>(`/api/agenda/agendamentos/${id}/cancelar`, {}).pipe(timeout(TEMPO_LIMITE_MS));
  }

  remarcarAgendamentoParceiro(id: number, dataHoraInicio: string) {
    return this.http.post<Agendamento>(`/api/agenda/agendamentos/${id}/remarcar`, { dataHoraInicio }).pipe(timeout(TEMPO_LIMITE_MS));
  }

  agenda(profissionalId: number, data: string) {
    const params = new HttpParams().set('profissionalId', profissionalId).set('data', data);
    return this.http.get<Agendamento[]>('/api/agenda', { params }).pipe(timeout(TEMPO_LIMITE_MS));
  }

  agendaSemana(profissionalId: number, data: string) {
    const params = new HttpParams().set('profissionalId', profissionalId).set('data', data);
    return this.http.get<Agendamento[]>('/api/agenda/semana', { params }).pipe(timeout(TEMPO_LIMITE_MS));
  }

  agendaMes(profissionalId: number, data: string) {
    const params = new HttpParams().set('profissionalId', profissionalId).set('data', data);
    return this.http.get<DiaAgenda[]>('/api/agenda/mes', { params }).pipe(timeout(TEMPO_LIMITE_MS));
  }

  bloqueiosSemana(profissionalId: number, data: string) {
    const params = new HttpParams().set('profissionalId', profissionalId).set('data', data);
    return this.http.get<Bloqueio[]>('/api/agenda/bloqueios/semana', { params }).pipe(timeout(TEMPO_LIMITE_MS));
  }

  bloqueios(profissionalId: number, data: string) {
    const params = new HttpParams().set('profissionalId', profissionalId).set('data', data);
    return this.http.get<Bloqueio[]>('/api/agenda/bloqueios', { params }).pipe(timeout(TEMPO_LIMITE_MS));
  }

  criarBloqueio(request: BloqueioRequest) {
    return this.http.post<Bloqueio>('/api/agenda/bloqueios', request).pipe(timeout(TEMPO_LIMITE_MS));
  }

  removerBloqueio(id: number) {
    return this.http.delete<void>(`/api/agenda/bloqueios/${id}`).pipe(timeout(TEMPO_LIMITE_MS));
  }
}
