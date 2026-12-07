import { Component, OnInit, inject, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { mensagemDeErro } from '../../../core/auth/auth-error';
import { HeaderComponent } from '../../../components/header/header.component';
import { BackButtonComponent } from '../../../components/back-button/back-button.component';

@Component({
    selector: 'app-client-login',
    imports: [FormsModule, RouterLink, HeaderComponent, BackButtonComponent],
    templateUrl: './client-login.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './client-login.component.css'
})
export class ClientLoginComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  email = '';
  codigo = '';
  etapa: 'email' | 'codigo' = 'email';
  carregando = false;
  mensagem = '';

  ngOnInit(): void {
    if (this.auth.sessao()) {
      this.router.navigateByUrl(this.auth.paginaInicial());
    }
  }

  solicitarCodigo(): void {
    this.carregando = true;
    this.mensagem = '';
    this.auth.solicitarCodigo('Cliente', 'login', this.email).subscribe({
      next: () => {
        this.carregando = false;
        this.etapa = 'codigo';
      },
      error: (erro: unknown) => {
        this.carregando = false;
        this.mensagem = mensagemDeErro(erro);
      }
    });
  }

  entrar(): void {
    this.carregando = true;
    this.mensagem = '';
    this.auth.login('Cliente', { email: this.email, codigo: this.codigo }).subscribe({
      next: () => this.router.navigateByUrl(this.auth.paginaInicial()),
      error: (erro: unknown) => {
        this.carregando = false;
        this.mensagem = mensagemDeErro(erro);
      }
    });
  }

  trocarEmail(): void {
    this.etapa = 'email';
    this.codigo = '';
    this.mensagem = '';
  }
}
