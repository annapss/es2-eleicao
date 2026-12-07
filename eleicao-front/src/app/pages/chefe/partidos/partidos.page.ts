import { Component, inject, signal } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { finalize } from 'rxjs';

import { ErroApi, ehErroGlobal } from '../../../models/erro-api';
import { Partido } from '../../../models/partido';
import { MensagemService } from '../../../services/mensagem.service';
import { PartidoService } from '../../../services/partido.service';

@Component({
  selector: 'app-partidos',
  templateUrl: './partidos.page.html',
  styleUrl: './partidos.page.scss',
  standalone: false,
})
export class PartidosPage {
  private readonly partidoService = inject(PartidoService);
  private readonly mensagem = inject(MensagemService);
  private readonly fb = inject(FormBuilder).nonNullable;

  readonly partidos = signal<Partido[]>([]);
  readonly carregando = signal(true);
  readonly enviando = signal(false);
  readonly erro = signal<ErroApi | null>(null);
  readonly editandoId = signal<number | null>(null);
  readonly excluindoId = signal<number | null>(null);

  readonly form = this.fb.group({
    sigla: ['', [Validators.required, Validators.maxLength(20)]],
    nome: ['', [Validators.required, Validators.maxLength(100)]],
  });

  ionViewWillEnter(): void {
    this.carregar();
  }

  recarregar(evento: Event): void {
    this.carregar(() => void (evento.target as HTMLIonRefresherElement).complete());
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

  campoInvalido(campo: 'sigla' | 'nome'): boolean {
    const controle = this.form.controls[campo];
    return controle.invalid && (controle.touched || controle.dirty);
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const dados = this.form.getRawValue();
    this.erro.set(null);
    this.enviando.set(true);
    const partidoDados = {
      sigla: dados.sigla.trim().toUpperCase(),
      nome: dados.nome.trim(),
    };
    const editando = this.editandoId() !== null;
    const requisicao = editando
      ? this.partidoService.atualizar(this.editandoId()!, partidoDados)
      : this.partidoService.cadastrar(partidoDados);

    requisicao
      .pipe(finalize(() => this.enviando.set(false)))
      .subscribe({
        next: () => {
          this.form.reset();
          this.editandoId.set(null);
          void this.mensagem.sucesso(editando ? 'Partido atualizado.' : 'Partido cadastrado.');
          this.carregar();
        },
        error: (erro: ErroApi) => {
          if (!ehErroGlobal(erro)) this.erro.set(erro);
        },
      });
  }

  editar(partido: Partido): void {
    this.editandoId.set(partido.id);
    this.erro.set(null);
    this.form.reset({
      sigla: partido.sigla,
      nome: partido.nome,
    });
  }

  cancelarEdicao(): void {
    this.editandoId.set(null);
    this.form.reset();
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
          if (this.editandoId() === partido.id) this.cancelarEdicao();
          void this.mensagem.sucesso('Partido excluído.');
          this.carregar();
        },
        error: (erro: ErroApi) => {
          if (!ehErroGlobal(erro)) this.erro.set(erro);
        },
      });
  }
}
