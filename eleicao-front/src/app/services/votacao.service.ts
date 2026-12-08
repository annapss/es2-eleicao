import { Injectable, inject } from '@angular/core';

import { Candidato } from '../models/candidato';
import { Cargo } from '../models/cargo';
import { Eleicao } from '../models/eleicao';
import { ApiService } from './api.service';

export type SituacaoVoto = 'PENDENTE' | 'CONFIRMADO';
export type SituacaoPorCargo = Partial<Record<Cargo, SituacaoVoto>>;
export type CandidatosPorCargo = Partial<Record<Cargo, Candidato[]>>;

@Injectable({ providedIn: 'root' })
export class VotacaoService {
  private readonly api = inject(ApiService);
  private readonly opcoes = { avisosNaTela: true };

  listarEleicoes() {
    return this.api.get<Eleicao[]>('/votacao/eleicoes', undefined, this.opcoes);
  }

  listarCandidatos(eleicaoId: number) {
    return this.api.get<CandidatosPorCargo>(`/votacao/${eleicaoId}/candidatos`, undefined, this.opcoes);
  }

  registrar(eleicaoId: number, cargo: Cargo, candidatoId: number) {
    return this.api.post<void>(`/votacao/${eleicaoId}/votos`, { cargo, candidatoId }, this.opcoes);
  }

  registrarInvalido(eleicaoId: number, cargo: Cargo, tipo: 'BRANCO' | 'NULO') {
    return this.api.post<void>(`/votacao/${eleicaoId}/votos`, { cargo, tipo }, this.opcoes);
  }

  consultarSituacao(eleicaoId: number) {
    return this.api.get<SituacaoPorCargo>(`/votacao/${eleicaoId}/situacao`, undefined, this.opcoes);
  }

  confirmar(eleicaoId: number, cargo: Cargo) {
    return this.api.post<void>(`/votacao/${eleicaoId}/votos/${cargo}/confirmacao`, undefined, this.opcoes);
  }
}
