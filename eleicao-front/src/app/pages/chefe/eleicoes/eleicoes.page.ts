import { Component, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';

import { Eleicao } from '../../../models/eleicao';
import { ErroApi } from '../../../models/erro-api';
import { EleicaoService } from '../../../services/eleicao.service';

/** Mais recente primeiro: data decrescente e, na mesma data, 2º turno antes do 1º. */
function ordenar(eleicoes: Eleicao[]): Eleicao[] {
  return [...eleicoes].sort((a, b) => b.data.localeCompare(a.data) || b.turno - a.turno);
}

/**
 * Lista de eleições do Chefe da Seção.
 * Cada card abre a situação da eleição (FE-09) e traz os botões de
 * abrir (FE-07) e encerrar (FE-08), do componente app-acoes-eleicao.
 * O cadastro (FE-06) fica em /chefe/eleicoes/nova.
 */
@Component({
  selector: 'app-eleicoes',
  templateUrl: './eleicoes.page.html',
  styleUrl: './eleicoes.page.scss',
  standalone: false,
})
export class EleicoesPage {
  private readonly eleicaoService = inject(EleicaoService);

  readonly eleicoes = signal<Eleicao[]>([]);
  readonly carregando = signal(true);
  readonly erro = signal<ErroApi | null>(null);

  /** Recarrega sempre que a tela aparece, inclusive ao voltar do cadastro ou da situação. */
  ionViewWillEnter(): void {
    this.carregar();
  }

  /** Puxar a tela para baixo (ion-refresher). */
  recarregar(evento: Event): void {
    this.carregar(() => void (evento.target as HTMLIonRefresherElement).complete());
  }

  carregar(aoTerminar?: () => void): void {
    this.erro.set(null);
    if (this.eleicoes().length === 0) {
      this.carregando.set(true);
    }
    this.eleicaoService
      .listar()
      .pipe(
        finalize(() => {
          this.carregando.set(false);
          aoTerminar?.();
        }),
      )
      .subscribe({
        next: (lista) => this.eleicoes.set(ordenar(lista)),
        error: (erro: ErroApi) => {
          this.eleicoes.set([]);
          this.erro.set(erro);
        },
      });
  }

  /** Troca o card pela eleição devolvida pela API após abrir ou encerrar. */
  substituir(atualizada: Eleicao): void {
    this.eleicoes.update((lista) => lista.map((e) => (e.id === atualizada.id ? atualizada : e)));
  }
}
