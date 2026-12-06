import { Component, computed, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';

import { Eleitor } from '../../../../models/eleitor';
import { ErroApi, ehErroGlobal } from '../../../../models/erro-api';
import { EleitorService } from '../../../../services/eleitor.service';
import { MensagemService } from '../../../../services/mensagem.service';

function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

@Component({
  selector: 'app-eleitores',
  templateUrl: './eleitores.page.html',
  styleUrl: './eleitores.page.scss',
  standalone: false,
})
export class EleitoresPage {
  private readonly eleitorService = inject(EleitorService);
  private readonly mensagem = inject(MensagemService);

  readonly eleitores = signal<Eleitor[]>([]);
  readonly busca = signal('');
  readonly carregando = signal(true);
  readonly erro = signal<ErroApi | null>(null);
  readonly excluindoId = signal<number | null>(null);

  readonly filtrados = computed(() => {
    const termo = normalizar(this.busca());
    if (!termo) return this.eleitores();
    const digitos = termo.replace(/\D/g, '');
    return this.eleitores().filter(
      (eleitor) =>
        normalizar(eleitor.nome).includes(termo) ||
        (digitos !== '' && (eleitor.cpf.includes(digitos) || eleitor.tituloEleitor.includes(digitos))),
    );
  });

  ionViewWillEnter(): void {
    this.carregar();
  }

  recarregar(evento: Event): void {
    this.carregar(() => void (evento.target as HTMLIonRefresherElement).complete());
  }

  buscar(evento: Event): void {
    this.busca.set((evento as CustomEvent<{ value?: string | null }>).detail.value ?? '');
  }

  carregar(aoTerminar?: () => void): void {
    this.erro.set(null);
    if (this.eleitores().length === 0) this.carregando.set(true);
    this.eleitorService
      .listar()
      .pipe(
        finalize(() => {
          this.carregando.set(false);
          aoTerminar?.();
        }),
      )
      .subscribe({
        next: (eleitores) =>
          this.eleitores.set([...eleitores].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))),
        error: (erro: ErroApi) => {
          this.eleitores.set([]);
          this.erro.set(erro);
        },
      });
  }

  async excluir(eleitor: Eleitor): Promise<void> {
    const confirmou = await this.mensagem.confirmar(
      'Excluir eleitor',
      `Excluir ${eleitor.nome} e remover seu acesso ao sistema? Esta ação não pode ser desfeita.`,
      'Excluir',
    );
    if (!confirmou) return;

    this.excluindoId.set(eleitor.id);
    this.eleitorService
      .excluir(eleitor.id)
      .pipe(finalize(() => this.excluindoId.set(null)))
      .subscribe({
        next: () => {
          void this.mensagem.sucesso('Eleitor excluído.');
          this.carregar();
        },
        error: (erro: ErroApi) => {
          if (ehErroGlobal(erro)) return;
          void this.mensagem.erro(erro.mensagem);
          if (erro.status === 404) this.carregar();
        },
      });
  }
}
