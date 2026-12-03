import { Component, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';

import { Eleicao } from '../../../models/eleicao';
import { ErroApi, ehErroGlobal } from '../../../models/erro-api';
import { EleicaoService } from '../../../services/eleicao.service';
import { MensagemService } from '../../../services/mensagem.service';
import { DataBrPipe } from '../../../components/data-br.pipe';

/** Mais recente primeiro: data decrescente e, na mesma data, 2º turno antes do 1º. */
function ordenar(eleicoes: Eleicao[]): Eleicao[] {
  return [...eleicoes].sort((a, b) => b.data.localeCompare(a.data) || b.turno - a.turno);
}

/**
 * Lista de eleições do Chefe da Seção.
 * FE-07: o botão "Abrir votação" aparece só para eleição AGENDADA.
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
  private readonly mensagem = inject(MensagemService);
  private readonly dataBr = new DataBrPipe();

  readonly eleicoes = signal<Eleicao[]>([]);
  readonly carregando = signal(true);
  readonly erro = signal<ErroApi | null>(null);
  /** Id da eleição que está sendo aberta (desabilita o botão daquele card). */
  readonly abrindoId = signal<number | null>(null);

  /** Recarrega sempre que a tela aparece, inclusive ao voltar do cadastro. */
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

  async abrir(eleicao: Eleicao): Promise<void> {
    const confirmado = await this.mensagem.confirmar(
      'Abrir votação',
      `A eleição de ${this.dataBr.transform(eleicao.data)} (${eleicao.turno}º turno) será aberta ` +
        'e os eleitores poderão votar. Esta ação não pode ser desfeita.',
      'Abrir',
    );
    if (!confirmado) return;

    this.abrindoId.set(eleicao.id);
    this.eleicaoService
      .abrir(eleicao.id)
      .pipe(finalize(() => this.abrindoId.set(null)))
      .subscribe({
        next: (atualizada) => {
          // O status exibido é o que a API devolveu (ABERTA), não um valor suposto pelo app.
          this.eleicoes.update((lista) => lista.map((e) => (e.id === atualizada.id ? atualizada : e)));
          void this.mensagem.sucesso('Votação aberta.');
        },
        error: (erro: ErroApi) => {
          if (!ehErroGlobal(erro)) {
            void this.mensagem.erro(erro.mensagem);
          }
          // Ex.: 422 porque a eleição já não estava AGENDADA: atualiza a lista com a situação real.
          if (erro.status === 404 || erro.status === 422) {
            this.carregar();
          }
        },
      });
  }
}
