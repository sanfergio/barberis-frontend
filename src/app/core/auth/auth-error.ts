import { HttpErrorResponse } from '@angular/common/http';

export function mensagemDeErro(erro: unknown): string {
  if (erro instanceof HttpErrorResponse) {
    if (erro.status === 401) {
      return 'E-mail ou senha inválidos.';
    }
    if (erro.status === 409) {
      return 'Este e-mail já está cadastrado.';
    }
    if (erro.status === 400) {
      return 'Confira os dados informados.';
    }
  }
  return 'Não foi possível concluir. Tente novamente.';
}
