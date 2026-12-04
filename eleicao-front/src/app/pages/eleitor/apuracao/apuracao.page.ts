import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';
import { finalize, map, of, switchMap } from 'rxjs';

import { ComponentesModule } from '../../../components/componentes.module';
import { CARGOS, ROTULO_CARGO } from '../../../models/cargo';
import { Eleicao, selecionarEleicaoAtual, ultimaEleicaoEncerrada } from '../../../models/eleicao';
import { paraErroApi } from '../../../models/erro-api';
import { ApuracaoPorCargo, ApuracaoService } from '../../../services/apuracao.service';
import { VotacaoService } from '../../../services/votacao.service';

@Component({
  selector: 'app-eleitor-apuracao',
  imports: [CommonModule, IonicModule, ComponentesModule],
  templateUrl: './apuracao.page.html',
  styles: `
    .cartao { margin-bottom: 12px; }
    ion-note { white-space: nowrap; }
  `,
})
export class EleitorApuracaoPage {
  private readonly rota = inject(ActivatedRoute);
  private readonly votacao = inject(VotacaoService);
  private readonly apuracao = inject(ApuracaoService);
  private readonly destroyRef = inject(DestroyRef);

  readonly final = this.rota.snapshot.data['resultadoFinal'] === true;
  readonly titulo = this.final ? 'Resultado' : 'Acompanhamento';
  readonly mensagemIndisponivel = this.final
    ? 'O resultado fica disponível após o encerramento da eleição.'
    : 'O acompanhamento fica disponível durante a votação.';
  readonly eleicao = signal<Eleicao | undefined>(undefined);
  readonly grupos = signal<ApuracaoPorCargo[]>([]);
  readonly carregando = signal(false);
  readonly erro = signal<string | null>(null);
  readonly rotuloCargo = ROTULO_CARGO;

  ionViewWillEnter(): void {
    this.carregar();
  }

  carregar(): void {
    if (this.carregando()) return;
    this.carregando.set(true);
    this.erro.set(null);
    this.eleicao.set(undefined);
    this.grupos.set([]);
    const id = this.rota.snapshot.queryParamMap.get('eleicaoId');

    this.votacao.listarEleicoes().pipe(
      switchMap((eleicoes) => {
        const eleicao = id
          ? eleicoes.find((e) => String(e.id) === id)
          : this.final ? ultimaEleicaoEncerrada(eleicoes) : selecionarEleicaoAtual(eleicoes);
        if (!eleicao || eleicao.status !== (this.final ? 'ENCERRADA' : 'ABERTA')) {
          return of<ApuracaoPorCargo[]>([]);
        }
        this.eleicao.set(eleicao);
        if (this.final) {
          return this.apuracao.resultado(eleicao.id).pipe(map((resultado) => resultado.cargos));
        }
        return this.apuracao.parcial(eleicao.id).pipe(map((linhas) => CARGOS.map((cargo) => ({
          cargo,
          candidatos: linhas.filter((linha) => linha.cargo === cargo),
        })).filter((grupo) => grupo.candidatos.length > 0)));
      }),
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.carregando.set(false)),
    ).subscribe({
      next: (grupos) => this.grupos.set(grupos),
      error: (falha: unknown) => {
        const erro = paraErroApi(falha);
        if (erro.status === 422) {
          this.eleicao.set(undefined);
        } else {
          this.erro.set(erro.mensagem);
        }
      },
    });
  }
}
