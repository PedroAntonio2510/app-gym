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
    <div class="auth-screen">
      <header class="auth-topbar">
        <span class="brand">form.</span>
        <span class="journal-badge">
          <span class="dot"></span>
          TRAINING JOURNAL
        </span>
      </header>

      <div class="auth-content">
        <div class="auth-main">
          <section class="auth-hero-card">
            <div class="hero-category">
              <span class="marker"></span>
              <span>ACESSO À CONTA</span>
            </div>
            <h1>Entre na sua conta</h1>
            <p>Acesse seu diário de treinos.</p>
          </section>

          <form class="auth-form" (ngSubmit)="submit()" #f="ngForm">
            @if (error()) { <div class="alert alert-error">{{ error() }}</div> }
            @if (registered) { <div class="alert alert-success">Conta criada! Faça login.</div> }

            <div class="auth-fields">
              <div class="auth-field">
                <label for="email">E-mail</label>
                <input
                  id="email"
                  class="auth-input"
                  type="email"
                  name="email"
                  [(ngModel)]="email"
                  placeholder="seu@email.com"
                  required
                  autocomplete="email"
                />
              </div>

              <div class="auth-field">
                <label for="password">Senha</label>
                <input
                  id="password"
                  class="auth-input"
                  type="password"
                  name="password"
                  [(ngModel)]="password"
                  placeholder="Digite sua senha"
                  required
                  autocomplete="current-password"
                />
              </div>
            </div>

            <button class="auth-submit" type="submit" [disabled]="f.invalid || loading()">
              <span class="label">{{ loading() ? 'Entrando...' : 'Entrar' }}</span>
              <span class="arrow" aria-hidden="true">→</span>
            </button>
          </form>
        </div>

        <footer class="auth-switch">
          <div class="divider"></div>
          <div class="switch-row">
            <span>Ainda não tem conta?</span>
            <a routerLink="/register">Criar conta</a>
          </div>
        </footer>
      </div>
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
