import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import { DESCRICAO_STATUS, Eleicao, selecionarEleicaoAtual, ultimaEleicaoEncerrada } from '../../../models/eleicao';
import { paraErroApi } from '../../../models/erro-api';
import { ApuracaoService } from '../../../services/apuracao.service';

/**
 * Home do Candidato (FE-26): situação da eleição em que ele concorre e atalhos para o
 * acompanhamento do próprio cargo (com a eleição aberta) e para o resultado (após o encerramento).
 *
 * As eleições vêm de /apuracao/eleicoes, que para o candidato traz só as eleições em que ele concorre.
 */
@Component({
  selector: 'app-candidato-home',
  templateUrl: './home.page.html',
  styles: `
    .titulo-secao { margin: 24px 0 12px; }
    .atalhos { margin-top: 12px; }
  `,
  standalone: false,
})
export class CandidatoHomePage {
  private readonly apuracao = inject(ApuracaoService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly eleicoes = signal<Eleicao[]>([]);

  readonly carregando = signal(false);
  readonly erro = signal<string | null>(null);
  readonly eleicaoAtual = computed(() => selecionarEleicaoAtual(this.eleicoes()));
  readonly aberta = computed(() => {
    const atual = this.eleicaoAtual();
    return atual?.status === 'ABERTA' ? atual : undefined;
  });
  readonly encerrada = computed(() => ultimaEleicaoEncerrada(this.eleicoes()));
  readonly descricaoStatus = DESCRICAO_STATUS;

  ionViewWillEnter(): void {
    this.carregar();
  }

  carregar(): void {
    if (this.carregando()) return;
    this.carregando.set(true);
    this.erro.set(null);
    this.eleicoes.set([]);
    this.apuracao.eleicoes().pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.carregando.set(false)),
    ).subscribe({
      next: (eleicoes) => this.eleicoes.set(eleicoes),
      error: (falha: unknown) => this.erro.set(paraErroApi(falha).mensagem),
    });
  }
}
