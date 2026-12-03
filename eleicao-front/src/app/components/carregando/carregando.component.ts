import { Component, input } from '@angular/core';

/**
 * Indicador de carregamento padrão.
 *
 * Uso: @if (carregando()) { <app-carregando texto="Buscando eleitores..." /> }
 * Com `compacto`, vira só o spinner (ex.: dentro de um botão).
 */
@Component({
  selector: 'app-carregando',
  template: `
    <div class="carregando" [class.compacto]="compacto()">
      <ion-spinner name="crescent" [color]="compacto() ? undefined : 'primary'"></ion-spinner>
      @if (texto() && !compacto()) {
        <p>{{ texto() }}</p>
      }
    </div>
  `,
  styles: `
    .carregando {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
      padding: 48px 16px;
      color: var(--tinta-2);
    }
    .carregando.compacto {
      padding: 0;
    }
    p {
      margin: 0;
      font-size: 0.95rem;
    }
  `,
  standalone: false,
})
export class CarregandoComponent {
  readonly texto = input<string>('Carregando...');
  readonly compacto = input(false);
}
