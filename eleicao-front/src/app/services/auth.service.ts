import { Injectable, computed, inject, signal } from '@angular/core';
import { NavController } from '@ionic/angular/lazy';
import { Preferences } from '@capacitor/preferences';
import { firstValueFrom } from 'rxjs';

import { ehPerfil } from '../models/perfil';
import { LoginRequest, Sessao, TokenResponse } from '../models/sessao';
import { ApiService } from './api.service';
import { MensagemService } from './mensagem.service';

const CHAVE_SESSAO = 'eleicao.sessao';

/**
 * Lê o payload de um JWT (sem validar a assinatura, que é papel do back-end)
 * e monta a sessão. O back-end coloca o id do usuário em `sub`, o perfil em
 * `perfil` e a expiração em `exp` (segundos).
 * Devolve null se o token estiver malformado.
 */
export function sessaoDoToken(token: string): Sessao | null {
  try {
    const partes = token.split('.');
    if (partes.length !== 3) return null;
    const base64 = partes[1].replace(/-/g, '+').replace(/_/g, '/');
    const preenchido = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const bytes = Uint8Array.from(atob(preenchido), (c) => c.charCodeAt(0));
    const payload = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;

    const perfil = payload['perfil'];
    const usuarioId = Number(payload['sub']);
    const exp = Number(payload['exp']);
    if (!ehPerfil(perfil) || !Number.isFinite(usuarioId) || !Number.isFinite(exp)) return null;

    return { token, perfil, usuarioId, expiraEm: exp * 1000 };
  } catch {
    return null;
  }
}

/**
 * Autenticação: login na API, sessão em memória (signal) e no armazenamento do app
 * (Capacitor Preferences, que usa o SharedPreferences no Android e o localStorage no navegador).
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly nav = inject(NavController);
  private readonly mensagem = inject(MensagemService);
  private readonly _sessao = signal<Sessao | null>(null);
  private encerrando = false;

  /** Sessão atual (null quando não há usuário logado). */
  readonly sessao = this._sessao.asReadonly();
  readonly estaLogado = computed(() => this._sessao() !== null);
  readonly perfil = computed(() => this._sessao()?.perfil ?? null);

  /** Token para o header Authorization, ou null se a sessão expirou. */
  token(): string | null {
    const s = this._sessao();
    if (!s) return null;
    if (s.expiraEm <= Date.now()) {
      void this.logout();
      return null;
    }
    return s.token;
  }

  /** Recupera a sessão salva. Chamado uma vez na inicialização do app. */
  async carregarSessao(): Promise<void> {
    const { value } = await Preferences.get({ key: CHAVE_SESSAO });
    if (!value) return;
    try {
      const salva = JSON.parse(value) as Sessao;
      const sessao = sessaoDoToken(salva.token);
      if (sessao && sessao.expiraEm > Date.now()) {
        this._sessao.set(sessao);
        return;
      }
    } catch {
      // valor corrompido: descarta abaixo
    }
    await Preferences.remove({ key: CHAVE_SESSAO });
  }

  /**
   * Faz login na API e guarda a sessão.
   * Rejeita com um ErroApi (401, falha de rede etc.) para a tela de login mostrar.
   * O erro é tratado pela tela, então o erroInterceptor não mostra toast nem redireciona.
   */
  async login(dados: LoginRequest): Promise<Sessao> {
    const resposta = await firstValueFrom(
      this.api.post<TokenResponse>('/auth/login', dados, { erroNaTela: true }),
    );
    const sessao = sessaoDoToken(resposta.token);
    if (!sessao) {
      throw new Error('Token recebido da API é inválido.');
    }
    await Preferences.set({ key: CHAVE_SESSAO, value: JSON.stringify(sessao) });
    this._sessao.set(sessao);
    return sessao;
  }

  /** Limpa a sessão local (memória e armazenamento), sem navegar. */
  async logout(): Promise<void> {
    this._sessao.set(null);
    await Preferences.remove({ key: CHAVE_SESSAO });
  }

  /**
   * Logout pedido pelo usuário: limpa a sessão e volta ao login.
   * navigateRoot zera a pilha de navegação, então o botão voltar não reabre a tela anterior.
   */
  async sair(): Promise<void> {
    await this.logout();
    await this.nav.navigateRoot('/login', { replaceUrl: true });
  }

  /**
   * Sessão encerrada pelo sistema (ex.: a API respondeu 401 porque o token expirou).
   * Se várias requisições falharem juntas, só a primeira mostra a mensagem.
   */
  async encerrarSessao(motivo: string): Promise<void> {
    if (this.encerrando) return;
    this.encerrando = true;
    try {
      await this.sair();
      await this.mensagem.aviso(motivo);
    } finally {
      this.encerrando = false;
    }
  }
}
