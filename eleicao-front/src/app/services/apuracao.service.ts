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
 * Votos de um cargo. No resultado final (record ResultadoCargo) traz também o mais votado:
 * nulo quando o cargo não teve votos; com empate em votos vence o candidato mais velho
 * e desempatePorIdade vem true.
 */
export interface ApuracaoPorCargo {
  cargo: Cargo;
  candidatos: LinhaApuracao[];
  maisVotado?: LinhaApuracao | null;
  desempatePorIdade?: boolean;
}

/** Resultado final de uma eleição encerrada (record ResultadoFinal). */
export interface ResultadoFinal {
  eleicaoId: number;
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
    return this.api.get<LinhaApuracao[]>(`/apuracao/eleicoes/${eleicaoId}/parcial`, undefined, this.opcoes);
  }

  resultado(eleicaoId: number) {
    return this.api.get<ResultadoFinal>(`/apuracao/eleicoes/${eleicaoId}/resultado`, undefined, this.opcoes);
  }
}
