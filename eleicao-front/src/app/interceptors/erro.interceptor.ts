import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';

import { paraErroApi } from '../models/erro-api';
import { AVISOS_TRATADOS_NA_TELA, ERRO_TRATADO_NA_TELA } from '../services/api.service';
import { AuthService } from '../services/auth.service';
import { MensagemService } from '../services/mensagem.service';

export const MENSAGEM_SESSAO_EXPIRADA = 'Sua sessão expirou. Entre novamente.';
export const MENSAGEM_ACESSO_NEGADO = 'Acesso negado: seu perfil não pode fazer esta operação.';

/**
 * Trata os erros da API em um só lugar.
 *
 * Todo erro chega na tela como ErroApi ({status, mensagem}). Antes disso:
 *   0   (API fora do ar / sem rede) → toast de falha de comunicação
 *   401 (token ausente ou expirado) → encerra a sessão e volta ao login
 *   403 (perfil sem permissão)      → toast de acesso negado
 *   404, 400, 409, 422              → sem toast: a tela mostra a mensagem (ex.: app-lista-vazia no 404)
 *
 * Requisições marcadas com ERRO_TRATADO_NA_TELA (ex.: login) não têm esses efeitos globais.
 */
export const erroInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const mensagem = inject(MensagemService);

  return next(req).pipe(
    catchError((erro: unknown) => {
      const erroApi = paraErroApi(erro);

      if (erro instanceof HttpErrorResponse && !req.context.get(ERRO_TRATADO_NA_TELA)) {
        const avisosNaTela = req.context.get(AVISOS_TRATADOS_NA_TELA);
        switch (erro.status) {
          case 0:
            if (!avisosNaTela) void mensagem.erro(erroApi.mensagem);
            break;
          case 401:
            void auth.encerrarSessao(MENSAGEM_SESSAO_EXPIRADA);
            break;
          case 403:
            if (!avisosNaTela) void mensagem.erro(MENSAGEM_ACESSO_NEGADO);
            break;
        }
      }

      return throwError(() => erroApi);
    }),
  );
};
