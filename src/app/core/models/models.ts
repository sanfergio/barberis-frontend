export interface Barbearia {
  id: number;
  nome: string;
  nickname: string;
  endereco: string;
  latitude: number;
  longitude: number;
  adsStatus?: boolean;
}

export interface BarbeariaRequest {
  nome: string;
  nickname: string;
  endereco: string;
  latitude?: number;
  longitude?: number;
  cep?: string;
  numero?: string;
  complemento?: string;
}

export interface BarbeariaResumo extends Barbearia {
  distanciaKm: number | null;
  quantidadeBarbeiros: number;
  fotoPerfil: string | null;
  mediaAvaliacoes: number | null;
  quantidadeAvaliacoes: number;
}

export interface Avaliacao {
  id: number;
  autor: string;
  profissionalId: number;
  profissional: string;
  nota: number;
  comentario: string;
  criadaEm: string;
}

export interface ImagemBarbearia {
  id: number;
  url: string;
  principal: boolean;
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
  nome: string;
  nickname: string;
  descricao: string;
  endereco: string;
  horaAbertura: string;
  horaFechamento: string;
  cep?: string;
  numero?: string;
  complemento?: string;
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
  fotos: ImagemBarbearia[];
  barbeiros: Profissional[];
  servicos: Servico[];
  enderecoValidado?: boolean;
}

export interface AgendamentoRequest {
  clienteNome: string;
  clienteTelefone: string;
  profissionalId: number;
  servicoIds: number[];
  dataHoraInicio: string;
}

export interface LembreteParceiro {
  id: number;
  barbearia: string;
  cliente: string;
  profissional: string;
  servicos: string[];
  dataHoraInicio: string;
  emailEnviado: boolean;
}

export interface NotificacaoParceiro {
  id: number;
  tipo: 'confirmado' | 'cancelado' | 'remarcado';
  barbearia: string;
  cliente: string;
  profissional: string;
  servicos: string[];
  dataHora: string;
  dataHoraAnterior: string | null;
  criadoEm: string;
  lida: boolean;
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

export interface Bloqueio {
  id: number;
  profissionalId: number;
  dataHoraInicio: string;
  dataHoraFim: string;
  motivo: string;
}

export interface DiaAgenda {
  data: string;
  agendado: boolean;
  cancelado: boolean;
  confirmado: boolean;
  concluido: boolean;
}

export interface BloqueioRequest {
  profissionalId: number;
  dataHoraInicio: string;
  dataHoraFim: string;
  motivo: string;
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
  versaoTermos?: string;
}

export const VERSAO_TERMOS_USO = '1.0';
