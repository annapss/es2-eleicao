import { Component, computed, inject } from '@angular/core';

import { ITENS_MENU } from './menu';
import { ROTULO_PERFIL } from './models/perfil';
import { AuthService } from './services/auth.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: false,
})
export class AppComponent {
  readonly auth = inject(AuthService);

  /** Itens do menu permitidos para o perfil logado. */
  readonly itensMenu = computed(() => {
    const perfil = this.auth.perfil();
    return perfil ? ITENS_MENU.filter((item) => item.perfis.includes(perfil)) : [];
  });

  readonly rotuloPerfil = computed(() => {
    const perfil = this.auth.perfil();
    return perfil ? ROTULO_PERFIL[perfil] : '';
  });

  sair(): void {
    void this.auth.sair();
  }
}
