import { Component, inject, signal } from '@angular/core';
import { FormBuilder } from '@angular/forms';
import { finalize, forkJoin } from 'rxjs';

import { Candidato } from '../../../../models/candidato';
import { CARGOS, Cargo, ROTULO_CARGO } from '../../../../models/cargo';
import { Eleicao } from '../../../../models/eleicao';
import { ErroApi, ehErroGlobal } from '../../../../models/erro-api';
import { CandidatoService } from '../../../../services/candidato.service';
import { EleicaoService } from '../../../../services/eleicao.service';
import { MensagemService } from '../../../../services/mensagem.service';

@Component({
  selector: 'app-candidatos',
  templateUrl: './candidatos.page.html',
  styleUrl: './candidatos.page.scss',
  standalone: false,
})
export class CandidatosPage {
  private readonly candidatoService = inject(CandidatoService);
  private readonly eleicaoService = inject(EleicaoService);
  private readonly mensagem = inject(MensagemService);
  private readonly fb = inject(FormBuilder).nonNullable;

  readonly cargos = CARGOS;
  readonly rotuloCargo = ROTULO_CARGO;
  readonly eleicoes = signal<Eleicao[]>([]);
  readonly candidatos = signal<Candidato[]>([]);
  readonly carregando = signal(true);
  readonly erro = signal<ErroApi | null>(null);
  readonly excluindoId = signal<number | null>(null);

  readonly filtros = this.fb.group({
    eleicaoId: [0],
    cargo: this.fb.control<Cargo | ''>(''),
  });

  ionViewWillEnter(): void {
    this.carregar();
  }

  recarregar(evento: Event): void {
    this.carregar(() => void (evento.target as HTMLIonRefresherElement).complete());
  }

  carregar(aoTerminar?: () => void): void {
    this.erro.set(null);
    this.carregando.set(true);
    const { eleicaoId, cargo } = this.filtros.getRawValue();

    forkJoin({
      eleicoes: this.eleicaoService.listar(),
      candidatos: this.candidatoService.listar({
        eleicaoId: eleicaoId || undefined,
        cargo: cargo || undefined,
      }),
    })
      .pipe(
        finalize(() => {
          this.carregando.set(false);
          aoTerminar?.();
        }),
      )
      .subscribe({
        next: ({ eleicoes, candidatos }) => {
          this.eleicoes.set(eleicoes);
          this.candidatos.set(candidatos);
        },
        error: (erro: ErroApi) => {
          this.candidatos.set([]);
          this.erro.set(erro);
        },
      });
  }

  async excluir(candidato: Candidato): Promise<void> {
    const confirmou = await this.mensagem.confirmar(
      'Excluir candidato',
      `Excluir ${candidato.nome} e remover seu acesso ao sistema?`,
      'Excluir',
    );
    if (!confirmou) return;

    this.excluindoId.set(candidato.id);
    this.candidatoService
      .excluir(candidato.id)
      .pipe(finalize(() => this.excluindoId.set(null)))
      .subscribe({
        next: () => {
          void this.mensagem.sucesso('Candidato excluído.');
          this.carregar();
        },
        error: (erro: ErroApi) => {
          if (!ehErroGlobal(erro)) void this.mensagem.erro(erro.mensagem);
        },
      });
  }
}
