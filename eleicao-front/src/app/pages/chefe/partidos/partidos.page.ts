import { Component, computed, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';

import { ErroApi, ehErroGlobal } from '../../../models/erro-api';
import { Partido } from '../../../models/partido';
import { MensagemService } from '../../../services/mensagem.service';
import { PartidoService } from '../../../services/partido.service';

function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

@Component({
  selector: 'app-partidos',
  templateUrl: './partidos.page.html',
  styleUrl: './partidos.page.scss',
  standalone: false,
})
export class PartidosPage {
  private readonly partidoService = inject(PartidoService);
  private readonly mensagem = inject(MensagemService);

  readonly partidos = signal<Partido[]>([]);
  readonly busca = signal('');
  readonly carregando = signal(true);
  readonly erro = signal<ErroApi | null>(null);
  readonly excluindoId = signal<number | null>(null);

  readonly filtrados = computed(() => {
    const termo = normalizar(this.busca());
    if (!termo) return this.partidos();
    return this.partidos().filter(
      (partido) => normalizar(partido.sigla).includes(termo) || normalizar(partido.nome).includes(termo),
    );
  });

  ionViewWillEnter(): void {
    this.carregar();
  }

  recarregar(evento: Event): void {
    this.carregar(() => void (evento.target as HTMLIonRefresherElement).complete());
  }

  buscar(evento: Event): void {
    this.busca.set((evento as CustomEvent<{ value?: string | null }>).detail.value ?? '');
  }

  carregar(aoTerminar?: () => void): void {
    this.erro.set(null);
    this.partidoService
      .listar()
      .pipe(
        finalize(() => {
          this.carregando.set(false);
          aoTerminar?.();
        }),
      )
      .subscribe({
        next: (partidos) => this.partidos.set(partidos),
        error: (erro: ErroApi) => {
          this.partidos.set([]);
          this.erro.set(erro);
        },
      });
  }

  async excluir(partido: Partido): Promise<void> {
    const confirmou = await this.mensagem.confirmar(
      'Excluir partido',
      `Excluir ${partido.sigla} — ${partido.nome}?`,
      'Excluir',
    );
    if (!confirmou) return;

    this.excluindoId.set(partido.id);
    this.partidoService
      .excluir(partido.id)
      .pipe(finalize(() => this.excluindoId.set(null)))
      .subscribe({
        next: () => {
          void this.mensagem.sucesso('Partido excluído.');
          this.carregar();
        },
        error: (erro: ErroApi) => {
          if (!ehErroGlobal(erro)) this.erro.set(erro);
        },
      });
  }
}
