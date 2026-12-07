import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { NavController } from '@ionic/angular/lazy';
import { finalize, forkJoin, of } from 'rxjs';

import { Candidato, DadosCandidato, NovoCandidato } from '../../../../models/candidato';
import { CARGOS, Cargo, ROTULO_CARGO } from '../../../../models/cargo';
import { Eleicao } from '../../../../models/eleicao';
import { ErroApi, ehErroGlobal } from '../../../../models/erro-api';
import { Partido } from '../../../../models/partido';
import { CandidatoService } from '../../../../services/candidato.service';
import { EleicaoService } from '../../../../services/eleicao.service';
import { MensagemService } from '../../../../services/mensagem.service';
import { PartidoService } from '../../../../services/partido.service';

function dataHojeLocal(): string {
  const hoje = new Date();
  const mes = String(hoje.getMonth() + 1).padStart(2, '0');
  const dia = String(hoje.getDate()).padStart(2, '0');
  return `${hoje.getFullYear()}-${mes}-${dia}`;
}

function textoNaoVazio(controle: AbstractControl): ValidationErrors | null {
  return typeof controle.value === 'string' && controle.value.trim() ? null : { required: true };
}

function dataNascimentoNoPassado(controle: AbstractControl): ValidationErrors | null {
  return controle.value && controle.value >= dataHojeLocal() ? { dataNascimentoFutura: true } : null;
}

function numeroInteiroPositivo(controle: AbstractControl): ValidationErrors | null {
  const numero = Number(controle.value);
  return Number.isInteger(numero) && numero > 0 ? null : { numeroInvalido: true };
}

@Component({
  selector: 'app-candidato-form',
  templateUrl: './candidato-form.page.html',
  styleUrl: './candidato-form.page.scss',
  standalone: false,
})
export class CandidatoFormPage {
  private readonly candidatoService = inject(CandidatoService);
  private readonly eleicaoService = inject(EleicaoService);
  private readonly partidoService = inject(PartidoService);
  private readonly mensagem = inject(MensagemService);
  private readonly nav = inject(NavController);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder).nonNullable;

  readonly hoje = dataHojeLocal();
  readonly cargos = CARGOS;
  readonly rotuloCargo = ROTULO_CARGO;
  readonly partidos = signal<Partido[]>([]);
  readonly eleicoes = signal<Eleicao[]>([]);
  readonly candidatoId = signal<number | null>(null);
  readonly editando = signal(false);
  readonly carregando = signal(true);
  readonly enviando = signal(false);
  readonly erro = signal<string | null>(null);

  readonly form = this.fb.group({
    nome: ['', [Validators.required, textoNaoVazio]],
    dataNascimento: ['', [Validators.required, dataNascimentoNoPassado]],
    numero: [0, [Validators.required, numeroInteiroPositivo]],
    partidoId: [0, [Validators.required, Validators.min(1)]],
    cargo: this.fb.control<Cargo | ''>('', Validators.required),
    eleicaoId: [0, [Validators.required, Validators.min(1)]],
    login: ['', [Validators.required, textoNaoVazio]],
    senha: ['', [Validators.required, textoNaoVazio]],
  });

  ionViewWillEnter(): void {
    this.erro.set(null);
    this.carregando.set(true);

    const parametroId = this.route.snapshot.paramMap.get('id');
    const id = parametroId === null ? null : Number(parametroId);
    if (parametroId !== null && (id === null || !Number.isInteger(id) || id < 1)) {
      this.candidatoId.set(null);
      this.editando.set(true);
      this.erro.set('Candidato não encontrado.');
      this.carregando.set(false);
      return;
    }

    this.candidatoId.set(id);
    this.editando.set(id !== null);
    this.configurarCredenciais(id !== null);
    this.form.reset({
      nome: '',
      dataNascimento: '',
      numero: 0,
      partidoId: 0,
      cargo: '',
      eleicaoId: 0,
      login: '',
      senha: '',
    });

    forkJoin({
      partidos: this.partidoService.listar(),
      eleicoes: this.eleicaoService.listar(),
      candidato: id === null ? of(null) : this.candidatoService.buscar(id),
    })
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: ({ partidos, eleicoes, candidato }) => {
          this.partidos.set(partidos);
          this.eleicoes.set(eleicoes.filter((eleicao) => eleicao.status === 'AGENDADA'));
          if (id === null) {
            const eleicaoParam = Number(this.route.snapshot.queryParamMap.get('eleicaoId'));
            if (
              Number.isInteger(eleicaoParam) &&
              eleicaoParam > 0 &&
              this.eleicoes().some((eleicao) => eleicao.id === eleicaoParam)
            ) {
              this.form.patchValue({ eleicaoId: eleicaoParam });
            }
          }
          if (candidato) this.preencherEdicao(candidato, partidos);
        },
        error: (erro: ErroApi) => this.erro.set(erro.mensagem),
      });
  }

  campoInvalido(
    campo: 'nome' | 'dataNascimento' | 'numero' | 'partidoId' | 'cargo' | 'eleicaoId' | 'login' | 'senha',
  ): boolean {
    const controle = this.form.controls[campo];
    return controle.invalid && (controle.touched || controle.dirty);
  }

  erroDataNascimento(): string {
    const controle = this.form.controls.dataNascimento;
    if (controle.hasError('required')) return 'Informe a data de nascimento.';
    if (controle.hasError('dataNascimentoFutura')) return 'A data de nascimento deve ser anterior a hoje.';
    return '';
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const valor = this.form.getRawValue();
    if (valor.cargo === '') return;

    this.erro.set(null);
    this.enviando.set(true);

    const dados: DadosCandidato = {
      nome: valor.nome.trim(),
      dataNascimento: valor.dataNascimento,
      numero: Number(valor.numero),
      partidoId: Number(valor.partidoId),
      cargo: valor.cargo,
    };
    const requisicao = this.editando()
      ? this.candidatoService.atualizar(this.candidatoId()!, dados)
      : this.candidatoService.cadastrar({
          ...dados,
          eleicaoId: Number(valor.eleicaoId),
          login: valor.login.trim(),
          senha: valor.senha,
        } satisfies NovoCandidato);

    requisicao.pipe(finalize(() => this.enviando.set(false))).subscribe({
      next: () => {
        void this.mensagem.sucesso(this.editando() ? 'Candidato atualizado.' : 'Candidato cadastrado.');
        void this.nav.navigateBack('/chefe/candidatos');
      },
      error: (erro: ErroApi) => {
        if (!ehErroGlobal(erro)) this.erro.set(erro.mensagem);
      },
    });
  }

  private configurarCredenciais(editando: boolean): void {
    const credenciais = [this.form.controls.login, this.form.controls.senha];
    for (const controle of credenciais) {
      if (editando) {
        controle.clearValidators();
        controle.disable({ emitEvent: false });
      } else {
        controle.setValidators([Validators.required, textoNaoVazio]);
        controle.enable({ emitEvent: false });
      }
      controle.updateValueAndValidity({ emitEvent: false });
    }
  }

  private preencherEdicao(candidato: Candidato, partidos: Partido[]): void {
    const partido = partidos.find((item) => item.sigla === candidato.partido);
    if (!partido) {
      this.erro.set('Não foi possível localizar o partido deste candidato.');
      return;
    }

    this.form.patchValue({
      nome: candidato.nome,
      dataNascimento: candidato.dataNascimento,
      numero: candidato.numero,
      partidoId: partido.id,
      cargo: candidato.cargo,
      eleicaoId: candidato.eleicaoId,
    });
  }
}
