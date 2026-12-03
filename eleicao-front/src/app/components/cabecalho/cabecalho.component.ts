import { Component, input } from '@angular/core';

/**
 * Cabeçalho padrão das páginas.
 *
 * Uso:
 *   <app-cabecalho titulo="Eleitores" voltarPara="/chefe/home">
 *     <ion-button slot="acoes" (click)="novo()">Novo</ion-button>
 *   </app-cabecalho>
 *
 * Sem `voltarPara`, mostra o botão do menu (ele some sozinho quando não há menu).
 */
@Component({
  selector: 'app-cabecalho',
  templateUrl: './cabecalho.component.html',
  standalone: false,
})
export class CabecalhoComponent {
  readonly titulo = input.required<string>();
  /** Rota usada pelo botão voltar quando não há histórico. Se informada, mostra o botão voltar. */
  readonly voltarPara = input<string>();
}
