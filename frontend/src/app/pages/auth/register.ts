import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { errorMessage } from '../../core/api.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { LangSwitch } from '../../shared/lang-switch';

@Component({
  selector: 'app-register',
  imports: [FormsModule, RouterLink, LangSwitch],
  styleUrl: './auth.scss',
  template: `
    <div class="auth-screen">
      <header class="auth-topbar">
        <span class="brand">form.</span>
        <app-lang-switch />
      </header>

      <div class="auth-content">
        <div class="auth-main">
          <section class="auth-hero-card">
            <div class="hero-category">
              <span class="marker"></span>
              <span>{{ i18n.t('auth.registerEyebrow') }}</span>
            </div>
            <h1>{{ i18n.t('auth.registerTitle') }}</h1>
            <p>{{ i18n.t('auth.registerSub') }}</p>
          </section>

          <form class="auth-form" (ngSubmit)="submit()" #f="ngForm">
            @if (error()) { <div class="alert alert-error">{{ error() }}</div> }

            <div class="auth-fields">
              <div class="auth-field">
                <label for="name">{{ i18n.t('auth.name') }}</label>
                <input
                  id="name"
                  class="auth-input"
                  name="name"
                  [(ngModel)]="name"
                  [placeholder]="i18n.t('auth.namePlaceholder')"
                  required
                  maxlength="120"
                  autocomplete="name"
                />
              </div>

              <div class="auth-field">
                <label for="email">{{ i18n.t('auth.email') }}</label>
                <input
                  id="email"
                  class="auth-input"
                  type="email"
                  name="email"
                  [(ngModel)]="email"
                  [placeholder]="i18n.t('auth.emailPlaceholder')"
                  required
                  email
                  autocomplete="email"
                />
              </div>

              <div class="auth-field">
                <label for="password">{{ i18n.t('auth.password') }}</label>
                <input
                  id="password"
                  class="auth-input"
                  type="password"
                  name="password"
                  [(ngModel)]="password"
                  [placeholder]="i18n.t('auth.passwordCreatePlaceholder')"
                  required
                  minlength="6"
                  autocomplete="new-password"
                />
                <p class="field-hint">{{ i18n.t('auth.passwordHint') }}</p>
              </div>
            </div>

            <button class="auth-submit" type="submit" [disabled]="f.invalid || loading()">
              <span class="label">{{ loading() ? i18n.t('auth.creating') : i18n.t('auth.createAccount') }}</span>
              <span class="arrow" aria-hidden="true">→</span>
            </button>
          </form>
        </div>

        <footer class="auth-switch">
          <div class="divider"></div>
          <div class="switch-row">
            <span>{{ i18n.t('auth.hasAccount') }}</span>
            <a routerLink="/login">{{ i18n.t('auth.loginBtn') }}</a>
          </div>
        </footer>
      </div>
    </div>
  `,
})
export class RegisterPage {
  private auth = inject(AuthService);
  private router = inject(Router);
  i18n = inject(I18nService);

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
        this.error.set(errorMessage(err, this.i18n.t('common.errorGeneric')));
        this.loading.set(false);
      },
    });
  }
}
