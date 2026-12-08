/** Situação da eleição, igual ao enum StatusEleicao do back-end. */
export type StatusEleicao = 'AGENDADA' | 'ABERTA' | 'ENCERRADA';

export const ROTULO_STATUS: Record<StatusEleicao, string> = {
  AGENDADA: 'Agendada',
  ABERTA: 'Aberta',
  ENCERRADA: 'Encerrada',
};

/** Texto explicativo de cada situação (tela de situação e homes). */
export const DESCRICAO_STATUS: Record<StatusEleicao, string> = {
  AGENDADA: 'A votação ainda não começou.',
  ABERTA: 'Votação em andamento: os eleitores já podem votar.',
  ENCERRADA: 'Votação encerrada. O resultado final está disponível.',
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

/** Data e horários de um turno (record DadosTurno). */
export interface DadosTurno {
  data: string;
  horaAbertura: string;
  horaEncerramento: string;
}

/** Corpo do POST /api/eleicoes/dois-turnos: o 2º turno deve ter data posterior ao 1º. */
export interface NovaEleicaoDoisTurnos {
  primeiroTurno: DadosTurno;
  segundoTurno: DadosTurno;
}

/** Corpo do POST /api/eleicoes (record NovaEleicao). */
export interface NovaEleicao {
  data: string;
  turno: number;
  horaAbertura: string;
  horaEncerramento: string;
}

function porDataETurno(a: Eleicao, b: Eleicao): number {
  return a.data.localeCompare(b.data) || a.turno - b.turno;
}

/** Mais recente primeiro: data decrescente e, na mesma data, 2º turno antes do 1º. */
export function ordenarMaisRecentes(eleicoes: readonly Eleicao[]): Eleicao[] {
  return [...eleicoes].sort((a, b) => porDataETurno(b, a));
}

export function selecionarEleicaoAtual(eleicoes: readonly Eleicao[]): Eleicao | null {
  const abertas = eleicoes.filter((eleicao) => eleicao.status === 'ABERTA').sort(porDataETurno);
  if (abertas.length > 0) return abertas[0];

  const agendadas = eleicoes.filter((eleicao) => eleicao.status === 'AGENDADA').sort(porDataETurno);
  if (agendadas.length > 0) return agendadas[0];

  return [...eleicoes].sort((a, b) => porDataETurno(b, a))[0] ?? null;
}

export function ultimaEleicaoEncerrada(eleicoes: readonly Eleicao[]): Eleicao | undefined {
  return eleicoes.filter((eleicao) => eleicao.status === 'ENCERRADA')
    .sort((a, b) => porDataETurno(b, a))[0];
}
