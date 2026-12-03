import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';

import { Perfil } from '../models/perfil';
import { AuthService } from '../services/auth.service';
import { MensagemService } from '../services/mensagem.service';
import { perfilGuard } from './perfil.guard';
import { visitanteGuard } from './visitante.guard';

describe('guards', () => {
  let token: string | null;
  let perfil: Perfil | null;
  const mensagem = { erro: vi.fn(() => Promise.resolve()) };

  beforeEach(() => {
    token = null;
    perfil = null;
    mensagem.erro.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { token: () => token, perfil: () => perfil } },
        { provide: MensagemService, useValue: mensagem },
      ],
    });
  });

  function rodar(guard: ReturnType<typeof perfilGuard>): unknown {
    return TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );
  }

  function url(resultado: unknown): string {
    expect(resultado).toBeInstanceOf(UrlTree);
    return TestBed.inject(Router).serializeUrl(resultado as UrlTree);
  }

  it('sem sessão manda para o login', () => {
    expect(url(rodar(perfilGuard('CHEFE_SECAO')))).toBe('/login');
  });

  it('perfil permitido passa', () => {
    token = 't';
    perfil = 'ELEITOR';
    expect(rodar(perfilGuard('ELEITOR'))).toBe(true);
    expect(rodar(perfilGuard('CHEFE_SECAO', 'ELEITOR', 'CANDIDATO'))).toBe(true);
  });

  it('perfil errado volta para a própria home com aviso', () => {
    token = 't';
    perfil = 'CHEFE_SECAO';
    expect(url(rodar(perfilGuard('ELEITOR')))).toBe('/chefe/home');
    expect(mensagem.erro).toHaveBeenCalled();
  });

  it('login com sessão ativa vai para a home do perfil', () => {
    token = 't';
    perfil = 'CANDIDATO';
    expect(url(rodar(visitanteGuard))).toBe('/candidato/home');
  });

  it('login sem sessão abre normalmente', () => {
    expect(rodar(visitanteGuard)).toBe(true);
  });
});
