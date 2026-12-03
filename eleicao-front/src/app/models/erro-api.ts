import { HttpErrorResponse } from '@angular/common/http';

/** Corpo de erro do back-end (record ErroResposta). */
export interface ErroResposta {
  status: number;
  mensagem: string;
}

/** Erro já tratado, pronto para ser exibido na tela. */
export interface ErroApi {
  /** Código HTTP. 0 significa que a API não respondeu (fora do ar ou sem rede). */
  status: number;
  mensagem: string;
}

const MENSAGENS_PADRAO: Record<number, string> = {
  0: 'Não foi possível conectar ao servidor. Verifique sua conexão e se a API está no ar.',
  400: 'Dados inválidos.',
  401: 'Usuário ou senha inválidos.',
  403: 'Acesso negado.',
  404: 'Dado não encontrado.',
  409: 'Conflito: o registro já existe ou está em uso.',
  422: 'Operação não permitida pelas regras da eleição.',
};

/**
 * Erros que o erroInterceptor já avisa sozinho (toast ou volta ao login):
 * 0 (falha de comunicação), 401 (sessão expirada) e 403 (acesso negado).
 * A tela usa isto para não mostrar a mesma mensagem de novo.
 */
export function ehErroGlobal(erro: ErroApi): boolean {
  return erro.status === 0 || erro.status === 401 || erro.status === 403;
}

/** Indica se o valor já é um ErroApi (o erroInterceptor entrega os erros assim). */
export function ehErroApi(valor: unknown): valor is ErroApi {
  return (
    typeof valor === 'object' &&
    valor !== null &&
    !(valor instanceof HttpErrorResponse) &&
    typeof (valor as ErroApi).status === 'number' &&
    typeof (valor as ErroApi).mensagem === 'string'
  );
}

/**
 * Converte qualquer erro em um ErroApi com mensagem legível.
 * Aceita o HttpErrorResponse do HttpClient ou um ErroApi já convertido pelo erroInterceptor.
 */
export function paraErroApi(erro: unknown): ErroApi {
  if (ehErroApi(erro)) {
    return erro;
  }
  if (erro instanceof HttpErrorResponse) {
    const corpo = erro.error as Partial<ErroResposta> | null;
    const mensagemApi = corpo && typeof corpo.mensagem === 'string' ? corpo.mensagem : '';
    return {
      status: erro.status,
      mensagem:
        erro.status !== 0 && mensagemApi
          ? mensagemApi
          : (MENSAGENS_PADRAO[erro.status] ?? 'Ocorreu um erro inesperado. Tente novamente.'),
    };
  }
  return { status: -1, mensagem: 'Ocorreu um erro inesperado. Tente novamente.' };
}
