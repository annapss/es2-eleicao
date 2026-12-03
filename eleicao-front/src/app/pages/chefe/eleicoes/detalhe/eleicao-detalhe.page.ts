import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs';

import { DESCRICAO_STATUS, Eleicao } from '../../../../models/eleicao';
import { ErroApi } from '../../../../models/erro-api';
import { EleicaoService } from '../../../../services/eleicao.service';

/**
 * FE-09: situação atual de uma eleição (/chefe/eleicoes/:id).
 * Mostra status (com cor própria), data, turno e horários vindos da API.
 * Puxar a tela para baixo atualiza. Traz os botões de abrir e encerrar (app-acoes-eleicao).
 */
@Component({
  selector: 'app-eleicao-detalhe',
  templateUrl: './eleicao-detalhe.page.html',
  styleUrl: './eleicao-detalhe.page.scss',
  standalone: false,
})
export class EleicaoDetalhePage {
  private readonly eleicaoService = inject(EleicaoService);
  private readonly rota = inject(ActivatedRoute);

  readonly eleicao = signal<Eleicao | null>(null);
  readonly carregando = signal(true);
  readonly erro = signal<ErroApi | null>(null);

  /** 404 da API ou id inválido na URL: estado "dados não encontrados". */
  readonly naoEncontrada = computed(() => this.erro()?.status === 404);
  readonly descricao = computed(() => {
    const e = this.eleicao();
    return e ? DESCRICAO_STATUS[e.status] : '';
  });

  ionViewWillEnter(): void {
    this.carregar();
  }

  /** Puxar a tela para baixo (ion-refresher). */
  recarregar(evento: Event): void {
    this.carregar(() => void (evento.target as HTMLIonRefresherElement).complete());
  }

  carregar(aoTerminar?: () => void): void {
    const id = Number(this.rota.snapshot.paramMap.get('id'));
    this.erro.set(null);

    // Id que não é número (ex.: /chefe/eleicoes/abc): nem chama a API.
    if (!Number.isInteger(id) || id <= 0) {
      this.eleicao.set(null);
      this.erro.set({ status: 404, mensagem: 'Eleição não encontrada' });
      this.carregando.set(false);
      aoTerminar?.();
      return;
    }

    if (!this.eleicao()) {
      this.carregando.set(true);
    }
    this.eleicaoService
      .buscar(id)
      .pipe(
        finalize(() => {
          this.carregando.set(false);
          aoTerminar?.();
        }),
      )
      .subscribe({
        next: (e) => this.eleicao.set(e),
        error: (erro: ErroApi) => {
          this.eleicao.set(null);
          this.erro.set(erro);
        },
      });
  }
}
