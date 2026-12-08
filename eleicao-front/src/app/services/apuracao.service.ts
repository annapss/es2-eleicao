import { Injectable, inject } from '@angular/core';

import { Cargo } from '../models/cargo';
import { Eleicao } from '../models/eleicao';
import { ApiService } from './api.service';

/** Votos de um candidato (record LinhaApuracao do back-end). */
export interface LinhaApuracao {
  cargo: Cargo;
  candidatoId: number;
  numero: number;
  candidato: string;
  partido: string;
  totalVotos: number;
}

/**
 * Desfecho de um cargo no resultado final (enum SituacaoCargo do back-end):
 * ELEITO (1º turno com mais de 50% dos votos, ou o mais votado do 2º turno),
 * SEGUNDO_TURNO (1º turno sem maioria absoluta) ou SEM_VOTOS.
 */
export type SituacaoCargo = 'ELEITO' | 'SEGUNDO_TURNO' | 'SEM_VOTOS';

/**
 * Votos de um cargo. No resultado final (record ResultadoCargo) traz também o desfecho:
 * a situação, o total de votos do cargo (base do percentual), o mais votado (empate em votos
 * vence o mais velho e desempatePorIdade vem true), o eleito e os dois do 2º turno.
 */
export interface ApuracaoPorCargo {
  cargo: Cargo;
  candidatos: LinhaApuracao[];
  situacao?: SituacaoCargo;
  totalVotos?: number;
  totalBrancos?: number;
  totalNulos?: number;
  maisVotado?: LinhaApuracao | null;
  desempatePorIdade?: boolean;
  eleito?: LinhaApuracao | null;
  segundoTurno?: LinhaApuracao[];
}

/** Resultado final de uma eleição encerrada (record ResultadoFinal). */
export interface ResultadoFinal {
  eleicaoId: number;
  turno: number;
  cargos: ApuracaoPorCargo[];
}

/**
 * Acompanhamento da votação e resultado final (FE-25 a FE-28).
 * As rotas /apuracao atendem os três perfis; a regra de cada perfil fica no back-end
 * (o candidato só recebe o próprio cargo e só as eleições em que concorre).
 */
@Injectable({ providedIn: 'root' })
export class ApuracaoService {
  private readonly api = inject(ApiService);
  private readonly opcoes = { avisosNaTela: true };

  /** Eleições que o usuário logado pode acompanhar ou consultar o resultado. */
  eleicoes() {
    return this.api.get<Eleicao[]>('/apuracao/eleicoes', undefined, this.opcoes);
  }

  parcial(eleicaoId: number) {
    return this.api.get<ApuracaoPorCargo[]>(`/apuracao/eleicoes/${eleicaoId}/parcial/resumo`, undefined, this.opcoes);
  }

  resultado(eleicaoId: number) {
    return this.api.get<ResultadoFinal>(`/apuracao/eleicoes/${eleicaoId}/resultado`, undefined, this.opcoes);
  }
}
