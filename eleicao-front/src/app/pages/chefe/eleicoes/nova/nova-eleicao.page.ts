import { Component, inject, signal } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { NavController } from '@ionic/angular/lazy';
import { finalize } from 'rxjs';

import { ErroApi, ehErroGlobal } from '../../../../models/erro-api';
import { EleicaoService } from '../../../../services/eleicao.service';
import { MensagemService } from '../../../../services/mensagem.service';
import {
  dataNaoPassadaValidator,
  dataOcupadaValidator,
  encerramentoPosteriorValidator,
  hoje,
} from '../validadores';

type Turno = 1 | 2;
type Campo = 'data' | 'turno' | 'horaAbertura' | 'horaEncerramento';

/**
 * FE-06: cadastro de eleição pelo Chefe da Seção. As eleições nascem AGENDADAS.
 * Cada envio cadastra um único turno. Regras checadas antes de enviar (e de novo pela API):
 *   - nenhuma data no passado;
 *   - 2º turno apenas depois de um 1º turno cadastrado;
 *   - nenhuma data em que já exista eleição marcada;
 *   - encerramento depois da abertura.
 */
@Component({
  selector: 'app-nova-eleicao',
  templateUrl: './nova-eleicao.page.html',
  styleUrl: './nova-eleicao.page.scss',
  standalone: false,
})
export class NovaEleicaoPage {
  private readonly eleicaoService = inject(EleicaoService);
  private readonly mensagem = inject(MensagemService);
  private readonly nav = inject(NavController);
  private readonly fb = inject(FormBuilder).nonNullable;

  /** Datas que já têm eleição marcada (vindas da API). */
  private datasOcupadas: ReadonlySet<string> = new Set();

  /** Menor data aceita pelo seletor de data. */
  readonly hoje = hoje();

  readonly turnos: { valor: Turno; titulo: string }[] = [
    { valor: 1, titulo: '1º turno' },
    { valor: 2, titulo: '2º turno' },
  ];

  readonly form = this.fb.group(
    {
      data: [
        '',
        [
          Validators.required,
          dataNaoPassadaValidator,
          dataOcupadaValidator(() => this.datasOcupadas),
        ],
      ],
      turno: [1 as Turno, [Validators.required, Validators.min(1), Validators.max(2)]],
      horaAbertura: ['08:00', [Validators.required]],
      horaEncerramento: ['17:00', [Validators.required]],
    },
    { validators: encerramentoPosteriorValidator },
  );

  readonly enviando = signal(false);
  readonly erro = signal<string | null>(null);

  /** Carrega as datas já ocupadas para avisar antes de enviar. */
  ionViewWillEnter(): void {
    this.eleicaoService.listar().subscribe({
      next: (eleicoes) => {
        this.datasOcupadas = new Set(eleicoes.map((e) => e.data));
        this.form.controls.data.updateValueAndValidity();
      },
      // Sem a lista, a API continua recusando data ocupada (409) ao salvar.
      error: (erro: ErroApi) => {
        if (!ehErroGlobal(erro)) this.erro.set(erro.mensagem);
      },
    });
  }

  erroData(): string {
    const data = this.form.controls.data;
    if (data.hasError('required')) return 'Informe a data.';
    if (data.hasError('dataPassada')) return 'A data não pode estar no passado.';
    if (data.hasError('dataOcupada')) return 'Já existe eleição marcada nesta data.';
    return '';
  }

  campoInvalido(campo: Campo): boolean {
    const controle = this.form.controls[campo];
    return controle.invalid && (controle.touched || controle.dirty);
  }

  horarioInvalido(): boolean {
    return (
      this.form.hasError('encerramentoAntes') &&
      (this.form.controls.horaAbertura.touched ||
        this.form.controls.horaAbertura.dirty ||
        this.form.controls.horaEncerramento.touched ||
        this.form.controls.horaEncerramento.dirty)
    );
  }

  salvar(): void {
    if (this.form.invalid) {
      // Mostra todas as mensagens de uma vez.
      this.form.markAllAsTouched();
      return;
    }
    this.erro.set(null);
    this.enviando.set(true);

    const dados = this.form.getRawValue();
    this.eleicaoService
      .criar(dados)
      .pipe(finalize(() => this.enviando.set(false)))
      .subscribe({
        next: () => {
          void this.mensagem.sucesso(`Eleição do ${dados.turno}º turno cadastrada. Status: Agendada.`);
          void this.nav.navigateBack('/chefe/eleicoes');
        },
        error: (erro: ErroApi) => {
          if (!ehErroGlobal(erro)) {
            this.erro.set(erro.mensagem);
          }
        },
      });
  }
}
