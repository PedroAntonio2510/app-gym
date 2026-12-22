import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { errorMessage } from '../../core/api.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { LangSwitch } from '../../shared/lang-switch';

@Component({
  selector: 'app-login',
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
              <span>{{ i18n.t('auth.loginEyebrow') }}</span>
            </div>
            <h1>{{ i18n.t('auth.loginTitle') }}</h1>
            <p>{{ i18n.t('auth.loginSub') }}</p>
          </section>

          <form class="auth-form" (ngSubmit)="submit()" #f="ngForm">
            @if (error()) { <div class="alert alert-error">{{ error() }}</div> }
            @if (registered) { <div class="alert alert-success">{{ i18n.t('auth.registeredAlert') }}</div> }

            <div class="auth-fields">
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
                  [placeholder]="i18n.t('auth.passwordPlaceholder')"
                  required
                  autocomplete="current-password"
                />
              </div>
            </div>

            <button class="auth-submit" type="submit" [disabled]="f.invalid || loading()">
              <span class="label">{{ loading() ? i18n.t('auth.loggingIn') : i18n.t('auth.loginBtn') }}</span>
              <span class="arrow" aria-hidden="true">→</span>
            </button>
          </form>
        </div>

        <footer class="auth-switch">
          <div class="divider"></div>
          <div class="switch-row">
            <span>{{ i18n.t('auth.noAccount') }}</span>
            <a routerLink="/register">{{ i18n.t('auth.createAccount') }}</a>
          </div>
        </footer>
      </div>
    </div>
  `,
})
export class LoginPage {
  private auth = inject(AuthService);
  private router = inject(Router);
  i18n = inject(I18nService);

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
        this.error.set(errorMessage(err, this.i18n.t('auth.invalidCredentials')));
        this.loading.set(false);
      },
    });
  }
}
