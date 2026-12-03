import { Component, inject, input, output, signal } from '@angular/core';
import { Observable, finalize } from 'rxjs';

import { Eleicao } from '../../models/eleicao';
import { ErroApi, ehErroGlobal } from '../../models/erro-api';
import { EleicaoService } from '../../services/eleicao.service';
import { MensagemService } from '../../services/mensagem.service';
import { DataBrPipe } from '../data-br.pipe';

/**
 * Botões que mudam a situação da eleição (Chefe da Seção):
 *   AGENDADA  → "Abrir votação"    (FE-07)
 *   ABERTA    → "Encerrar votação" (FE-08)
 *   ENCERRADA → nenhum botão
 *
 * Pede confirmação, chama a API e avisa o resultado.
 *   (alterada)      entrega a eleição devolvida pela API, já com o novo status.
 *   (desatualizada) avisa que a situação mudou fora do app (404/422): a página deve recarregar.
 *
 * Uso: <app-acoes-eleicao [eleicao]="e" (alterada)="trocar($event)" (desatualizada)="carregar()" />
 */
@Component({
  selector: 'app-acoes-eleicao',
  templateUrl: './acoes-eleicao.component.html',
  styles: `
    :host {
      display: block;
    }
    ion-button {
      margin-top: 14px;
    }
  `,
  standalone: false,
})
export class AcoesEleicaoComponent {
  private readonly eleicaoService = inject(EleicaoService);
  private readonly mensagem = inject(MensagemService);
  private readonly dataBr = new DataBrPipe();

  readonly eleicao = input.required<Eleicao>();
  readonly alterada = output<Eleicao>();
  readonly desatualizada = output<void>();

  readonly executando = signal(false);

  async abrir(): Promise<void> {
    const e = this.eleicao();
    const confirmado = await this.mensagem.confirmar(
      'Abrir votação',
      `A eleição de ${this.descricao(e)} será aberta e os eleitores poderão votar. ` +
        'Esta ação não pode ser desfeita.',
      'Abrir',
    );
    if (confirmado) {
      this.executar(this.eleicaoService.abrir(e.id), 'Votação aberta.');
    }
  }

  async encerrar(): Promise<void> {
    const e = this.eleicao();
    const confirmado = await this.mensagem.confirmar(
      'Encerrar votação',
      `A votação de ${this.descricao(e)} será encerrada. Nenhum voto poderá mais ser registrado ` +
        'e o resultado final será liberado. Esta ação não pode ser desfeita.',
      'Encerrar',
    );
    if (confirmado) {
      this.executar(this.eleicaoService.encerrar(e.id), 'Votação encerrada.');
    }
  }

  private descricao(e: Eleicao): string {
    return `${this.dataBr.transform(e.data)} (${e.turno}º turno)`;
  }

  private executar(chamada: Observable<Eleicao>, sucesso: string): void {
    this.executando.set(true);
    chamada.pipe(finalize(() => this.executando.set(false))).subscribe({
      next: (atualizada) => {
        // O novo status é o que a API devolveu, não um valor suposto pelo app.
        this.alterada.emit(atualizada);
        void this.mensagem.sucesso(sucesso);
      },
      error: (erro: ErroApi) => {
        if (!ehErroGlobal(erro)) {
          void this.mensagem.erro(erro.mensagem);
        }
        // 404: a eleição sumiu; 422: o status já não era o esperado. A página recarrega.
        if (erro.status === 404 || erro.status === 422) {
          this.desatualizada.emit();
        }
      },
    });
  }
}
