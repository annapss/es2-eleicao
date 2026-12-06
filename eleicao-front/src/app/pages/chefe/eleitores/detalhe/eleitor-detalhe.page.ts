import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { NavController } from '@ionic/angular/lazy';
import { finalize } from 'rxjs';

import { Eleitor } from '../../../../models/eleitor';
import { ErroApi, ehErroGlobal } from '../../../../models/erro-api';
import { EleitorService } from '../../../../services/eleitor.service';
import { MensagemService } from '../../../../services/mensagem.service';

@Component({
  selector: 'app-eleitor-detalhe',
  templateUrl: './eleitor-detalhe.page.html',
  styleUrl: './eleitor-detalhe.page.scss',
  standalone: false,
})
export class EleitorDetalhePage {
  private readonly eleitorService = inject(EleitorService);
  private readonly mensagem = inject(MensagemService);
  private readonly nav = inject(NavController);
  private readonly rota = inject(ActivatedRoute);

  readonly eleitor = signal<Eleitor | null>(null);
  readonly carregando = signal(true);
  readonly excluindo = signal(false);
  readonly erro = signal<ErroApi | null>(null);
  readonly naoEncontrado = computed(() => this.erro()?.status === 404);

  ionViewWillEnter(): void {
    this.carregar();
  }

  recarregar(evento: Event): void {
    this.carregar(() => void (evento.target as HTMLIonRefresherElement).complete());
  }

  carregar(aoTerminar?: () => void): void {
    const id = Number(this.rota.snapshot.paramMap.get('id'));
    this.erro.set(null);

    if (!Number.isInteger(id) || id <= 0) {
      this.eleitor.set(null);
      this.erro.set({ status: 404, mensagem: 'Eleitor não encontrado' });
      this.carregando.set(false);
      aoTerminar?.();
      return;
    }

    if (!this.eleitor() || this.eleitor()!.id !== id) {
      this.eleitor.set(null);
      this.carregando.set(true);
    }
    this.eleitorService
      .buscar(id)
      .pipe(
        finalize(() => {
          this.carregando.set(false);
          aoTerminar?.();
        }),
      )
      .subscribe({
        next: (eleitor) => this.eleitor.set(eleitor),
        error: (erro: ErroApi) => {
          this.eleitor.set(null);
          this.erro.set(erro);
        },
      });
  }

  async excluir(): Promise<void> {
    const eleitor = this.eleitor();
    if (!eleitor) return;

    const confirmou = await this.mensagem.confirmar(
      'Excluir eleitor',
      `Excluir ${eleitor.nome} e remover seu acesso ao sistema? Esta ação não pode ser desfeita.`,
      'Excluir',
    );
    if (!confirmou) return;

    this.excluindo.set(true);
    this.eleitorService
      .excluir(eleitor.id)
      .pipe(finalize(() => this.excluindo.set(false)))
      .subscribe({
        next: () => {
          void this.mensagem.sucesso('Eleitor excluído.');
          void this.nav.navigateBack('/chefe/eleitores');
        },
        error: (erro: ErroApi) => {
          if (ehErroGlobal(erro)) return;
          if (erro.status === 404) {
            this.eleitor.set(null);
            this.erro.set(erro);
            return;
          }
          void this.mensagem.erro(erro.mensagem);
        },
      });
  }
}
