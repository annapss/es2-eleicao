import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { Eleicao, NovaEleicao } from '../models/eleicao';
import { ApiService } from './api.service';

/** Chamadas do módulo de eleição da API (/api/eleicoes, só Chefe da Seção). */
@Injectable({ providedIn: 'root' })
export class EleicaoService {
  private readonly api = inject(ApiService);

  /** Lista todas as eleições cadastradas. */
  listar(): Observable<Eleicao[]> {
    return this.api.get<Eleicao[]>('/eleicoes');
  }

  /** Consulta a situação de uma eleição. 404 se ela não existir. */
  buscar(id: number): Observable<Eleicao> {
    return this.api.get<Eleicao>(`/eleicoes/${id}`);
  }

  /** Cadastra uma eleição. Ela nasce AGENDADA. 409: data e turno repetidos; 422: horários inválidos. */
  criar(dados: NovaEleicao): Observable<Eleicao> {
    return this.api.post<Eleicao>('/eleicoes', dados);
  }

  /** Abre a votação. Só funciona com a eleição AGENDADA (senão 422). Devolve a eleição já ABERTA. */
  abrir(id: number): Observable<Eleicao> {
    return this.api.post<Eleicao>(`/eleicoes/${id}/abertura`);
  }

  /** Encerra a votação. Só funciona com a eleição ABERTA (senão 422). Devolve a eleição já ENCERRADA. */
  encerrar(id: number): Observable<Eleicao> {
    return this.api.post<Eleicao>(`/eleicoes/${id}/encerramento`);
  }
}
