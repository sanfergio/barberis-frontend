import { HttpBackend, HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { timeout } from 'rxjs';

export interface EnderecoViaCep {
  erro?: boolean;
  logradouro?: string;
  bairro?: string;
  localidade?: string;
  uf?: string;
}

@Injectable({ providedIn: 'root' })
export class ViaCepService {
  private readonly http = new HttpClient(inject(HttpBackend));

  consultar(cep: string) {
    return this.http.get<EnderecoViaCep>(`https://viacep.com.br/ws/${cep}/json/`).pipe(timeout(5000));
  }
}
