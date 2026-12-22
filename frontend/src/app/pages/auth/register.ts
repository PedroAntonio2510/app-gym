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
    <div class="auth-wrapper">
      <div class="auth-hero">
        <div class="logo">🏋️</div>
        <h1>GymLog</h1>
        <p>Crie sua conta</p>
      </div>

      <form class="card auth-card" (ngSubmit)="submit()" #f="ngForm">
        <h2>Cadastro</h2>
        @if (error()) { <div class="alert alert-error">{{ error() }}</div> }

        <div class="field">
          <label for="name">Nome</label>
          <input id="name" class="input" name="name" [(ngModel)]="name" required maxlength="120" autocomplete="name" />
        </div>
        <div class="field">
          <label for="email">E-mail</label>
          <input id="email" class="input" type="email" name="email" [(ngModel)]="email" required email autocomplete="email" />
        </div>
        <div class="field">
          <label for="password">Senha (mín. 6 caracteres)</label>
          <input id="password" class="input" type="password" name="password" [(ngModel)]="password" required minlength="6" autocomplete="new-password" />
        </div>

        <button class="btn btn-block" type="submit" [disabled]="f.invalid || loading()">
          {{ loading() ? 'Criando...' : 'Criar conta' }}
        </button>

        <p class="auth-footer">Já tem conta? <a routerLink="/login">Entrar</a></p>
      </form>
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
