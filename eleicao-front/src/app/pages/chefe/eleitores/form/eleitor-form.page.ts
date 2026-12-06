import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { NavController } from '@ionic/angular/lazy';
import { finalize } from 'rxjs';

import { DadosEleitor, Eleitor, NovoEleitor } from '../../../../models/eleitor';
import { ErroApi, ehErroGlobal } from '../../../../models/erro-api';
import { EleitorService } from '../../../../services/eleitor.service';
import { MensagemService } from '../../../../services/mensagem.service';
import { hoje } from '../../eleicoes/validadores';

type Campo = 'nome' | 'cpf' | 'tituloEleitor' | 'dataNascimento' | 'login' | 'senha';

function somenteDigitos(valor: string): string {
  return valor.replace(/\D/g, '');
}

function textoNaoVazio(controle: AbstractControl): ValidationErrors | null {
  return typeof controle.value === 'string' && controle.value.trim() ? null : { required: true };
}

function cpfValido(controle: AbstractControl): ValidationErrors | null {
  const valor = typeof controle.value === 'string' ? controle.value : '';
  if (!valor.trim()) return null;
  return somenteDigitos(valor).length === 11 ? null : { cpfInvalido: true };
}

function tituloValido(controle: AbstractControl): ValidationErrors | null {
  const valor = typeof controle.value === 'string' ? controle.value.trim() : '';
  if (!valor) return null;
  return /^[\d\s.-]+$/.test(valor) ? null : { tituloInvalido: true };
}

function dataNoPassado(controle: AbstractControl): ValidationErrors | null {
  return controle.value && controle.value >= hoje() ? { dataFutura: true } : null;
}

@Component({
  selector: 'app-eleitor-form',
  templateUrl: './eleitor-form.page.html',
  styleUrl: './eleitor-form.page.scss',
  standalone: false,
})
export class EleitorFormPage {
  private readonly eleitorService = inject(EleitorService);
  private readonly mensagem = inject(MensagemService);
  private readonly nav = inject(NavController);
  private readonly rota = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder).nonNullable;

  readonly hoje = hoje();
  readonly eleitorId = signal<number | null>(null);
  readonly editando = signal(false);
  readonly carregando = signal(false);
  readonly enviando = signal(false);
  readonly naoEncontrado = signal(false);
  readonly erroCarregamento = signal<string | null>(null);
  readonly erro = signal<string | null>(null);

  readonly form = this.fb.group({
    nome: ['', [Validators.required, textoNaoVazio]],
    cpf: ['', [Validators.required, textoNaoVazio, cpfValido]],
    tituloEleitor: ['', [Validators.required, textoNaoVazio, tituloValido]],
    dataNascimento: ['', [Validators.required, dataNoPassado]],
    login: ['', [Validators.required, textoNaoVazio]],
    senha: ['', [Validators.required, textoNaoVazio, Validators.minLength(4)]],
  });

  ionViewWillEnter(): void {
    this.erro.set(null);
    this.erroCarregamento.set(null);
    this.naoEncontrado.set(false);
    this.form.reset();

    const parametro = this.rota.snapshot.paramMap.get('id');
    const id = parametro === null ? null : Number(parametro);
    this.eleitorId.set(id);
    this.editando.set(parametro !== null);
    this.configurarCredenciais(parametro !== null);

    if (parametro === null) {
      this.carregando.set(false);
      return;
    }
    if (!Number.isInteger(id) || id! <= 0) {
      this.naoEncontrado.set(true);
      this.carregando.set(false);
      return;
    }
    this.carregarEleitor(id!);
  }

  carregarEleitor(id: number): void {
    this.erroCarregamento.set(null);
    this.carregando.set(true);
    this.eleitorService
      .buscar(id)
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: (eleitor) => this.preencher(eleitor),
        error: (erro: ErroApi) => {
          if (erro.status === 404) this.naoEncontrado.set(true);
          else this.erroCarregamento.set(erro.mensagem);
        },
      });
  }

  campoInvalido(campo: Campo): boolean {
    const controle = this.form.controls[campo];
    return controle.invalid && (controle.touched || controle.dirty);
  }

  erroCpf(): string {
    const controle = this.form.controls.cpf;
    if (controle.hasError('required')) return 'Informe o CPF.';
    if (controle.hasError('cpfInvalido')) return 'O CPF deve ter 11 dígitos.';
    return '';
  }

  erroTitulo(): string {
    const controle = this.form.controls.tituloEleitor;
    if (controle.hasError('required')) return 'Informe o título de eleitor.';
    if (controle.hasError('tituloInvalido')) return 'O título deve conter apenas números.';
    return '';
  }

  erroDataNascimento(): string {
    const controle = this.form.controls.dataNascimento;
    if (controle.hasError('required')) return 'Informe a data de nascimento.';
    if (controle.hasError('dataFutura')) return 'A data de nascimento deve ser anterior a hoje.';
    return '';
  }

  erroSenha(): string {
    const controle = this.form.controls.senha;
    if (controle.hasError('required')) return 'Informe a senha inicial.';
    if (controle.hasError('minlength')) return 'A senha deve ter pelo menos 4 caracteres.';
    return '';
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const valor = this.form.getRawValue();
    const dados: DadosEleitor = {
      nome: valor.nome.trim(),
      cpf: somenteDigitos(valor.cpf),
      tituloEleitor: somenteDigitos(valor.tituloEleitor),
      dataNascimento: valor.dataNascimento,
    };

    this.erro.set(null);
    this.enviando.set(true);

    const requisicao = this.editando()
      ? this.eleitorService.atualizar(this.eleitorId()!, dados)
      : this.eleitorService.cadastrar({
          ...dados,
          login: valor.login.trim(),
          senha: valor.senha,
        } satisfies NovoEleitor);

    requisicao.pipe(finalize(() => this.enviando.set(false))).subscribe({
      next: (eleitor) => {
        void this.mensagem.sucesso(this.editando() ? 'Eleitor atualizado.' : 'Eleitor cadastrado.');
        void this.nav.navigateBack(this.editando() ? ['/chefe/eleitores', eleitor.id] : '/chefe/eleitores');
      },
      error: (erro: ErroApi) => {
        if (ehErroGlobal(erro)) return;
        if (erro.status === 404 && this.editando()) {
          this.naoEncontrado.set(true);
          return;
        }
        this.erro.set(erro.mensagem);
      },
    });
  }

  private configurarCredenciais(editando: boolean): void {
    for (const controle of [this.form.controls.login, this.form.controls.senha]) {
      if (editando) controle.disable({ emitEvent: false });
      else controle.enable({ emitEvent: false });
    }
  }

  private preencher(eleitor: Eleitor): void {
    this.form.patchValue({
      nome: eleitor.nome,
      cpf: eleitor.cpf,
      tituloEleitor: eleitor.tituloEleitor,
      dataNascimento: eleitor.dataNascimento,
    });
  }
}
