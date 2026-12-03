import { Perfil } from './perfil';

/** Corpo do POST /api/auth/login. */
export interface LoginRequest {
  login: string;
  senha: string;
}

/** Resposta do POST /api/auth/login. */
export interface TokenResponse {
  token: string;
}

/** Sessão do usuário logado, montada a partir do JWT e guardada no armazenamento do app. */
export interface Sessao {
  token: string;
  perfil: Perfil;
  usuarioId: number;
  /** Momento em que o token expira, em milissegundos (Date.now()). */
  expiraEm: number;
}
