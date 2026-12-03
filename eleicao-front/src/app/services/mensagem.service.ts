import { Injectable, inject } from '@angular/core';
import { AlertController, ToastController } from '@ionic/angular/lazy';

type TipoMensagem = 'sucesso' | 'erro' | 'aviso';

const ESTILO: Record<TipoMensagem, { cor: string; icone: string }> = {
  sucesso: { cor: 'success', icone: 'checkmark-circle-outline' },
  erro: { cor: 'danger', icone: 'alert-circle-outline' },
  aviso: { cor: 'warning', icone: 'warning-outline' },
};

/**
 * Mensagens rápidas (toasts) e confirmações (alerts) usadas em todo o app.
 *
 * Exemplos:
 *   this.mensagem.sucesso('Eleitor cadastrado.');
 *   if (await this.mensagem.confirmar('Excluir eleitor', 'Esta ação não pode ser desfeita.', 'Excluir')) { ... }
 */
@Injectable({ providedIn: 'root' })
export class MensagemService {
  private readonly toasts = inject(ToastController);
  private readonly alertas = inject(AlertController);
  private toastAtual: HTMLIonToastElement | null = null;

  sucesso(texto: string): Promise<void> {
    return this.mostrar('sucesso', texto);
  }

  erro(texto: string): Promise<void> {
    return this.mostrar('erro', texto);
  }

  aviso(texto: string): Promise<void> {
    return this.mostrar('aviso', texto);
  }

  /** Pede confirmação ao usuário. Resolve true se ele tocar no botão de confirmar. */
  async confirmar(titulo: string, texto: string, textoBotao = 'Confirmar'): Promise<boolean> {
    const alerta = await this.alertas.create({
      header: titulo,
      message: texto,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: textoBotao, role: 'confirm' },
      ],
    });
    await alerta.present();
    const { role } = await alerta.onDidDismiss();
    return role === 'confirm';
  }

  /** Mostra um toast, fechando o anterior para não empilhar mensagens. */
  private async mostrar(tipo: TipoMensagem, texto: string): Promise<void> {
    if (this.toastAtual) {
      await this.toastAtual.dismiss().catch(() => undefined);
    }
    const toast = await this.toasts.create({
      message: texto,
      color: ESTILO[tipo].cor,
      icon: ESTILO[tipo].icone,
      duration: 3000,
      position: 'bottom',
      buttons: [{ icon: 'close-outline', role: 'cancel' }],
    });
    this.toastAtual = toast;
    void toast.onDidDismiss().then(() => {
      if (this.toastAtual === toast) this.toastAtual = null;
    });
    await toast.present();
  }
}
