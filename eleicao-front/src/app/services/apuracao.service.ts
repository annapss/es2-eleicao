import { Injectable, inject } from '@angular/core';

import { Cargo } from '../models/cargo';
import { ApiService } from './api.service';

export interface LinhaApuracao {
  cargo: Cargo;
  candidatoId: number;
  numero: number;
  candidato: string;
  partido: string;
  totalVotos: number;
}

export interface ApuracaoPorCargo {
  cargo: Cargo;
  candidatos: LinhaApuracao[];
  maisVotado?: LinhaApuracao | null;
}

@Injectable({ providedIn: 'root' })
export class ApuracaoService {
  private readonly api = inject(ApiService);

  parcial(eleicaoId: number) {
    return this.api.get<LinhaApuracao[]>(`/apuracao/eleicoes/${eleicaoId}/parcial`,
      undefined, { avisosNaTela: true });
  }

  resultado(eleicaoId: number) {
    return this.api.get<{ eleicaoId: number; cargos: ApuracaoPorCargo[] }>(
      `/apuracao/eleicoes/${eleicaoId}/resultado`, undefined, { avisosNaTela: true },
    );
  }
}
