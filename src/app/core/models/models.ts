export interface Barbearia {
  id: number;
  nome: string;
  nickname: string;
  endereco: string;
  latitude: number;
  longitude: number;
}

export interface BarbeariaRequest {
  nome: string;
  nickname: string;
  endereco: string;
  latitude: number;
  longitude: number;
}

export interface BarbeariaResumo extends Barbearia {
  distanciaKm: number | null;
  quantidadeBarbeiros: number;
}

export interface Profissional {
  id: number;
  barbeariaId: number;
  nome: string;
  ativo: boolean;
}

export interface ProfissionalRequest {
  nome: string;
}

export interface Servico {
  id: number;
  barbeariaId: number;
  nome: string;
  preco: number;
  duracaoMinutos: number;
  ativo: boolean;
  ehPacote: boolean;
  servicoIds: number[];
}

export interface ServicoRequest {
  nome: string;
  preco: number;
  duracaoMinutos: number;
  ativo: boolean;
  ehPacote: boolean;
  servicoIds: number[];
}

export interface BarbeariaPerfilRequest {
  nickname: string;
  descricao: string;
  endereco: string;
  horaAbertura: string;
  horaFechamento: string;
}

export interface ImagemRequest {
  url: string;
  ordem: number;
}

export interface BarbeariaDetalhe extends Barbearia {
  descricao: string;
  horaAbertura: string;
  horaFechamento: string;
  imagens: string[];
  barbeiros: Profissional[];
  servicos: Servico[];
}

export interface AgendamentoRequest {
  clienteNome: string;
  clienteTelefone: string;
  profissionalId: number;
  servicoIds: number[];
  dataHoraInicio: string;
}

export interface AgendamentoItem {
  servicoId: number;
  nome: string;
  preco: number;
  duracaoMinutos: number;
}

export interface Agendamento {
  id: number;
  clienteNome: string;
  clienteTelefone: string;
  profissionalId: number;
  profissionalNome: string;
  servicos: AgendamentoItem[];
  total: number;
  duracaoMinutos: number;
  dataHoraInicio: string;
  dataHoraFim: string;
  status: string;
}

export interface CancelarAgendamentoRequest {
  clienteTelefone: string;
}

export interface RemarcarAgendamentoRequest {
  clienteTelefone: string;
  dataHoraInicio: string;
}

export type Papel = 'Barbeiro' | 'Cliente';

export interface Sessao {
  token: string;
  nome: string;
  papel: Papel;
  telefone: string | null;
}

export interface SolicitarCodigoRequest {
  email: string;
}

export interface LoginRequest {
  email: string;
  codigo: string;
}

export interface CadastroRequest {
  nome: string;
  email: string;
  telefone: string;
  codigo: string;
}
