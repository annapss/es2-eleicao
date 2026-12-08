import { CommonModule } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { IonicModule, Platform, RefresherCustomEvent } from '@ionic/angular/lazy';
import { Observable, finalize, map, of, switchMap } from 'rxjs';

import { ComponentesModule } from '../../components/componentes.module';
import { CARGOS, ROTULO_CARGO } from '../../models/cargo';
import { Eleicao, selecionarEleicaoAtual, ultimaEleicaoEncerrada } from '../../models/eleicao';
import { paraErroApi } from '../../models/erro-api';
import { ApuracaoPorCargo, ApuracaoService, LinhaApuracao } from '../../services/apuracao.service';
import { AuthService } from '../../services/auth.service';

export const MENSAGEM_CARGO_NEGADO =
  'Acesso negado: o candidato só pode acompanhar a votação do cargo que disputa.';

interface Apuracao {
  eleicao?: Eleicao;
  grupos: ApuracaoPorCargo[];
}

/**
 * Acompanhamento da votação (FE-25 e FE-26) e resultado final (FE-27 e FE-28).
 *
 * A mesma tela atende os três perfis; a rota diz qual consulta fazer (data.resultadoFinal).
 * A eleição vem do atalho (?eleicaoId=) ou, sem ele, é escolhida da lista da apuração:
 * a aberta no acompanhamento, a última encerrada no resultado.
 *
 * A regra de cada perfil fica no back-end: eleitor e chefe veem todos os cargos e o
 * candidato recebe só o próprio cargo. Um 403 (cargo ou eleição de outro candidato)
 * vira mensagem na tela.
 *
 * Atualização: puxar a tela para baixo (pull-to-refresh) consulta a API de novo sem
 * apagar o que já está na tela.
 */
@Component({
  selector: 'app-apuracao',
  imports: [CommonModule, IonicModule, ComponentesModule],
  templateUrl: './apuracao.page.html',
  styles: `
    .cartao { margin-bottom: 12px; }
    ion-note { white-space: nowrap; }
    .segundo-turno {
      display: flex; gap: 12px; align-items: flex-start;
      padding: 12px; margin: 8px 0 12px;
      border-radius: 12px;
      background: rgba(var(--ion-color-primary-rgb), 0.08);
      border: 1px solid var(--ion-color-primary);
    }
    .segundo-turno ion-icon { font-size: 28px; flex-shrink: 0; }
    .segundo-turno p { margin: 2px 0 0; }
    .vencedor {
      display: flex; gap: 12px; align-items: center;
      padding: 12px; margin: 8px 0 12px;
      border-radius: 12px;
      background: rgba(var(--ion-color-secondary-rgb), 0.15);
      border: 1px solid var(--ion-color-secondary);
    }
    .vencedor ion-icon { font-size: 32px; flex-shrink: 0; }
    .vencedor p { margin: 2px 0 0; }
    .botao-atualizar { margin-top: 8px; }
    .item-vencedor { --background: rgba(var(--ion-color-secondary-rgb), 0.08); font-weight: 600; }
  `,
})
export class ApuracaoPage {
  private readonly rota = inject(ActivatedRoute);
  private readonly apuracao = inject(ApuracaoService);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private ocupado = false;

  readonly final = this.rota.snapshot.data['resultadoFinal'] === true;
  readonly ehCandidato = computed(() => this.auth.perfil() === 'CANDIDATO');
  readonly titulo = this.final ? 'Resultado' : 'Acompanhamento';
  readonly mensagemIndisponivel = this.final
    ? 'O resultado fica disponível após o encerramento da eleição.'
    : 'O acompanhamento fica disponível durante a votação.';
  readonly eleicao = signal<Eleicao | undefined>(undefined);
  readonly grupos = signal<ApuracaoPorCargo[]>([]);
  readonly carregando = signal(false);
  /** Uma consulta está em andamento (desabilita o botão "Atualizar"). */
  readonly atualizando = signal(false);
  readonly erro = signal<string | null>(null);
  readonly rotuloCargo = ROTULO_CARGO;
  /** Turno da eleição consultada: no 1º turno só é eleito quem passa de 50% dos votos. */
  readonly turno = computed(() => this.eleicao()?.turno);
  /** No computador não há o gesto de puxar a tela: a página mostra o botão "Atualizar". */
  readonly noComputador = inject(Platform).is('desktop');

  /** Cargo do candidato logado, lido da própria parcial (o back-end só devolve o cargo dele). */
  readonly cargoDoCandidato = computed(() =>
    this.ehCandidato() && !this.final ? this.grupos()[0]?.cargo : undefined,
  );

  ionViewWillEnter(): void {
    this.carregar();
  }

  /** Consulta com indicador de carregamento (entrada na tela e botão "Tentar novamente"). */
  carregar(): void {
    this.buscar(true);
  }

  /**
   * Consulta de novo mantendo o conteúdo na tela.
   * Chamado pelo pull-to-refresh (com o evento, para fechar o indicador ao terminar)
   * ou pelo botão "Atualizar", que só aparece no computador.
   */
  atualizar(evento?: RefresherCustomEvent): void {
    this.buscar(false, evento ? () => void evento.detail.complete() : undefined);
  }

  /** Percentual dos votos do cargo, como texto (ex.: "60,0%"). */
  percentual(grupo: ApuracaoPorCargo, linha: LinhaApuracao): string {
    const total = grupo.totalVotos ?? 0;
    const valor = total > 0 ? (linha.totalVotos * 100) / total : 0;
    return valor.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%';
  }

  /** Candidato que disputa o 2º turno (1º turno sem maioria absoluta). */
  ehFinalista(grupo: ApuracaoPorCargo, linha: LinhaApuracao): boolean {
    return this.final && grupo.situacao === 'SEGUNDO_TURNO'
      && (grupo.segundoTurno ?? []).some((finalista) => finalista.candidatoId === linha.candidatoId);
  }

  ehVencedor(grupo: ApuracaoPorCargo, linha: LinhaApuracao): boolean {
    return this.final && grupo.situacao === 'ELEITO' && grupo.eleito?.candidatoId === linha.candidatoId;
  }

  private buscar(mostrarCarregando: boolean, aoTerminar?: () => void): void {
    if (this.ocupado) {
      aoTerminar?.();
      return;
    }
    this.ocupado = true;
    this.atualizando.set(true);
    if (mostrarCarregando) this.carregando.set(true);
    this.erro.set(null);
    const id = this.rota.snapshot.queryParamMap.get('eleicaoId');

    this.apuracao.eleicoes().pipe(
      switchMap((eleicoes) => this.consultar(this.escolherEleicao(eleicoes, id))),
      takeUntilDestroyed(this.destroyRef),
      finalize(() => {
        this.ocupado = false;
        this.atualizando.set(false);
        this.carregando.set(false);
        aoTerminar?.();
      }),
    ).subscribe({
      next: ({ eleicao, grupos }) => {
        this.eleicao.set(eleicao);
        this.grupos.set(grupos);
      },
      error: (falha: unknown) => {
        const erro = paraErroApi(falha);
        this.grupos.set([]);
        if (erro.status === 422) {
          // A eleição mudou de situação entre a lista e a consulta (ex.: foi encerrada).
          this.eleicao.set(undefined);
        } else {
          this.erro.set(erro.status === 403 ? MENSAGEM_CARGO_NEGADO : erro.mensagem);
        }
      },
    });
  }

  private escolherEleicao(eleicoes: Eleicao[], id: string | null): Eleicao | undefined {
    const eleicao = id
      ? eleicoes.find((e) => String(e.id) === id)
      : this.final ? ultimaEleicaoEncerrada(eleicoes) : selecionarEleicaoAtual(eleicoes) ?? undefined;
    return eleicao?.status === (this.final ? 'ENCERRADA' : 'ABERTA') ? eleicao : undefined;
  }

  private consultar(eleicao: Eleicao | undefined): Observable<Apuracao> {
    if (!eleicao) {
      return of({ eleicao: undefined, grupos: [] });
    }
    if (this.final) {
      return this.apuracao.resultado(eleicao.id).pipe(map((resultado) => ({ eleicao, grupos: resultado.cargos })));
    }
    return this.apuracao.parcial(eleicao.id).pipe(map((linhas) => ({
      eleicao,
      grupos: CARGOS.map((cargo) => ({ cargo, candidatos: linhas.filter((linha) => linha.cargo === cargo) }))
        .filter((grupo) => grupo.candidatos.length > 0),
    })));
  }
}
