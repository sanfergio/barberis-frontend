import { Component, OnInit, inject, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { mensagemDeErro } from '../../../core/auth/auth-error';
import { HeaderComponent } from '../../../components/header/header.component';

@Component({
    selector: 'app-barber-register',
    imports: [FormsModule, RouterLink, HeaderComponent],
    templateUrl: './barber-register.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './barber-register.component.css'
})
export class BarberRegisterComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  nome = '';
  email = '';
  telefone = '';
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
    this.auth.cadastro('Barbeiro', { nome: this.nome, email: this.email, telefone: this.telefone, senha: this.senha }).subscribe({
      next: () => this.router.navigateByUrl(this.auth.paginaInicial()),
      error: (erro: unknown) => {
        this.carregando = false;
        this.mensagem = mensagemDeErro(erro);
      }
    });
  }
}
