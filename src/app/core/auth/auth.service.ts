import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { tap } from 'rxjs';
import { CadastroRequest, LoginRequest, Papel, Sessao, SolicitarCodigoRequest } from '../models/models';

const CHAVE_SESSAO = 'barberis.sessao';

function lerSessao(): Sessao | null {
  const bruto = localStorage.getItem(CHAVE_SESSAO);
  return bruto ? JSON.parse(bruto) as Sessao : null;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly sessaoAtual = signal<Sessao | null>(lerSessao());

  readonly sessao = this.sessaoAtual.asReadonly();

  solicitarCodigo(papel: Papel, modo: 'login' | 'cadastro', email: string) {
    const request: SolicitarCodigoRequest = { email };
    return this.http.post<void>(`/api/auth/${papel.toLowerCase()}/${modo}/codigo`, request);
  }

  login(papel: Papel, request: LoginRequest) {
    return this.http.post<Sessao>(`/api/auth/${papel.toLowerCase()}/login`, request).pipe(tap(sessao => this.guardar(sessao)));
  }

  cadastro(papel: Papel, request: CadastroRequest) {
    return this.http.post<Sessao>(`/api/auth/${papel.toLowerCase()}/cadastro`, request).pipe(tap(sessao => this.guardar(sessao)));
  }

  sair(): void {
    localStorage.removeItem(CHAVE_SESSAO);
    this.sessaoAtual.set(null);
  }

  paginaInicial(): string {
    return this.sessaoAtual()?.papel === 'Barbeiro' ? '/partner/painel' : '/';
  }

  private guardar(sessao: Sessao): void {
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao));
    this.sessaoAtual.set(sessao);
  }
}
