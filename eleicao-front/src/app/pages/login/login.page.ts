import { Component, inject, signal } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { NavController } from '@ionic/angular/lazy';

import { AuthService } from '../../services/auth.service';
import { paraErroApi } from '../../models/erro-api';
import { HOME_DO_PERFIL } from '../../models/perfil';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrl: './login.page.scss',
  standalone: false,
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly nav = inject(NavController);

  readonly form = inject(FormBuilder).nonNullable.group({
    login: ['', [Validators.required]],
    senha: ['', [Validators.required]],
  });

  readonly enviando = signal(false);
  readonly erro = signal<string | null>(null);
  readonly mostrarSenha = signal(false);

  campoInvalido(nome: 'login' | 'senha'): boolean {
    const campo = this.form.controls[nome];
    return campo.invalid && (campo.touched || campo.dirty);
  }

  async entrar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.erro.set(null);
    this.enviando.set(true);
    try {
      const { login, senha } = this.form.getRawValue();
      const sessao = await this.auth.login({ login: login.trim(), senha });
      this.form.reset();
      await this.nav.navigateRoot(HOME_DO_PERFIL[sessao.perfil]);
    } catch (e) {
      const erro = paraErroApi(e);
      this.erro.set(
        erro.status === 401 ? 'Usuário ou senha inválidos. Confira e tente de novo.' : erro.mensagem,
      );
    } finally {
      this.enviando.set(false);
    }
  }
}
