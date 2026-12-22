import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="topbar">
      <a routerLink="/" class="brand">🏋️ GymLog</a>
      <button class="btn btn-ghost btn-sm" (click)="auth.logout()">Sair</button>
    </header>

    <main>
      <router-outlet />
    </main>

    <nav class="bottom-nav">
      @for (item of nav; track item.path) {
        <a [routerLink]="item.path" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: item.exact }">
          <span class="icon">{{ item.icon }}</span>
          <span class="label">{{ item.label }}</span>
        </a>
      }
    </nav>
  `,
  styles: `
    .topbar {
      position: sticky; top: 0; z-index: 10;
      display: flex; align-items: center; justify-content: space-between;
      padding: calc(env(safe-area-inset-top) + 10px) 16px 10px;
      background: var(--white);
      border-bottom: 1px solid var(--border);
    }
    .brand { font-weight: 800; font-size: 1.15rem; color: var(--blue-600); }

    .bottom-nav {
      position: fixed; bottom: 0; left: 0; right: 0; z-index: 10;
      display: flex;
      height: calc(var(--nav-height) + env(safe-area-inset-bottom));
      padding-bottom: env(safe-area-inset-bottom);
      background: var(--white);
      border-top: 1px solid var(--border);
      box-shadow: 0 -4px 16px rgba(30, 91, 216, 0.06);
    }
    .bottom-nav a {
      flex: 1;
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
      color: var(--muted); font-size: 0.7rem; font-weight: 600;
    }
    .bottom-nav .icon { font-size: 1.3rem; filter: grayscale(1); opacity: 0.7; }
    .bottom-nav a.active { color: var(--blue-600); }
    .bottom-nav a.active .icon { filter: none; opacity: 1; }
  `,
})
export class Shell {
  auth = inject(AuthService);

  nav = [
    { path: '/', label: 'Início', icon: '🏠', exact: true },
    { path: '/workouts', label: 'Treinos', icon: '📋', exact: false },
    { path: '/sessions', label: 'Histórico', icon: '📅', exact: false },
    { path: '/records', label: 'PRs', icon: '🏆', exact: false },
    { path: '/exercises', label: 'Exercícios', icon: '💪', exact: false },
  ];
}
