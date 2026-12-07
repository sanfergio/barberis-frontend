import { HttpClient } from '@angular/common/http';
import { DestroyRef, Injectable, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, Subject, catchError, of, switchMap, timeout } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { NotificacaoParceiro } from '../models/models';

@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private readonly auth = inject(AuthService);
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly atualizacoes = new Subject<boolean>();
  readonly notificacoes = signal<NotificacaoParceiro[]>([]);
  readonly naoLidas = computed(() => this.notificacoes().filter(item => !item.lida).length);
  readonly erro = signal('');
  readonly conectado = signal(false);

  constructor() {
    this.atualizacoes.pipe(
      switchMap(ativa => ativa ? this.http.get<NotificacaoParceiro[]>('/api/notificacoes').pipe(
        timeout(15000),
        catchError(() => {
          this.erro.set('Não foi possível carregar as notificações.');
          return of(null);
        })
      ) : EMPTY),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(resultado => {
      if (resultado !== null) {
        this.notificacoes.set(resultado);
        this.erro.set('');
      }
    });

    effect(onCleanup => {
      const sessao = this.auth.sessao();
      if (!sessao || (sessao.papel !== 'Barbeiro' && sessao.papel !== 'Cliente')) {
        this.atualizacoes.next(false);
        this.notificacoes.set([]);
        this.conectado.set(false);
        this.erro.set('');
        return;
      }
      const cancelamento = new AbortController();
      this.notificacoes.set([]);
      this.carregar();
      void this.conectar(sessao.token, cancelamento.signal);
      const atualizador = setInterval(() => {
        if (!this.conectado()) this.carregar();
      }, 15000);
      onCleanup(() => { clearInterval(atualizador); cancelamento.abort(); this.atualizacoes.next(false); });
    });
  }

  carregar(): void {
    this.atualizacoes.next(true);
  }

  marcarLida(id: number): void {
    this.http.post<void>(`/api/notificacoes/${id}/lida`, {}).pipe(timeout(15000)).subscribe({
      next: () => this.carregar(),
      error: () => this.erro.set('Não foi possível marcar a notificação como lida.')
    });
  }

  private async conectar(token: string, signal: AbortSignal): Promise<void> {
    while (!signal.aborted) {
      try {
        const resposta = await fetch('/api/notificacoes/fluxo', {
          headers: { Authorization: `Bearer ${token}`, Accept: 'text/event-stream' },
          cache: 'no-store',
          signal
        });
        if (!resposta.ok || !resposta.body || !resposta.headers.get('content-type')?.includes('text/event-stream')) {
          throw new Error('Fluxo de notificações indisponível');
        }
        this.conectado.set(true);
        const leitor = resposta.body.getReader();
        const decodificador = new TextDecoder();
        let pendente = '';
        while (!signal.aborted) {
          const parte = await leitor.read();
          if (parte.done) break;
          pendente += decodificador.decode(parte.value, { stream: true });
          const eventos = pendente.split(/\r?\n\r?\n/);
          pendente = eventos.pop() ?? '';
          if (eventos.some(evento => evento.split(/\r?\n/).some(linha => linha === 'data: atualizar'))) {
            this.carregar();
          }
        }
      } catch {
        if (signal.aborted) return;
      }
      this.conectado.set(false);
      if (!signal.aborted) {
        await new Promise<void>(resolve => {
          const terminar = () => { clearTimeout(timer); signal.removeEventListener('abort', terminar); resolve(); };
          const timer = setTimeout(terminar, 5000);
          signal.addEventListener('abort', terminar, { once: true });
        });
      }
    }
  }
}
