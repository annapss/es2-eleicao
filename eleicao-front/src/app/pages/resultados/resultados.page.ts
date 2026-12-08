import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';
import { finalize } from 'rxjs';

import { ComponentesModule } from '../../components/componentes.module';
import { Eleicao, ordenarMaisRecentes } from '../../models/eleicao';
import { ErroApi, paraErroApi } from '../../models/erro-api';
import { ApuracaoService } from '../../services/apuracao.service';

/**
 * Lista de resultados (/resultados), aberta aos três perfis.
 * Mostra as eleições ENCERRADAS no mesmo formato da lista de eleições do Chefe da Seção,
 * da mais recente para a mais antiga, com filtro por data. Tocar em uma abre o resultado
 * final dela (/resultado?eleicaoId=, FE-27 e FE-28).
 *
 * As eleições vêm de /apuracao/eleicoes: o candidato só recebe aquelas em que concorre.
 */
@Component({
  selector: 'app-resultados',
  imports: [CommonModule, IonicModule, RouterModule, ComponentesModule],
  templateUrl: './resultados.page.html',
  styleUrl: './resultados.page.scss',
})
export class ResultadosPage {
  private readonly apuracao = inject(ApuracaoService);

  readonly eleicoes = signal<Eleicao[]>([]);
  readonly data = signal('');
  readonly carregando = signal(true);
  readonly erro = signal<ErroApi | null>(null);

  readonly filtradas = computed(() => {
    const data = this.data();
    return data ? this.eleicoes().filter((eleicao) => eleicao.data === data) : this.eleicoes();
  });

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
    this.apuracao
      .eleicoes()
      .pipe(
        finalize(() => {
          this.carregando.set(false);
          aoTerminar?.();
        }),
      )
      .subscribe({
        next: (lista) =>
          this.eleicoes.set(ordenarMaisRecentes(lista.filter((eleicao) => eleicao.status === 'ENCERRADA'))),
        error: (falha: unknown) => {
          this.eleicoes.set([]);
          this.erro.set(paraErroApi(falha));
        },
      });
  }

  filtrarPorData(evento: Event): void {
    this.data.set((evento as CustomEvent<{ value?: string | null }>).detail.value ?? '');
  }

  limparData(): void {
    this.data.set('');
  }
}
