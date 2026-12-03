import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { Partido } from '../models/partido';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class PartidoService {
  private readonly api = inject(ApiService);

  listar(): Observable<Partido[]> {
    return this.api.get<Partido[]>('/partidos');
  }
}
