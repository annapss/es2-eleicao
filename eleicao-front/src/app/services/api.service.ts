import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpContext, HttpContextToken, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';

/**
 * Marca uma requisição cujo erro é mostrado pela própria tela.
 * Com ela, o erroInterceptor não mostra toast nem trata o 401 como sessão expirada
 * (ex.: no login, 401 significa usuário ou senha errados).
 */
export const ERRO_TRATADO_NA_TELA = new HttpContextToken<boolean>(() => false);

export const AVISOS_TRATADOS_NA_TELA = new HttpContextToken<boolean>(() => false);

export interface OpcoesApi {
  /** A tela mostra o erro sozinha: desliga os avisos globais do erroInterceptor. */
  erroNaTela?: boolean;
  /** A tela mostra os avisos, mas o interceptor continua tratando a sessão expirada. */
  avisosNaTela?: boolean;
}

type Parametros = Record<string, string | number | boolean | null | undefined>;

/**
 * Ponto único de comunicação com o back-end.
 *
 * Os caminhos são relativos a environment.apiUrl (que já termina em /api):
 *   api.get<Eleicao[]>('/eleicoes')
 *   api.post<Eleitor>('/eleitores', dados)
 *
 * O token é enviado pelo authInterceptor e os erros chegam como ErroApi
 * ({status, mensagem}), convertidos pelo erroInterceptor.
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  get<T>(caminho: string, params?: Parametros, opcoes?: OpcoesApi): Observable<T> {
    return this.http.get<T>(this.url(caminho), {
      params: this.parametros(params),
      context: this.contexto(opcoes),
    });
  }

  post<T>(caminho: string, corpo?: unknown, opcoes?: OpcoesApi): Observable<T> {
    return this.http.post<T>(this.url(caminho), corpo ?? null, { context: this.contexto(opcoes) });
  }

  put<T>(caminho: string, corpo: unknown, opcoes?: OpcoesApi): Observable<T> {
    return this.http.put<T>(this.url(caminho), corpo, { context: this.contexto(opcoes) });
  }

  delete<T = void>(caminho: string, opcoes?: OpcoesApi): Observable<T> {
    return this.http.delete<T>(this.url(caminho), { context: this.contexto(opcoes) });
  }

  private url(caminho: string): string {
    return environment.apiUrl + (caminho.startsWith('/') ? caminho : '/' + caminho);
  }

  /** Ignora parâmetros vazios (ex.: filtro não escolhido). */
  private parametros(params?: Parametros): HttpParams {
    let resultado = new HttpParams();
    for (const [chave, valor] of Object.entries(params ?? {})) {
      if (valor !== null && valor !== undefined && valor !== '') {
        resultado = resultado.set(chave, String(valor));
      }
    }
    return resultado;
  }

  private contexto(opcoes?: OpcoesApi): HttpContext {
    return new HttpContext()
      .set(ERRO_TRATADO_NA_TELA, opcoes?.erroNaTela ?? false)
      .set(AVISOS_TRATADOS_NA_TELA, opcoes?.avisosNaTela ?? false);
  }
}
