import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ValidatorFn, Validators } from '@angular/forms';
import { NavController } from '@ionic/angular/lazy';

import { ErroApi, ehErroGlobal } from '../../../../models/erro-api';
import { EleicaoService } from '../../../../services/eleicao.service';
import { MensagemService } from '../../../../services/mensagem.service';
import {
  dataNaoPassadaValidator,
  dataOcupadaValidator,
  encerramentoPosteriorValidator,
  hoje,
  segundoTurnoPosteriorValidator,
} from '../validadores';

type Turno = 'primeiroTurno' | 'segundoTurno';
type CampoTurno = 'data' | 'horaAbertura' | 'horaEncerramento';

/**
 * FE-06: cadastro de eleição pelo Chefe da Seção. As eleições nascem AGENDADAS.
 * Toda eleição tem 1º e 2º turno, cadastrados juntos. Regras checadas antes de enviar
 * (e de novo pela API):
 *   - nenhuma data no passado;
 *   - 2º turno com data posterior à do 1º;
 *   - nenhuma data em que já exista eleição marcada;
 *   - encerramento depois da abertura, em cada turno.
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

  /** Os dois blocos do formulário, na ordem em que aparecem. */
  readonly turnos: { chave: Turno; titulo: string }[] = [
    { chave: 'primeiroTurno', titulo: '1º turno' },
    { chave: 'segundoTurno', titulo: '2º turno' },
  ];

  readonly form = this.fb.group({
    primeiroTurno: this.turno(),
    segundoTurno: this.turno([segundoTurnoPosteriorValidator]),
  });

  readonly enviando = signal(false);
  readonly erro = signal<string | null>(null);

  constructor() {
    // Mudou a data do 1º turno: a data do 2º turno precisa ser conferida de novo.
    const dataSegundo = this.form.controls.segundoTurno.controls.data;
    this.form.controls.primeiroTurno.controls.data.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => dataSegundo.updateValueAndValidity());
  }

  /** Carrega as datas já ocupadas para avisar antes de enviar. */
  ionViewWillEnter(): void {
    this.eleicaoService.listar().subscribe({
      next: (eleicoes) => {
        this.datasOcupadas = new Set(eleicoes.map((e) => e.data));
        // Revalida as datas já digitadas com a lista nova.
        this.form.controls.primeiroTurno.controls.data.updateValueAndValidity();
        this.form.controls.segundoTurno.controls.data.updateValueAndValidity();
      },
      // Sem a lista, a API continua recusando data ocupada (409) ao salvar.
      error: () => undefined,
    });
  }

  /** Grupo de data e horários de um turno. `regrasData` acrescenta validadores à data. */
  private turno(regrasData: ValidatorFn[] = []) {
    return this.fb.group(
      {
        data: [
          '',
          [
            Validators.required,
            dataNaoPassadaValidator,
            dataOcupadaValidator(() => this.datasOcupadas),
            ...regrasData,
          ],
        ],
        horaAbertura: ['08:00', [Validators.required]],
        horaEncerramento: ['17:00', [Validators.required]],
      },
      { validators: encerramentoPosteriorValidator },
    );
  }

  private mexeu(turno: Turno, campos: CampoTurno[]): boolean {
    return campos.some((c) => {
      const controle = this.form.controls[turno].get(c);
      return !!controle && (controle.touched || controle.dirty);
    });
  }

  /**
   * Mensagem de erro da data de um turno. O Ionic só a exibe quando o campo
   * está inválido e já foi tocado (classes ion-invalid e ion-touched).
   */
  erroData(turno: Turno): string {
    const data = this.form.controls[turno].controls.data;
    if (data.hasError('required')) return 'Informe a data.';
    if (data.hasError('dataPassada')) return 'A data não pode estar no passado.';
    if (data.hasError('dataOcupada')) return 'Já existe eleição marcada nesta data.';
    if (data.hasError('segundoTurnoAntes')) return 'O 2º turno deve ser depois da data do 1º turno.';
    return '';
  }

  campoInvalido(turno: Turno, campo: CampoTurno): boolean {
    const controle = this.form.controls[turno].get(campo);
    return !!controle && controle.invalid && (controle.touched || controle.dirty);
  }

  /** Erro de horário de um turno, mostrado depois que o usuário mexeu nos horários. */
  horarioInvalido(turno: Turno): boolean {
    return (
      this.form.controls[turno].hasError('encerramentoAntes') &&
      this.mexeu(turno, ['horaAbertura', 'horaEncerramento'])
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

    const { primeiroTurno, segundoTurno } = this.form.getRawValue();
    this.eleicaoService.criarDoisTurnos({ primeiroTurno, segundoTurno }).subscribe({
      next: () => {
        this.enviando.set(false);
        void this.mensagem.sucesso('Eleição cadastrada com 1º e 2º turno. Status: Agendada.');
        void this.nav.navigateBack('/chefe/eleicoes');
      },
      error: (erro: ErroApi) => {
        this.enviando.set(false);
        // 0, 401 e 403 já foram avisados pelo erroInterceptor.
        // As demais (ex.: 409 data ocupada, 422 data no passado) vêm com a mensagem da API.
        if (!ehErroGlobal(erro)) {
          this.erro.set(erro.mensagem);
        }
      },
    });
  }
}
