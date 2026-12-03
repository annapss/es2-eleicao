import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { HOME_DO_PERFIL, Perfil } from '../models/perfil';
import { AuthService } from '../services/auth.service';
import { MensagemService } from '../services/mensagem.service';

/**
 * Libera a rota só para os perfis informados.
 *   - Sem sessão (ou token expirado): vai para o login.
 *   - Perfil não permitido: avisa "Acesso negado" e volta para a home do próprio perfil.
 *
 * Uso no grupo de rotas de um perfil (vale para todas as telas filhas):
 *   { path: 'chefe', canActivateChild: [perfilGuard('CHEFE_SECAO')], children: [...] }
 * Tela aberta a mais de um perfil:
 *   { path: 'resultado', canActivate: [perfilGuard('CHEFE_SECAO', 'ELEITOR', 'CANDIDATO')], ... }
 */
export function perfilGuard(...perfis: Perfil[]): CanActivateFn {
  return () => {
    const auth = inject(AuthService);
    const router = inject(Router);

    if (!auth.token()) {
      return router.createUrlTree(['/login']);
    }

    const perfil = auth.perfil();
    if (perfil && perfis.includes(perfil)) {
      return true;
    }

    void inject(MensagemService).erro('Acesso negado: esta tela não é do seu perfil.');
    return router.parseUrl(perfil ? HOME_DO_PERFIL[perfil] : '/login');
  };
}
