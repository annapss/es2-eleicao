import { Component, computed, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';

import { Eleicao, selecionarEleicaoAtual } from '../../../models/eleicao';
import { ErroApi } from '../../../models/erro-api';
import { EleicaoService } from '../../../services/eleicao.service';

/**
 * Home do Chefe da Seção com a situação da eleição mais relevante e atalhos administrativos.
 */
@Component({
  selector: 'app-chefe-home',
  templateUrl: './home.page.html',
  styleUrl: './home.page.scss',
  standalone: false,
})
export class ChefeHomePage {
  private readonly eleicaoService = inject(EleicaoService);

  readonly eleicoes = signal<Eleicao[]>([]);
  readonly carregando = signal(true);
  readonly erro = signal<ErroApi | null>(null);
  readonly eleicaoAtual = computed(() => selecionarEleicaoAtual(this.eleicoes()));

  ionViewWillEnter(): void {
    this.carregar();
  }

  recarregar(evento: Event): void {
    this.carregar(() => void (evento.target as HTMLIonRefresherElement).complete());
  }

  carregar(aoTerminar?: () => void): void {
    this.erro.set(null);
    this.carregando.set(true);
    this.eleicaoService
      .listar()
      .pipe(
        finalize(() => {
          this.carregando.set(false);
          aoTerminar?.();
        }),
      )
      .subscribe({
        next: (eleicoes) => this.eleicoes.set(eleicoes),
        error: (erro: ErroApi) => {
          this.eleicoes.set([]);
          this.erro.set(erro);
        },
      });
  }
}
