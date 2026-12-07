import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { NovoPartido, Partido } from '../models/partido';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class PartidoService {
  private readonly api = inject(ApiService);

  listar(): Observable<Partido[]> {
    return this.api.get<Partido[]>('/partidos');
  }

  cadastrar(dados: NovoPartido): Observable<Partido> {
    return this.api.post<Partido>('/partidos', dados);
  }

  atualizar(id: number, dados: NovoPartido): Observable<Partido> {
    return this.api.put<Partido>(`/partidos/${id}`, dados);
  }

  excluir(id: number): Observable<void> {
    return this.api.delete<void>(`/partidos/${id}`);
  }
}
