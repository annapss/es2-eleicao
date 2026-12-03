import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { Candidato, DadosCandidato, NovoCandidato } from '../models/candidato';
import { Cargo } from '../models/cargo';
import { ApiService } from './api.service';

export interface FiltrosCandidato {
  eleicaoId?: number | null;
  cargo?: Cargo | null;
}

@Injectable({ providedIn: 'root' })
export class CandidatoService {
  private readonly api = inject(ApiService);

  listar(filtros: FiltrosCandidato = {}): Observable<Candidato[]> {
    return this.api.get<Candidato[]>('/candidatos', {
      eleicaoId: filtros.eleicaoId,
      cargo: filtros.cargo,
    });
  }

  buscar(id: number): Observable<Candidato> {
    return this.api.get<Candidato>(`/candidatos/${id}`);
  }

  cadastrar(dados: NovoCandidato): Observable<Candidato> {
    return this.api.post<Candidato>('/candidatos', dados);
  }

  atualizar(id: number, dados: DadosCandidato): Observable<Candidato> {
    return this.api.put<Candidato>(`/candidatos/${id}`, dados);
  }

  excluir(id: number): Observable<void> {
    return this.api.delete<void>(`/candidatos/${id}`);
  }
}
