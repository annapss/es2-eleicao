// Configuração usada no build de produção (APK).
// O endereço da API vem de api.config.ts, que fica fora do Git.

import { API_URL } from './api.config';

export const environment = {
  production: true,
  apiUrl: API_URL,
};
