import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, Validators } from '@angular/forms';
import { NavController } from '@ionic/angular/lazy';
import { Observable } from 'rxjs';

import { ErroApi, ehErroGlobal } from '../../../../models/erro-api';
import { EleicaoService } from '../../../../services/eleicao.service';
import { MensagemService } from '../../../../services/mensagem.service';
import { encerramentoPosteriorValidator, segundoTurnoPosteriorValidator } from '../validadores';

type Turno = 'primeiroTurno' | 'segundoTurno';
type CampoTurno = 'data' | 'horaAbertura' | 'horaEncerramento';

/**
 * FE-06: cadastro de eleição pelo Chefe da Seção. As eleições nascem AGENDADAS.
 * Cadastra o 1º turno e, se marcado, também o 2º turno, que precisa ter data posterior ao 1º.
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

  readonly form = this.fb.group(
    {
      primeiroTurno: this.turno(),
      incluirSegundoTurno: false,
      segundoTurno: this.turno(),
    },
    { validators: segundoTurnoPosteriorValidator },
  );

  readonly enviando = signal(false);
  readonly erro = signal<string | null>(null);

  constructor() {
    // O 2º turno começa desabilitado: campos desabilitados não são validados nem enviados.
    this.form.controls.segundoTurno.disable();
    this.form.controls.incluirSegundoTurno.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((incluir) => {
        const segundo = this.form.controls.segundoTurno;
        if (incluir) {
          segundo.enable();
        } else {
          segundo.disable();
        }
      });
  }

  /** Grupo de data e horários de um turno. */
  private turno() {
    return this.fb.group(
      {
        data: ['', [Validators.required]],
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

  /** Erro de data do 2º turno (igual ou anterior à do 1º). */
  dataSegundoTurnoInvalida(): boolean {
    return this.form.hasError('segundoTurnoAntes') && this.mexeu('segundoTurno', ['data']);
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.erro.set(null);
    this.enviando.set(true);

    const { primeiroTurno, segundoTurno, incluirSegundoTurno } = this.form.getRawValue();
    const chamada: Observable<unknown> = incluirSegundoTurno
      ? this.eleicaoService.criarDoisTurnos({ primeiroTurno, segundoTurno })
      : this.eleicaoService.criar({ ...primeiroTurno, turno: 1 });

    chamada.subscribe({
      next: () => {
        this.enviando.set(false);
        void this.mensagem.sucesso(
          incluirSegundoTurno
            ? 'Eleições do 1º e 2º turno cadastradas. Status: Agendada.'
            : 'Eleição cadastrada. Status: Agendada.',
        );
        void this.nav.navigateBack('/chefe/eleicoes');
      },
      error: (erro: ErroApi) => {
        this.enviando.set(false);
        // 0, 401 e 403 já foram avisados pelo erroInterceptor.
        if (!ehErroGlobal(erro)) {
          this.erro.set(erro.mensagem);
        }
      },
    });
  }
}
