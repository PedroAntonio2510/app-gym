import { Component, OnInit, inject, input, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../../core/api.service';
import { Session, SessionSet } from '../../core/models';

interface Group { exerciseId: number; exerciseName: string; sets: SessionSet[]; }

@Component({
  selector: 'app-session-detail',
  imports: [RouterLink, DatePipe, DecimalPipe],
  template: `
    <div class="page">
      <div class="page-header">
        <a routerLink="/sessions" class="btn btn-ghost btn-sm">‹ Histórico</a>
      </div>
      @if (error()) { <div class="alert alert-error">{{ error() }}</div> }

      @if (session(); as s) {
        @if (justCreated) {
          <div class="alert alert-success">Treino registrado com sucesso! 💪</div>
        }

        <h1>{{ s.workoutName ?? 'Treino livre' }}</h1>
        <p class="muted">{{ s.performedAt | date: "EEEE, dd 'de' MMMM 'às' HH:mm" }}</p>

        @if (s.records.length) {
          <div class="card celebrate">
            <h2>🎉 Conquistas deste treino</h2>
            @for (r of s.records; track r.id) {
              <div class="row rec">
                <span class="badge" [class.badge-gold]="r.type === 'MAX_WEIGHT'">{{ r.type === 'MAX_WEIGHT' ? '🏆 PR' : '⬆ Carga' }}</span>
                <span class="grow">{{ r.exerciseName }}</span>
                <strong>{{ r.previousWeight | number: '1.0-2' }} → {{ r.weight | number: '1.0-2' }} kg</strong>
              </div>
            }
          </div>
        }

        @for (g of groups(); track g.exerciseId) {
          <div class="card">
            <a class="row between" [routerLink]="['/exercises', g.exerciseId]" style="margin-bottom:8px">
              <h3 style="margin:0">{{ g.exerciseName }}</h3>
              <span class="muted">📈 ver gráfico ›</span>
            </a>
            @for (set of g.sets; track set.id) {
              <div class="row between set">
                <span class="muted">Série {{ set.setNumber }}</span>
                <span>{{ set.reps }} reps × <strong>{{ set.weight | number: '1.0-2' }} kg</strong></span>
              </div>
            }
          </div>
        }

        @if (s.notes) {
          <div class="card"><h3>Observações</h3><p style="margin:0">{{ s.notes }}</p></div>
        }

        <button class="btn btn-danger btn-block" (click)="remove(s)">Excluir treino</button>
      } @else if (!error()) {
        <div class="loading">Carregando...</div>
      }
    </div>
  `,
  styles: `
    .celebrate { background: linear-gradient(135deg, var(--blue-600), var(--blue-500)); color: var(--white); border: none;
      h2 { color: var(--white); } .rec { padding: 6px 0; } .badge { background: rgba(255,255,255,0.2); color: var(--white); }
      .badge-gold { background: var(--gold); color: #3a2600; } }
    .set { padding: 6px 0; border-bottom: 1px dashed var(--border); &:last-child { border-bottom: none; } }
  `,
})
export class SessionDetailPage implements OnInit {
  private api = inject(ApiService);
  private router = inject(Router);
  id = input.required<string>();

  session = signal<Session | null>(null);
  groups = signal<Group[]>([]);
  error = signal('');
  justCreated = !!history.state?.justCreated;

  ngOnInit() {
    this.api.session(Number(this.id())).subscribe({
      next: (s) => {
        this.session.set(s);
        const map = new Map<number, Group>();
        for (const set of s.sets) {
          const g = map.get(set.exerciseId) ?? { exerciseId: set.exerciseId, exerciseName: set.exerciseName, sets: [] };
          g.sets.push(set);
          map.set(set.exerciseId, g);
        }
        this.groups.set([...map.values()]);
      },
      error: (err) => this.error.set(errorMessage(err)),
    });
  }

  remove(s: Session) {
    if (!confirm('Excluir este treino? Os PRs ligados a ele também serão removidos.')) return;
    this.api.deleteSession(s.id).subscribe({
      next: () => this.router.navigate(['/sessions']),
      error: (err) => this.error.set(errorMessage(err)),
    });
  }
}
