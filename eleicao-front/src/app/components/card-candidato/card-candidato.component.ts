import { Component, computed, input, output } from '@angular/core';

import { Candidato } from '../../models/candidato';
import { ROTULO_CARGO } from '../../models/cargo';

/**
 * Card de candidato, com o número em caixas no estilo da urna.
 *
 * Uso:
 *   <app-card-candidato [candidato]="c" [selecionado]="c.id === escolhido()" (selecionar)="escolher(c)" />
 *
 * Com `mostrarCargo` = false, esconde o cargo (útil em listas já agrupadas por cargo).
 * O evento `selecionar` dispara ao tocar no card.
 * `modoAdministracao` exibe os dados e projeta ações de gerenciamento sem interação de seleção.
 */
@Component({
  selector: 'app-card-candidato',
  templateUrl: './card-candidato.component.html',
  styleUrl: './card-candidato.component.scss',
  standalone: false,
})
export class CardCandidatoComponent {
  readonly candidato = input.required<Candidato>();
  readonly selecionado = input(false);
  readonly desabilitado = input(false);
  readonly mostrarCargo = input(true);
  readonly modoAdministracao = input(false);
  readonly selecionar = output<Candidato>();

  readonly digitos = computed(() => String(this.candidato().numero).split(''));
  readonly rotuloCargo = computed(() => ROTULO_CARGO[this.candidato().cargo] ?? this.candidato().cargo);
}
