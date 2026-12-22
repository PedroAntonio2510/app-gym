import { Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { ActiveWorkoutService } from '../core/active-workout.service';
import { AuthService } from '../core/auth.service';
import { I18nService } from '../core/i18n/i18n.service';
import { RestTimerService } from '../core/rest-timer.service';
import { LangSwitch } from '../shared/lang-switch';
import { RestTimer } from '../shared/rest-timer';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, RestTimer, LangSwitch],
  host: { '[style.--banner-offset]': "showBanner() ? '60px' : '0px'" },
  template: `
    <header class="topbar">
      <div class="topbar-inner">
        <div class="wordmark-row">
          <a routerLink="/" class="brand">form.</a>
          <div class="header-right">
            <app-lang-switch />
            <button type="button" class="logout-btn" (click)="auth.logout()" [title]="i18n.t('nav.logoutTitle')">{{ i18n.t('nav.logout') }}</button>
          </div>
        </div>

        <nav class="primary-tabs" aria-label="Navegação principal">
          @for (item of nav(); track item.label) {
            <a [routerLink]="item.path" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: item.exact }">
              <span class="tab-label">{{ item.label }}</span>
              <span class="tab-bar"></span>
            </a>
          }
        </nav>
      </div>
      <div class="nav-divider"></div>
    </header>

    <main [class.with-banner]="showBanner()" [class.with-timer]="showFloatingTimer()">
      <router-outlet />
    </main>

    @if (showFloatingTimer()) {
      <app-rest-timer />
    }

    @if (showBanner()) {
      <a routerLink="/sessions/new" class="active-banner">
        <span class="pulse"></span>
        <div class="info">
          <strong>{{ active.current()?.workoutName ?? i18n.t('banner.activeDefault') }}</strong>
          <span>{{ i18n.t('banner.tapToReturn') }}</span>
        </div>
        <span class="elapsed">{{ active.elapsed() }}</span>
      </a>
    }
  `,
  styles: `
    .topbar {
      position: sticky;
      top: 0;
      z-index: 10;
      background: var(--bg);
      padding-top: env(safe-area-inset-top);
    }

    .topbar-inner {
      max-width: 480px;
      margin: 0 auto;
    }

    .wordmark-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      height: 54px;
      padding: 0 24px;
    }

    .brand {
      font-family: var(--font-sans);
      font-weight: 800;
      font-size: 31px;
      line-height: 37px;
      letter-spacing: -1.9px;
      color: var(--ink);
    }

    .header-right {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .journal-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: var(--surface-pill);
      border-radius: 6px;
      padding: 5px 9px;
      font-family: var(--font-mono);
      font-weight: 500;
      font-size: 9px;
      line-height: 11px;
      letter-spacing: 0.45px;
      color: var(--ink);
      white-space: nowrap;
    }

    .journal-badge .dot {
      width: 6px;
      height: 6px;
      border-radius: 3px;
      background: var(--lime-dot);
      flex-shrink: 0;
    }

    .logout-btn {
      border: none;
      background: transparent;
      padding: 4px 6px;
      font-family: var(--font-mono);
      font-size: 10px;
      color: var(--ink-muted);
      cursor: pointer;
      border-radius: 4px;
      &:hover { color: var(--ink); background: var(--surface); }
    }

    .primary-tabs {
      display: flex;
      height: 47px;
      padding: 0 24px;
    }

    .primary-tabs a {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      padding-top: 14px;
      color: var(--ink-muted);
      font-family: var(--font-sans);
      font-size: 13px;
      font-weight: 500;
      line-height: 16px;
      white-space: nowrap;
    }

    .primary-tabs a .tab-bar {
      height: 3px;
      width: 18px;
      border-radius: 1.5px;
      background: transparent;
      transition: width 0.18s ease, background 0.18s ease;
    }

    .primary-tabs a.active {
      color: var(--ink);
      font-weight: 700;
    }

    .primary-tabs a.active .tab-bar {
      width: 100%;
      background: var(--ink);
    }

    .nav-divider {
      height: 1px;
      background: var(--divider);
      width: 100%;
    }

    main.with-banner { padding-bottom: 76px; }
    main.with-timer { padding-bottom: 92px; }
    main.with-banner.with-timer { padding-bottom: 152px; }

    .active-banner {
      position: fixed;
      z-index: 20;
      left: 0;
      right: 0;
      margin: 0 auto;
      width: calc(100% - 32px);
      max-width: 432px;
      bottom: calc(env(safe-area-inset-bottom) + 12px);
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 14px;
      border-radius: 14px;
      background: var(--card-dark);
      color: var(--on-dark);
      box-shadow: 0 8px 24px rgba(24, 27, 19, 0.28);
    }
    .active-banner:active { opacity: 0.92; }
    .pulse {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: var(--lime);
      flex-shrink: 0;
      box-shadow: 0 0 0 0 rgba(221, 245, 106, 0.7);
      animation: pulse 1.6s infinite;
    }
    .info {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      strong { font-size: 0.9rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      span { font-size: 0.74rem; color: var(--on-dark-muted); }
    }
    .elapsed {
      font-family: var(--font-mono);
      font-weight: 500;
      font-variant-numeric: tabular-nums;
      font-size: 0.9rem;
      color: var(--lime);
    }
    @keyframes pulse {
      0% { box-shadow: 0 0 0 0 rgba(221, 245, 106, 0.7); }
      70% { box-shadow: 0 0 0 8px rgba(221, 245, 106, 0); }
      100% { box-shadow: 0 0 0 0 rgba(221, 245, 106, 0); }
    }
  `,
})
export class Shell {
  auth = inject(AuthService);
  i18n = inject(I18nService);
  active = inject(ActiveWorkoutService);
  timer = inject(RestTimerService);
  private router = inject(Router);

  private currentUrl = signal(this.router.url);
  readonly showBanner = computed(() => !!this.active.current() && !this.currentUrl().startsWith('/sessions/new'));
  readonly showFloatingTimer = computed(() => this.timer.active() && !this.currentUrl().startsWith('/sessions/new'));

  readonly nav = computed(() => [
    { path: '/', label: this.i18n.t('nav.train'), exact: true },
    { path: this.active.current() ? '/sessions/new' : '/sessions', label: this.i18n.t('nav.log'), exact: false },
    { path: '/workouts', label: this.i18n.t('nav.routines'), exact: false },
    { path: '/records', label: this.i18n.t('nav.progress'), exact: false },
  ]);

  constructor() {
    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((e) => this.currentUrl.set(e.urlAfterRedirects));
  }
}
