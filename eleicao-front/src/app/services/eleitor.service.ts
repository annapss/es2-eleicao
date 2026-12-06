import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { DadosEleitor, Eleitor, NovoEleitor } from '../models/eleitor';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class EleitorService {
  private readonly api = inject(ApiService);

  listar(): Observable<Eleitor[]> {
    return this.api.get<Eleitor[]>('/eleitores');
  }

  buscar(id: number): Observable<Eleitor> {
    return this.api.get<Eleitor>(`/eleitores/${id}`);
  }

  cadastrar(dados: NovoEleitor): Observable<Eleitor> {
    return this.api.post<Eleitor>('/eleitores', dados);
  }

  atualizar(id: number, dados: DadosEleitor): Observable<Eleitor> {
    return this.api.put<Eleitor>(`/eleitores/${id}`, dados);
  }

  excluir(id: number): Observable<void> {
    return this.api.delete<void>(`/eleitores/${id}`);
  }
}
