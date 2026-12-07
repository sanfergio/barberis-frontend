import { Component, OnInit, inject, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { mensagemDeErro } from '../../../core/auth/auth-error';
import { HeaderComponent } from '../../../components/header/header.component';
import { BackButtonComponent } from '../../../components/back-button/back-button.component';
import { VERSAO_TERMOS_USO } from '../../../core/models/models';

@Component({
    selector: 'app-client-register',
    imports: [FormsModule, RouterLink, HeaderComponent, BackButtonComponent],
    templateUrl: './client-register.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './client-register.component.css'
})
export class ClientRegisterComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  nome = '';
  email = '';
  telefone = '';
  codigo = '';
  etapa: 'dados' | 'codigo' = 'dados';
  carregando = false;
  mensagem = '';
  aceitouTermos = false;

  ngOnInit(): void {
    if (this.auth.sessao()) {
      this.router.navigateByUrl(this.auth.paginaInicial());
    }
  }

  solicitarCodigo(): void {
    if (!this.aceitouTermos) {
      this.mensagem = 'Leia e aceite os termos de uso para continuar.';
      return;
    }
    this.carregando = true;
    this.mensagem = '';
    this.auth.solicitarCodigo('Cliente', 'cadastro', this.email).subscribe({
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

  cadastrar(): void {
    if (!this.aceitouTermos) {
      this.mensagem = 'Leia e aceite os termos de uso para continuar.';
      return;
    }
    this.carregando = true;
    this.mensagem = '';
    this.auth.cadastro('Cliente', { nome: this.nome, email: this.email, telefone: this.telefone, codigo: this.codigo, versaoTermos: VERSAO_TERMOS_USO }).subscribe({
      next: () => this.router.navigateByUrl(this.auth.paginaInicial()),
      error: (erro: unknown) => {
        this.carregando = false;
        this.mensagem = mensagemDeErro(erro);
      }
    });
  }

  voltarDados(): void {
    this.etapa = 'dados';
    this.codigo = '';
    this.mensagem = '';
  }
}
