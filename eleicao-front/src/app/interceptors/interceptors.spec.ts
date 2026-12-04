import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';

import { environment } from '../../environments/environment';
import { ErroApi } from '../models/erro-api';
import { ApiService } from '../services/api.service';
import { AuthService } from '../services/auth.service';
import { MensagemService } from '../services/mensagem.service';
import { authInterceptor } from './auth.interceptor';
import { MENSAGEM_ACESSO_NEGADO, MENSAGEM_SESSAO_EXPIRADA, erroInterceptor } from './erro.interceptor';

describe('interceptors', () => {
  let api: ApiService;
  let http: HttpTestingController;
  let token: string | null;
  const auth = {
    token: () => token,
    encerrarSessao: vi.fn(() => Promise.resolve()),
  };
  const mensagem = { erro: vi.fn(() => Promise.resolve()) };

  beforeEach(() => {
    token = null;
    auth.encerrarSessao.mockClear();
    mensagem.erro.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor, erroInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: auth },
        { provide: MensagemService, useValue: mensagem },
      ],
    });
    api = TestBed.inject(ApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  /** Faz um GET que falha com o status dado e devolve o erro que chega na tela. */
  async function erroDoGet(
    status: number, corpo: object | null = null, erroNaTela = false, avisosNaTela = false,
  ): Promise<ErroApi> {
    const resposta = firstValueFrom(api.get('/eleicoes', undefined, { erroNaTela, avisosNaTela }));
    const req = http.expectOne(`${environment.apiUrl}/eleicoes`);
    if (status === 0) {
      req.error(new ProgressEvent('error'));
    } else {
      req.flush(corpo, { status, statusText: 'erro' });
    }
    return resposta.then(
      () => {
        throw new Error('deveria ter falhado');
      },
      (e: ErroApi) => e,
    );
  }

  it('envia o token no header Authorization quando há sessão', () => {
    token = 'abc';
    void firstValueFrom(api.get('/eleicoes'));
    const req = http.expectOne(`${environment.apiUrl}/eleicoes`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer abc');
    req.flush([]);
  });

  it('não envia Authorization sem sessão', () => {
    void firstValueFrom(api.get('/eleicoes'));
    const req = http.expectOne(`${environment.apiUrl}/eleicoes`);
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush([]);
  });

  it('falha de comunicação (status 0) mostra toast', async () => {
    const erro = await erroDoGet(0);
    expect(erro.status).toBe(0);
    expect(mensagem.erro).toHaveBeenCalledWith(erro.mensagem);
  });

  it('401 encerra a sessão', async () => {
    await erroDoGet(401);
    expect(auth.encerrarSessao).toHaveBeenCalledWith(MENSAGEM_SESSAO_EXPIRADA);
  });

  it('403 mostra acesso negado', async () => {
    await erroDoGet(403);
    expect(mensagem.erro).toHaveBeenCalledWith(MENSAGEM_ACESSO_NEGADO);
  });

  it('404 chega na tela como ErroApi, sem toast', async () => {
    const erro = await erroDoGet(404, { status: 404, mensagem: 'Eleitor não encontrado' });
    expect(erro).toEqual({ status: 404, mensagem: 'Eleitor não encontrado' });
    expect(mensagem.erro).not.toHaveBeenCalled();
  });

  it('com erroNaTela, nenhum efeito global acontece', async () => {
    await erroDoGet(401, null, true);
    await erroDoGet(0, null, true);
    expect(auth.encerrarSessao).not.toHaveBeenCalled();
    expect(mensagem.erro).not.toHaveBeenCalled();
  });

  it('permite avisos na tela e ainda encerra a sessão no 401', async () => {
    await erroDoGet(0, null, false, true);
    await erroDoGet(403, null, false, true);
    expect(mensagem.erro).not.toHaveBeenCalled();
    await erroDoGet(401, null, false, true);
    expect(auth.encerrarSessao).toHaveBeenCalledWith(MENSAGEM_SESSAO_EXPIRADA);
  });
});
