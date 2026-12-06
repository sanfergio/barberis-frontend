import { Component, OnInit, inject, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { mensagemDeErro } from '../../../core/auth/auth-error';
import { HeaderComponent } from '../../../components/header/header.component';

@Component({
    selector: 'app-barber-login',
    imports: [FormsModule, RouterLink, HeaderComponent],
    templateUrl: './barber-login.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './barber-login.component.css'
})
export class BarberLoginComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  email = '';
  senha = '';
  mostrarSenha = false;
  carregando = false;
  mensagem = '';

  ngOnInit(): void {
    if (this.auth.sessao()) {
      this.router.navigateByUrl(this.auth.paginaInicial());
    }
  }

  enviar(): void {
    this.carregando = true;
    this.mensagem = '';
    this.auth.login('Barbeiro', { email: this.email, senha: this.senha }).subscribe({
      next: () => this.router.navigateByUrl(this.auth.paginaInicial()),
      error: (erro: unknown) => {
        this.carregando = false;
        this.mensagem = mensagemDeErro(erro);
      }
    });
  }
}
