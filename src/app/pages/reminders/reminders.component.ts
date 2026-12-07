import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { timeout } from 'rxjs';
import { HeaderComponent } from '../../components/header/header.component';
import { LembreteParceiro } from '../../core/models/models';
import { NotificationsService } from '../../core/notifications/notifications.service';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-reminders',
  imports: [HeaderComponent, RouterLink],
  templateUrl: './reminders.component.html',
  styleUrl: './reminders.component.css',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class RemindersComponent implements OnInit {
  private readonly http = inject(HttpClient);
  readonly notificacoes = inject(NotificationsService);
  readonly auth = inject(AuthService);
  lembretes: LembreteParceiro[] = [];
  carregando = false;
  erro = '';

  ngOnInit(): void {
    if (this.auth.sessao()?.papel === 'Barbeiro') this.carregar();
  }

  carregar(): void {
    this.carregando = true;
    this.erro = '';
    this.http.get<LembreteParceiro[]>('/api/notificacoes/lembretes').pipe(timeout(15000)).subscribe({
      next: lembretes => {
        this.lembretes = lembretes;
        this.carregando = false;
      },
      error: () => {
        this.carregando = false;
        this.erro = 'Não foi possível carregar os lembretes.';
      }
    });
  }

  data(dataHora: string): string {
    return `${dataHora.slice(8, 10)}/${dataHora.slice(5, 7)}/${dataHora.slice(0, 4)} às ${dataHora.slice(11, 16)}`;
  }

  titulo(tipo: string): string {
    if (tipo === 'confirmado') return 'Agendamento confirmado';
    if (tipo === 'cancelado') return 'Agendamento cancelado';
    return 'Agendamento remarcado';
  }
}
