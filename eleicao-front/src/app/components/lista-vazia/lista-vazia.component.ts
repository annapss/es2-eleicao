import { Component, input } from '@angular/core';

/**
 * Estado padrão de "dados não encontrados" (lista vazia ou 404).
 *
 * Uso: <app-lista-vazia titulo="Nenhum eleitor cadastrado" texto="Toque em Novo para cadastrar." />
 * Conteúdo extra (ex.: um botão) pode ser passado entre as tags.
 */
@Component({
  selector: 'app-lista-vazia',
  template: `
    <div class="lista-vazia">
      <div class="icone"><ion-icon [name]="icone()" aria-hidden="true"></ion-icon></div>
      <h2>{{ titulo() }}</h2>
      @if (texto()) {
        <p>{{ texto() }}</p>
      }
      <ng-content></ng-content>
    </div>
  `,
  styles: `
    .lista-vazia {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      padding: 40px 24px;
    }
    .icone {
      display: grid;
      place-items: center;
      width: 72px;
      height: 72px;
      border-radius: 50%;
      background: var(--superficie);
      color: var(--tinta-3);
      font-size: 34px;
    }
    h2 {
      margin: 16px 0 4px;
      font-size: 1.1rem;
    }
    p {
      margin: 0 0 16px;
      color: var(--tinta-2);
    }
  `,
  standalone: false,
})
export class ListaVaziaComponent {
  readonly titulo = input('Nada por aqui');
  readonly texto = input<string>('Nenhum dado foi encontrado.');
  readonly icone = input('file-tray-outline');
}
