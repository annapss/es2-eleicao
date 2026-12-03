import { Component, inject, signal } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { NavController } from '@ionic/angular/lazy';

import { ErroApi, ehErroGlobal } from '../../../../models/erro-api';
import { EleicaoService } from '../../../../services/eleicao.service';
import { MensagemService } from '../../../../services/mensagem.service';
import { encerramentoPosteriorValidator } from '../validadores';

/** FE-06: cadastro de eleição pelo Chefe da Seção. A eleição nasce AGENDADA. */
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

  readonly form = inject(FormBuilder).nonNullable.group(
    {
      data: ['', [Validators.required]],
      turno: [1, [Validators.required]],
      horaAbertura: ['08:00', [Validators.required]],
      horaEncerramento: ['17:00', [Validators.required]],
    },
    { validators: encerramentoPosteriorValidator },
  );

  readonly enviando = signal(false);
  readonly erro = signal<string | null>(null);

  campoInvalido(nome: 'data' | 'horaAbertura' | 'horaEncerramento'): boolean {
    const campo = this.form.controls[nome];
    return campo.invalid && (campo.touched || campo.dirty);
  }

  /** Mostra o erro de horário só depois que o usuário mexeu em algum dos horários. */
  horarioInvalido(): boolean {
    const { horaAbertura, horaEncerramento } = this.form.controls;
    const mexeu = horaAbertura.touched || horaAbertura.dirty || horaEncerramento.touched || horaEncerramento.dirty;
    return this.form.hasError('encerramentoAntes') && mexeu;
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.erro.set(null);
    this.enviando.set(true);

    const dados = this.form.getRawValue();
    this.eleicaoService.criar({ ...dados, turno: Number(dados.turno) }).subscribe({
      next: () => {
        this.enviando.set(false);
        this.form.reset();
        void this.mensagem.sucesso('Eleição cadastrada. Status: Agendada.');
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
