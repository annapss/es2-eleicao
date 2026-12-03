import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { HOME_DO_PERFIL } from '../models/perfil';
import { AuthService } from '../services/auth.service';

/** Na tela de login: quem já está logado vai direto para a home do seu perfil. */
export const visitanteGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const perfil = auth.perfil();
  if (auth.token() && perfil) {
    return inject(Router).parseUrl(HOME_DO_PERFIL[perfil]);
  }
  return true;
};
