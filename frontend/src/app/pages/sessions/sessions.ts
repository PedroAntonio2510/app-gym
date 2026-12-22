import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { SessionSummary } from '../../core/models';

@Component({
  selector: 'app-sessions',
  imports: [RouterLink, DatePipe],
  template: `
    <div class="page">
      <div class="page-header">
        <h1>Histórico</h1>
        <a routerLink="/sessions/new" class="btn btn-sm">+ Registrar</a>
      </div>

      @if (loading()) {
        <div class="loading">Carregando...</div>
      } @else {
        @for (s of sessions(); track s.id) {
          <a class="card card-link row" [routerLink]="['/sessions', s.id]">
            <div class="date-box">
              <strong>{{ s.performedAt | date: 'dd' }}</strong>
              <span>{{ s.performedAt | date: 'MMM' }}</span>
            </div>
            <div class="grow">
              <strong>{{ s.workoutName ?? 'Treino livre' }}</strong>
              <div class="muted">{{ s.totalSets }} séries · {{ s.performedAt | date: 'HH:mm' }}</div>
            </div>
            <span class="muted">›</span>
          </a>
        } @empty {
          <div class="card empty"><span class="emoji">📅</span>Nenhum treino registrado ainda.</div>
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
  sessions = signal<SessionSummary[]>([]);
  loading = signal(true);

  ngOnInit() {
    this.api.sessions().subscribe({
      next: (s) => { this.sessions.set(s); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }
}
