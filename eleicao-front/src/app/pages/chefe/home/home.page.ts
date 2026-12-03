import { Component, computed, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';

import { Eleicao } from '../../../models/eleicao';
import { ErroApi } from '../../../models/erro-api';
import { EleicaoService } from '../../../services/eleicao.service';

function porDataETurno(a: Eleicao, b: Eleicao): number {
  return a.data.localeCompare(b.data) || a.turno - b.turno;
}

export function selecionarEleicaoAtual(eleicoes: readonly Eleicao[]): Eleicao | null {
  const abertas = eleicoes.filter((eleicao) => eleicao.status === 'ABERTA').sort(porDataETurno);
  if (abertas.length > 0) return abertas[0];

  const agendadas = eleicoes.filter((eleicao) => eleicao.status === 'AGENDADA').sort(porDataETurno);
  if (agendadas.length > 0) return agendadas[0];

  return [...eleicoes].sort((a, b) => porDataETurno(b, a))[0] ?? null;
}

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
