import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { NavController } from '@ionic/angular/lazy';
import { finalize } from 'rxjs';

import { ErroApi, ehErroGlobal } from '../../../../models/erro-api';
import { NovoPartido, Partido } from '../../../../models/partido';
import { MensagemService } from '../../../../services/mensagem.service';
import { PartidoService } from '../../../../services/partido.service';

function textoNaoVazio(controle: AbstractControl): ValidationErrors | null {
  return typeof controle.value === 'string' && controle.value.trim() ? null : { required: true };
}

@Component({
  selector: 'app-partido-form',
  templateUrl: './partido-form.page.html',
  styleUrl: './partido-form.page.scss',
  standalone: false,
})
export class PartidoFormPage {
  private readonly partidoService = inject(PartidoService);
  private readonly mensagem = inject(MensagemService);
  private readonly nav = inject(NavController);
  private readonly rota = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder).nonNullable;

  readonly partidoId = signal<number | null>(null);
  readonly editando = signal(false);
  readonly carregando = signal(false);
  readonly enviando = signal(false);
  readonly naoEncontrado = signal(false);
  readonly erro = signal<string | null>(null);
  readonly erroCarregamento = signal<string | null>(null);

  readonly form = this.fb.group({
    sigla: ['', [Validators.required, Validators.maxLength(20), textoNaoVazio]],
    nome: ['', [Validators.required, Validators.maxLength(100), textoNaoVazio]],
  });

  ionViewWillEnter(): void {
    this.erro.set(null);
    this.erroCarregamento.set(null);
    this.naoEncontrado.set(false);
    this.form.reset();

    const parametro = this.rota.snapshot.paramMap.get('id');
    const id = parametro === null ? null : Number(parametro);
    this.partidoId.set(id);
    this.editando.set(parametro !== null);

    if (parametro === null) {
      this.carregando.set(false);
      return;
    }
    if (id === null || !Number.isInteger(id) || id <= 0) {
      this.naoEncontrado.set(true);
      return;
    }
    this.carregarPartido(id);
  }

  carregarPartido(id?: number): void {
    const partidoId = id ?? this.partidoId();
    if (partidoId === null || !Number.isInteger(partidoId) || partidoId <= 0) {
      this.naoEncontrado.set(true);
      return;
    }

    this.erroCarregamento.set(null);
    this.carregando.set(true);
    this.partidoService
      .listar()
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: (partidos) => {
          const partido = partidos.find((item) => item.id === partidoId);
          if (!partido) {
            this.naoEncontrado.set(true);
            return;
          }
          this.preencher(partido);
        },
        error: (erro: ErroApi) => {
          this.erroCarregamento.set(erro.mensagem);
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

    const valor = this.form.getRawValue();
    const dados: NovoPartido = {
      sigla: valor.sigla.trim().toUpperCase(),
      nome: valor.nome.trim(),
    };

    this.erro.set(null);
    this.enviando.set(true);
    const id = this.partidoId();
    const requisicao =
      this.editando() && id !== null
        ? this.partidoService.atualizar(id, dados)
        : this.partidoService.cadastrar(dados);

    requisicao.pipe(finalize(() => this.enviando.set(false))).subscribe({
      next: () => {
        void this.mensagem.sucesso(this.editando() ? 'Partido atualizado.' : 'Partido cadastrado.');
        void this.nav.navigateBack('/chefe/partidos');
      },
      error: (erro: ErroApi) => {
        if (!ehErroGlobal(erro)) this.erro.set(erro.mensagem);
      },
    });
  }

  private preencher(partido: Partido): void {
    this.form.patchValue({
      sigla: partido.sigla,
      nome: partido.nome,
    });
  }
}
