import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { Observable, Subscription, finalize, forkJoin, of, switchMap } from 'rxjs';

import { Candidato } from '../../../models/candidato';
import { CARGOS, Cargo, ROTULO_CARGO } from '../../../models/cargo';
import { DESCRICAO_STATUS, Eleicao, ROTULO_STATUS } from '../../../models/eleicao';
import { paraErroApi } from '../../../models/erro-api';
import { CandidatosPorCargo, SituacaoPorCargo, SituacaoVoto, VotacaoService } from '../../../services/votacao.service';

const ACESSO_NEGADO = 'Somente eleitores cadastrados podem votar. Entre com uma conta de eleitor.';
const FALHA_CONEXAO = 'Não foi possível conectar ao servidor. Verifique sua conexão.';
const REGISTRO_INCERTO = `${FALHA_CONEXAO} Atualize a situação do voto antes de tentar novamente.`;
const VOTO_DUPLICADO = 'Você já registrou um voto para este cargo. Atualize para consultar a situação.';
const SESSAO_EXPIRADA = 'Sua sessão expirou. Entre novamente para votar.';
const MENSAGENS_CONSULTA: Partial<Record<number, string>> = {
  0: FALHA_CONEXAO,
  401: SESSAO_EXPIRADA,
  403: ACESSO_NEGADO,
};
const MENSAGENS_BLOQUEIO: Partial<Record<number, string>> = {
  0: REGISTRO_INCERTO,
  409: VOTO_DUPLICADO,
};

type EscolhaVoto =
  | { tipo: 'CANDIDATO'; candidato: Candidato }
  | { tipo: 'BRANCO' }
  | { tipo: 'NULO' };

@Component({
  selector: 'app-votacao',
  templateUrl: './votacao.page.html',
  styles: `
    .cartao + .cartao { margin-top: 16px; }
    .opcoes { display: grid; gap: 8px; }
    .entrada-numero { margin-top: 12px; }
    .erro-registro { color: var(--ion-color-danger); }
  `,
  standalone: false,
})
export class VotacaoPage {
  private readonly servico = inject(VotacaoService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly rota = inject(ActivatedRoute);
  private consulta?: Subscription;
  private envio?: Subscription;

  readonly eleicoes = signal<Eleicao[]>([]);
  readonly eleicao = signal<Eleicao | undefined>(undefined);
  readonly carregando = signal(true);
  readonly erro = signal<string | null>(null);
  readonly eleicaoFechada = signal(false);
  private readonly candidatos = signal<CandidatosPorCargo>({});
  readonly situacoes = signal<SituacaoPorCargo>({});
  readonly grupos = computed(() => CARGOS.map((cargo) => {
    const candidatos = this.candidatos()[cargo] ?? [];
    const tamanhos = [...new Set(candidatos.map((candidato) => String(candidato.numero).length))]
      .sort((a, b) => a - b);
    return { cargo, titulo: ROTULO_CARGO[cargo], candidatos, tamanhos };
  }).filter((grupo) => grupo.candidatos.length > 0 || this.situacoes()[grupo.cargo]));

  readonly escolhas = signal<Partial<Record<Cargo, EscolhaVoto>>>({});
  readonly numeros = signal<Partial<Record<Cargo, string>>>({});
  readonly emRevisao = signal<Cargo | null>(null);
  readonly enviando = signal(false);
  readonly erroEnvio = signal<string | null>(null);
  readonly bloqueiosRegistro = signal<Partial<Record<Cargo, string>>>({});

  readonly rotulos = ROTULO_STATUS;
  readonly descricaoStatus = DESCRICAO_STATUS;

  ionViewWillEnter(): void {
    const id = Number(this.rota.snapshot.queryParamMap.get('eleicaoId'));
    this.carregar(id || undefined);
  }

  ionViewWillLeave(): void {
    this.consulta?.unsubscribe();
    this.envio?.unsubscribe();
    this.limparEscolhas();
    this.situacoes.set({});
    this.bloqueiosRegistro.set({});
  }

  carregar(idEleicao?: number): void {
    if (this.enviando()) return;
    const idAnterior = idEleicao ?? this.eleicao()?.id;
    this.consultar(this.servico.listarEleicoes().pipe(
      switchMap((eleicoes) => {
        const ordenadas = [...eleicoes].sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id);
        this.eleicoes.set(ordenadas);
        const selecionada = ordenadas.find((e) => e.id === idAnterior)
          ?? ordenadas.find((e) => e.status === 'ABERTA')
          ?? ordenadas[0];
        return this.dadosDaEleicao(selecionada);
      }),
    ));
  }

  selecionar(evento: CustomEvent<{ value: number }>): void {
    if (this.enviando()) return;
    const eleicao = this.eleicoes().find((e) => e.id === evento.detail.value);
    this.consultar(this.dadosDaEleicao(eleicao));
  }

  escolher(candidato: Candidato): void {
    if (!this.podeEditar(candidato.cargo)) return;
    if (!this.candidatos()[candidato.cargo]?.some((opcao) => opcao.id === candidato.id)) return;
    this.definirEscolha(candidato.cargo, { tipo: 'CANDIDATO', candidato }, String(candidato.numero));
  }

  escolherBranco(cargo: Cargo): void {
    if (!this.podeEditar(cargo) || !this.candidatos()[cargo]?.length) return;
    this.definirEscolha(cargo, { tipo: 'BRANCO' }, '');
  }

  digitarNumero(cargo: Cargo, numero: string): void {
    if (!this.podeEditar(cargo)) return;
    const grupo = this.grupos().find((item) => item.cargo === cargo);
    if (!grupo || !/^\d+$/.test(numero) || !grupo.tamanhos.includes(numero.length)) {
      this.definirEscolha(cargo, undefined, numero);
      return;
    }
    const candidato = grupo.candidatos.find((item) => String(item.numero) === numero);
    this.definirEscolha(cargo, candidato ? { tipo: 'CANDIDATO', candidato } : { tipo: 'NULO' }, numero);
  }

  private definirEscolha(cargo: Cargo, escolha: EscolhaVoto | undefined, numero: string): void {
    this.escolhas.update((escolhas) => ({ ...escolhas, [cargo]: escolha }));
    this.numeros.update((numeros) => ({ ...numeros, [cargo]: numero }));
  }

  revisar(cargo: Cargo): void {
    if (!this.podeVotar() || this.situacoes()[cargo] === 'CONFIRMADO' || this.bloqueiosRegistro()[cargo]) return;
    if (this.situacoes()[cargo] !== 'PENDENTE' && (!this.podeRegistrar(cargo) || !this.escolhas()[cargo])) return;
    this.erroEnvio.set(null);
    this.emRevisao.set(cargo);
  }

  voltarDaRevisao(): void {
    if (this.enviando()) return;
    this.emRevisao.set(null);
    this.erroEnvio.set(null);
  }

  registrar(cargo: Cargo): void {
    const eleicao = this.eleicao();
    const escolha = this.escolhas()[cargo];
    if (!eleicao || !escolha || this.emRevisao() !== cargo || !this.podeRegistrar(cargo)) return;
    const requisicao = escolha.tipo === 'CANDIDATO'
      ? this.servico.registrar(eleicao.id, cargo, escolha.candidato.id)
      : this.servico.registrarInvalido(eleicao.id, cargo, escolha.tipo);
    this.enviar(requisicao, cargo, 'PENDENTE');
  }

  confirmar(cargo: Cargo): void {
    const eleicao = this.eleicao();
    if (!eleicao || this.emRevisao() !== cargo || this.situacoes()[cargo] !== 'PENDENTE' || !this.podeVotar()) {
      return;
    }
    this.enviar(this.servico.confirmar(eleicao.id, cargo), cargo, 'CONFIRMADO');
  }

  private enviar(requisicao: Observable<void>, cargo: Cargo, situacao: SituacaoVoto): void {
    this.erroEnvio.set(null);
    this.enviando.set(true);
    this.envio = requisicao.pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.enviando.set(false)),
    ).subscribe({
      next: () => this.concluirEnvio(cargo, situacao),
      error: (falha: unknown) => {
        const erro = paraErroApi(falha);
        if (erro.status === 409 && situacao === 'CONFIRMADO') {
          // A confirmação anterior pode ter sido processada sem que a resposta chegasse.
          this.concluirEnvio(cargo, situacao);
          return;
        }
        if (this.tratarVotacaoIndisponivel(erro.status)) return;
        if (situacao === 'PENDENTE' && (erro.status === 409 || erro.status === 0 || erro.status >= 500)) {
          const mensagem = MENSAGENS_BLOQUEIO[erro.status]
            ?? 'Não foi possível verificar o registro. Atualize a situação do voto antes de tentar novamente.';
          this.bloqueiosRegistro.update((bloqueios) => ({ ...bloqueios, [cargo]: mensagem }));
          this.definirEscolha(cargo, undefined, '');
          this.emRevisao.set(null);
        } else {
          this.erroEnvio.set(erro.status === 0 ? FALHA_CONEXAO : 'Não foi possível enviar o voto. Tente novamente.');
        }
      },
    });
  }

  private concluirEnvio(cargo: Cargo, situacao: SituacaoVoto): void {
    this.situacoes.update((situacoes) => ({ ...situacoes, [cargo]: situacao }));
    this.definirEscolha(cargo, undefined, '');
    this.emRevisao.set(null);
  }

  private tratarVotacaoIndisponivel(status: number): boolean {
    if (status === 422) {
      this.eleicaoFechada.set(true);
    } else if (status === 401 || status === 403) {
      this.erro.set(status === 403 ? ACESSO_NEGADO : SESSAO_EXPIRADA);
    } else {
      return false;
    }
    this.limparEscolhas();
    return true;
  }

  private podeEditar(cargo: Cargo): boolean {
    return this.emRevisao() === null && this.podeRegistrar(cargo);
  }

  private podeRegistrar(cargo: Cargo): boolean {
    return this.podeVotar() && !this.situacoes()[cargo]
      && !this.bloqueiosRegistro()[cargo];
  }

  private podeVotar(): boolean {
    return this.eleicao()?.status === 'ABERTA'
      && !this.carregando() && !this.eleicaoFechada() && !this.enviando() && !this.erro();
  }

  private limparEscolhas(): void {
    this.escolhas.set({});
    this.numeros.set({});
    this.emRevisao.set(null);
    this.erroEnvio.set(null);
  }

  private dadosDaEleicao(eleicao: Eleicao | undefined) {
    this.eleicao.set(eleicao);
    return eleicao?.status === 'ABERTA'
      ? forkJoin({
        candidatos: this.servico.listarCandidatos(eleicao.id),
        situacoes: this.servico.consultarSituacao(eleicao.id),
      })
      : of({ candidatos: {}, situacoes: {} });
  }

  private consultar(requisicao: Observable<{ candidatos: CandidatosPorCargo; situacoes: SituacaoPorCargo }>): void {
    this.consulta?.unsubscribe();
    this.carregando.set(true);
    this.candidatos.set({});
    this.situacoes.set({});
    this.bloqueiosRegistro.set({});
    this.limparEscolhas();
    this.erro.set(null);
    this.eleicaoFechada.set(false);

    this.consulta = requisicao.pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.carregando.set(false)),
    ).subscribe({
      next: ({ candidatos, situacoes }) => {
        this.candidatos.set(candidatos);
        this.situacoes.set(situacoes);
      },
      error: (falha: unknown) => {
        const erro = paraErroApi(falha);
        if (erro.status === 422) {
          this.eleicaoFechada.set(true);
        } else {
          this.erro.set(MENSAGENS_CONSULTA[erro.status]
            ?? 'Não foi possível consultar a votação. Tente novamente.');
        }
      },
    });
  }
}
