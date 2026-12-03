import { Component, computed, inject } from '@angular/core';
import { NavController } from '@ionic/angular/lazy';

import { AuthService } from '../services/auth.service';
import { ROTULO_PERFIL } from '../models/perfil';

/**
 * Página provisória mostrada após o login, só para conferir a sessão.
 * Na FE-05 ela é substituída pelas homes de cada perfil (chefe, eleitor, candidato).
 */
@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: false,
})
export class HomePage {
  private readonly auth = inject(AuthService);
  private readonly nav = inject(NavController);

  readonly sessao = this.auth.sessao;
  readonly rotuloPerfil = computed(() => {
    const perfil = this.auth.perfil();
    return perfil ? ROTULO_PERFIL[perfil] : '';
  });
  readonly expiraEm = computed(() => {
    const s = this.sessao();
    return s ? new Date(s.expiraEm) : null;
  });

  ionViewWillEnter(): void {
    // Até a FE-05 (guards), a própria página manda quem não está logado para o login.
    if (!this.auth.estaLogado()) {
      void this.nav.navigateRoot('/login');
    }
  }

  async sair(): Promise<void> {
    await this.auth.logout();
    await this.nav.navigateRoot('/login');
  }
}
