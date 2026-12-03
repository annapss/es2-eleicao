/** Situação da eleição, igual ao enum StatusEleicao do back-end. */
export type StatusEleicao = 'AGENDADA' | 'ABERTA' | 'ENCERRADA';

export const ROTULO_STATUS: Record<StatusEleicao, string> = {
  AGENDADA: 'Agendada',
  ABERTA: 'Aberta',
  ENCERRADA: 'Encerrada',
};

/** Eleição como a API devolve (record EleicaoDto). */
export interface Eleicao {
  id: number;
  /** Data no formato ISO (yyyy-MM-dd). */
  data: string;
  turno: number;
  /** Hora no formato HH:mm. */
  horaAbertura: string;
  /** Hora no formato HH:mm. */
  horaEncerramento: string;
  status: StatusEleicao;
}

/** Corpo do POST /api/eleicoes (record NovaEleicao). */
export interface NovaEleicao {
  data: string;
  turno: number;
  horaAbertura: string;
  horaEncerramento: string;
}
