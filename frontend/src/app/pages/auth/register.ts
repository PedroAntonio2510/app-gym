import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { errorMessage } from '../../core/api.service';

@Component({
  selector: 'app-register',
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
              <span>NOVO NO FORM.</span>
            </div>
            <h1>Crie sua conta</h1>
            <p>Comece a registrar seus treinos.</p>
          </section>

          <form class="auth-form" (ngSubmit)="submit()" #f="ngForm">
            @if (error()) { <div class="alert alert-error">{{ error() }}</div> }

            <div class="auth-fields">
              <div class="auth-field">
                <label for="name">Nome</label>
                <input
                  id="name"
                  class="auth-input"
                  name="name"
                  [(ngModel)]="name"
                  placeholder="Seu nome"
                  required
                  maxlength="120"
                  autocomplete="name"
                />
              </div>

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
                  email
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
                  placeholder="Crie uma senha"
                  required
                  minlength="6"
                  autocomplete="new-password"
                />
                <p class="field-hint">Use pelo menos 6 caracteres.</p>
              </div>
            </div>

            <button class="auth-submit" type="submit" [disabled]="f.invalid || loading()">
              <span class="label">{{ loading() ? 'Criando...' : 'Criar conta' }}</span>
              <span class="arrow" aria-hidden="true">→</span>
            </button>
          </form>
        </div>

        <footer class="auth-switch">
          <div class="divider"></div>
          <div class="switch-row">
            <span>Já tem conta?</span>
            <a routerLink="/login">Entrar</a>
          </div>
        </footer>
      </div>
    </div>
  `,
})
export class RegisterPage {
  private auth = inject(AuthService);
  private router = inject(Router);

  name = '';
  email = '';
  password = '';
  loading = signal(false);
  error = signal('');

  submit() {
    this.loading.set(true);
    this.error.set('');
    this.auth.register(this.name, this.email, this.password).subscribe({
      next: () => this.router.navigate(['/login'], { state: { registered: true } }),
      error: (err) => {
        this.error.set(errorMessage(err));
        this.loading.set(false);
      },
    });
  }
}
