import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { SessionSummary } from '../../core/models';

@Component({
  selector: 'app-sessions',
  imports: [RouterLink],
  template: `
    <div class="page">
      <div class="page-header">
        <h1>{{ i18n.t('sessions.title') }}</h1>
        <a routerLink="/sessions/new" class="btn btn-sm">{{ i18n.t('sessions.new') }}</a>
      </div>

      @if (loading()) {
        <div class="loading">{{ i18n.t('common.loading') }}</div>
      } @else {
        @for (s of sessions(); track s.id) {
          <a class="card card-link row" [routerLink]="['/sessions', s.id]">
            <div class="date-box">
              <strong>{{ i18n.formatDate(s.performedAt, { day: '2-digit' }) }}</strong>
              <span>{{ i18n.formatDate(s.performedAt, { month: 'short' }) }}</span>
            </div>
            <div class="grow">
              <strong>{{ s.workoutName ?? i18n.t('common.freeWorkout') }}</strong>
              <div class="muted">{{ s.totalSets }} {{ i18n.t(s.totalSets === 1 ? 'common.set' : 'common.sets') }} · {{ i18n.formatDate(s.performedAt, { hour: '2-digit', minute: '2-digit' }) }}</div>
            </div>
            <span class="muted">›</span>
          </a>
        } @empty {
          <div class="card empty"><span class="emoji">📅</span>{{ i18n.t('sessions.empty') }}</div>
        }
      }
    </div>
  `,
  styles: `
    .date-box { width: 48px; height: 48px; border-radius: 12px; background: var(--blue-100); color: var(--blue-700);
      display: flex; flex-direction: column; align-items: center; justify-content: center; line-height: 1.1;
      strong { font-size: 1.1rem; } span { font-size: 0.7rem; text-transform: uppercase; } }
  `,
})
export class SessionsPage implements OnInit {
  private api = inject(ApiService);
  i18n = inject(I18nService);
  sessions = signal<SessionSummary[]>([]);
  loading = signal(true);

  ngOnInit() {
    this.api.sessions().subscribe({
      next: (s) => { this.sessions.set(s); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }
}
