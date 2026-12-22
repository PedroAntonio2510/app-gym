import { Component, OnInit, inject, input, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { ExerciseHistoryEntry, PersonalRecord } from '../../core/models';

interface DayGroup { sessionId: number; performedAt: string; maxWeight: number; sets: ExerciseHistoryEntry[]; }

@Component({
  selector: 'app-exercise-history',
  imports: [RouterLink, DatePipe, DecimalPipe],
  template: `
    <div class="page">
      <div class="page-header">
        <a routerLink="/exercises" class="btn btn-ghost btn-sm">‹ Voltar</a>
      </div>
      <h1>{{ name() || 'Evolução' }}</h1>

      @if (bestWeight() !== null) {
        <div class="card best">
          <span>🏆 Melhor carga</span>
          <strong>{{ bestWeight() | number: '1.0-2' }} kg</strong>
        </div>
      }

      @if (days().length > 1) {
        <div class="card">
          <h3>Carga máxima por treino</h3>
          <div class="chart">
            @for (d of chartDays(); track d.sessionId) {
              <div class="bar-col">
                <span class="bar-value">{{ d.maxWeight | number: '1.0-1' }}</span>
                <div class="bar" [style.height.%]="barHeight(d.maxWeight)"></div>
                <span class="bar-label">{{ d.performedAt | date: 'dd/MM' }}</span>
              </div>
            }
          </div>
        </div>
      }

      @for (d of days(); track d.sessionId) {
        <a class="card card-link" [routerLink]="['/sessions', d.sessionId]">
          <div class="row between">
            <strong>{{ d.performedAt | date: 'dd/MM/yyyy' }}</strong>
            <span class="badge">máx {{ d.maxWeight | number: '1.0-2' }} kg</span>
          </div>
          <div class="muted">
            @for (s of d.sets; track $index) { {{ s.reps }}×{{ s.weight | number: '1.0-2' }}kg{{ $last ? '' : ' · ' }} }
          </div>
        </a>
      } @empty {
        @if (!loading()) { <div class="card empty"><span class="emoji">📈</span>Nenhum registro ainda para este exercício.</div> }
      }
    </div>
  `,
  styles: `
    .best { display: flex; justify-content: space-between; align-items: center;
      background: linear-gradient(135deg, var(--blue-600), var(--blue-500)); color: var(--white); border: none;
      strong { font-size: 1.4rem; } }
    .chart { display: flex; align-items: flex-end; gap: 6px; height: 160px; overflow-x: auto; padding-top: 8px; }
    .bar-col { flex: 1; min-width: 32px; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 4px; }
    .bar { width: 100%; max-width: 28px; background: var(--blue-500); border-radius: 6px 6px 0 0; min-height: 4px; }
    .bar-value { font-size: 0.65rem; color: var(--blue-700); font-weight: 700; }
    .bar-label { font-size: 0.65rem; color: var(--muted); }
  `,
})
export class ExerciseHistoryPage implements OnInit {
  private api = inject(ApiService);
  id = input.required<string>();

  loading = signal(true);
  name = signal('');
  days = signal<DayGroup[]>([]);
  chartDays = signal<DayGroup[]>([]);
  bestWeight = signal<number | null>(null);
  private maxOfAll = 1;

  ngOnInit() {
    const id = Number(this.id());
    this.api.exercises().subscribe((list) => this.name.set(list.find((e) => e.id === id)?.name ?? ''));
    this.api.exerciseHistory(id).subscribe((entries) => {
      const map = new Map<number, DayGroup>();
      for (const e of entries) {
        const g = map.get(e.sessionId) ?? { sessionId: e.sessionId, performedAt: e.performedAt, maxWeight: 0, sets: [] };
        g.sets.push(e);
        g.maxWeight = Math.max(g.maxWeight, Number(e.weight));
        map.set(e.sessionId, g);
      }
      const days = [...map.values()];
      this.days.set(days);
      this.chartDays.set(days.slice(0, 12).reverse());
      this.maxOfAll = Math.max(1, ...days.map((d) => d.maxWeight));
      this.bestWeight.set(days.length ? this.maxOfAll : null);
      this.loading.set(false);
    });
  }

  barHeight(w: number) { return Math.max(4, (w / this.maxOfAll) * 80); }
}
