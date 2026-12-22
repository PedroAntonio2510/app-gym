import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { PersonalRecord, SessionSummary, Workout } from '../../core/models';

@Component({
  selector: 'app-home',
  imports: [RouterLink, DatePipe, DecimalPipe],
  template: `
    <div class="page">
      <section class="hero">
        <p class="hello">Olá, {{ auth.user()?.name?.split(' ')?.[0] }} 👋</p>
        <h1>Bora treinar hoje?</h1>
        <a routerLink="/sessions/new" class="btn btn-block start">▶ Registrar treino</a>
      </section>

      @if (loading()) {
        <div class="loading">Carregando...</div>
      } @else {
        <div class="stats">
          <div class="card stat"><strong>{{ sessions().length }}</strong><span>Treinos feitos</span></div>
          <div class="card stat"><strong>{{ prCount() }}</strong><span>PRs batidos</span></div>
          <div class="card stat"><strong>{{ workouts().length }}</strong><span>Modelos</span></div>
        </div>

        <div class="page-header"><h2>🏆 Conquistas recentes</h2><a routerLink="/records" class="muted">Ver todas</a></div>
        @for (r of records().slice(0, 3); track r.id) {
          <div class="card row">
            <span class="badge" [class.badge-gold]="r.type === 'MAX_WEIGHT'">{{ r.type === 'MAX_WEIGHT' ? 'PR' : '+ Carga' }}</span>
            <div class="grow">
              <strong>{{ r.exerciseName }}</strong>
              <div class="muted">{{ r.previousWeight | number: '1.0-2' }} → {{ r.weight | number: '1.0-2' }} kg</div>
            </div>
            <span class="muted">{{ r.achievedAt | date: 'dd/MM' }}</span>
          </div>
        } @empty {
          <div class="card empty">Registre treinos para ver suas conquistas aqui.</div>
        }

        <div class="page-header"><h2>📅 Últimos treinos</h2><a routerLink="/sessions" class="muted">Ver todos</a></div>
        @for (s of sessions().slice(0, 3); track s.id) {
          <a class="card card-link row" [routerLink]="['/sessions', s.id]">
            <div class="grow">
              <strong>{{ s.workoutName ?? 'Treino livre' }}</strong>
              <div class="muted">{{ s.totalSets }} séries</div>
            </div>
            <span class="muted">{{ s.performedAt | date: "dd/MM 'às' HH:mm" }}</span>
          </a>
        } @empty {
          <div class="card empty">Nenhum treino registrado ainda.</div>
        }
      }
    </div>
  `,
  styles: `
    .hero {
      background: linear-gradient(135deg, var(--blue-600), var(--blue-500));
      color: var(--white);
      border-radius: var(--radius);
      padding: 20px;
      margin-bottom: 16px;
      box-shadow: var(--shadow);
      h1 { color: var(--white); margin-bottom: 16px; }
      .hello { margin: 0 0 4px; opacity: 0.9; }
    }
    .start { background: var(--white); color: var(--blue-600); &:active { background: var(--blue-100); } }
    .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 8px; }
    .stat { text-align: center; padding: 12px 8px; display: flex; flex-direction: column; gap: 2px;
      strong { font-size: 1.4rem; color: var(--blue-600); }
      span { font-size: 0.72rem; color: var(--muted); }
    }
  `,
})
export class HomePage implements OnInit {
  auth = inject(AuthService);
  private api = inject(ApiService);

  loading = signal(true);
  sessions = signal<SessionSummary[]>([]);
  records = signal<PersonalRecord[]>([]);
  workouts = signal<Workout[]>([]);
  prCount = signal(0);

  ngOnInit() {
    forkJoin({ sessions: this.api.sessions(), records: this.api.records(), workouts: this.api.workouts() })
      .subscribe({
        next: ({ sessions, records, workouts }) => {
          this.sessions.set(sessions);
          this.records.set(records);
          this.workouts.set(workouts);
          this.prCount.set(records.filter((r) => r.type === 'MAX_WEIGHT').length);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }
}
