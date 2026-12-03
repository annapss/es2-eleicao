import { Component, computed, input } from '@angular/core';

import { ROTULO_STATUS, StatusEleicao } from '../../models/eleicao';

/**
 * Selo colorido com a situação da eleição:
 * Agendada (amarelo), Aberta (verde) e Encerrada (cinza).
 *
 * Uso: <app-status-eleicao [status]="eleicao.status" />
 */
@Component({
  selector: 'app-status-eleicao',
  template: `<span class="etiqueta" [class.verde]="status() === 'ABERTA'" [class.neutra]="status() === 'ENCERRADA'">{{ rotulo() }}</span>`,
  standalone: false,
})
export class StatusEleicaoComponent {
  readonly status = input.required<StatusEleicao>();
  readonly rotulo = computed(() => ROTULO_STATUS[this.status()] ?? this.status());
}
