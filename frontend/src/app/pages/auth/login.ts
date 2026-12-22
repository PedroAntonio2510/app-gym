import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { errorMessage } from '../../core/api.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  styleUrl: './auth.scss',
  template: `
    <div class="auth-wrapper">
      <div class="auth-hero">
        <div class="logo">🏋️</div>
        <h1>GymLog</h1>
        <p>Registre seus treinos e acompanhe seus PRs</p>
      </div>

      <form class="card auth-card" (ngSubmit)="submit()" #f="ngForm">
        <h2>Entrar</h2>
        @if (error()) { <div class="alert alert-error">{{ error() }}</div> }
        @if (registered) { <div class="alert alert-success">Conta criada! Faça login.</div> }

        <div class="field">
          <label for="email">E-mail</label>
          <input id="email" class="input" type="email" name="email" [(ngModel)]="email" required autocomplete="email" />
        </div>
        <div class="field">
          <label for="password">Senha</label>
          <input id="password" class="input" type="password" name="password" [(ngModel)]="password" required autocomplete="current-password" />
        </div>

        <button class="btn btn-block" type="submit" [disabled]="f.invalid || loading()">
          {{ loading() ? 'Entrando...' : 'Entrar' }}
        </button>

        <p class="auth-footer">Não tem conta? <a routerLink="/register">Cadastre-se</a></p>
      </form>
    </div>
  `,
})
export class LoginPage {
  private auth = inject(AuthService);
  private router = inject(Router);

  email = '';
  password = '';
  loading = signal(false);
  error = signal('');
  registered = !!history.state?.registered;

  submit() {
    this.loading.set(true);
    this.error.set('');
    this.auth.login(this.email, this.password).subscribe({
      next: () => this.router.navigate(['/']),
      error: (err) => {
        this.error.set(errorMessage(err, 'E-mail ou senha inválidos'));
        this.loading.set(false);
      },
    });
  }
}
