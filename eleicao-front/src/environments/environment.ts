// Configuração usada em desenvolvimento (ionic serve).
// `ng build --configuration production` troca este arquivo por environment.prod.ts.
//
// O endereço da API vem de api.config.ts, que fica fora do Git.

import { API_URL } from './api.config';

export const environment = {
  production: false,
  apiUrl: API_URL,
};
