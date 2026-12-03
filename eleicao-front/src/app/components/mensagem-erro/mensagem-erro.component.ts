import { Component, input, output } from '@angular/core';

/**
 * Bloco de erro com botão para tentar de novo.
 *
 * Uso:
 *   @if (erro()) {
 *     <app-mensagem-erro [mensagem]="erro()!.mensagem" (tentarNovamente)="carregar()" />
 *   }
 */
@Component({
  selector: 'app-mensagem-erro',
  template: `
    <div class="mensagem-erro">
      <ion-icon [name]="icone()" aria-hidden="true"></ion-icon>
      <h2>{{ titulo() }}</h2>
      <p>{{ mensagem() }}</p>
      @if (mostrarBotao()) {
        <ion-button fill="outline" color="dark" (click)="tentarNovamente.emit()">
          <ion-icon slot="start" name="refresh-outline"></ion-icon>
          Tentar novamente
        </ion-button>
      }
    </div>
  `,
  styles: `
    .mensagem-erro {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      padding: 40px 24px;
    }
    ion-icon[aria-hidden] {
      font-size: 48px;
      color: var(--vermelho);
    }
    h2 {
      margin: 12px 0 4px;
      font-size: 1.15rem;
    }
    p {
      margin: 0 0 20px;
      color: var(--tinta-2);
    }
  `,
  standalone: false,
})
export class MensagemErroComponent {
  readonly mensagem = input.required<string>();
  readonly titulo = input('Algo deu errado');
  readonly icone = input('alert-circle-outline');
  readonly mostrarBotao = input(true);
  readonly tentarNovamente = output<void>();
}
