import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService, errorMessage } from '../../core/api.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { Exercise, ExerciseHistoryEntry } from '../../core/models';
import { ChartPoint, LineChart } from '../../shared/line-chart';

type Metric = 'weight' | 'oneRm' | 'volume' | 'reps';
type Period = '1M' | '3M' | '1A' | 'ALL';

interface SessionStats {
  sessionId: number;
  performedAt: string;
  sets: ExerciseHistoryEntry[];
  maxWeight: number;
  oneRm: number;
  volume: number;
  reps: number;
}

/** 1RM estimado pela fórmula de Epley. */
const epley = (w: number, r: number) => (r <= 0 ? 0 : r === 1 ? w : w * (1 + r / 30));

const METRIC_FIELD: Record<Metric, 'maxWeight' | 'oneRm' | 'volume' | 'reps'> = {
  weight: 'maxWeight', oneRm: 'oneRm', volume: 'volume', reps: 'reps',
};

@Component({
  selector: 'app-exercise-history',
  imports: [RouterLink, LineChart],
  template: `
    <div class="page">
      <div class="page-header">
        <a routerLink="/exercises" class="btn btn-ghost btn-sm">{{ i18n.t('exHistory.back') }}</a>
      </div>

      <h1 style="margin-bottom:2px">{{ exercise()?.name ?? i18n.t('exHistory.fallbackTitle') }}</h1>
      @if (exercise(); as e) { <p class="muted" style="margin:0 0 16px">{{ i18n.muscleLabel(e.muscleGroup) }}</p> }
      @if (error()) { <div class="alert alert-error">{{ error() }}</div> }

      @if (loading()) {
        <div class="loading">{{ i18n.t('common.loading') }}</div>
      } @else if (!sessions().length) {
        <div class="card empty">
          <span class="emoji">📈</span>
          {{ i18n.t('exHistory.empty') }}
        </div>
      } @else {
        <div class="card">
          <div class="chips">
            @for (m of metrics(); track m.value) {
              <button type="button" [class.active]="metric() === m.value" (click)="metric.set(m.value)">{{ m.label }}</button>
            }
          </div>

          @if (points().length) {
            <app-line-chart [points]="points()" [unit]="metric() === 'reps' ? i18n.t('common.reps') : 'kg'" />
          } @else {
            <div class="empty" style="padding:24px 8px">{{ i18n.t('exHistory.emptyPeriod') }}</div>
          }

          <div class="periods">
            @for (p of periods(); track p.value) {
              <button type="button" [class.active]="period() === p.value" (click)="period.set(p.value)">{{ p.label }}</button>
            }
          </div>
        </div>

        <h2>{{ i18n.t('exHistory.recordsTitle') }}</h2>
        <div class="records">
          <div class="card rec">
            <span class="muted">{{ i18n.t('exHistory.maxWeight') }}</span>
            <strong>{{ i18n.formatNumber(records().maxWeight) }} kg</strong>
          </div>
          <div class="card rec">
            <span class="muted">{{ i18n.t('exHistory.estOneRm') }}</span>
            <strong>{{ i18n.formatNumber(records().oneRm, 1) }} kg</strong>
          </div>
          <div class="card rec">
            <span class="muted">{{ i18n.t('exHistory.bestSet') }}</span>
            <strong>{{ i18n.formatNumber(records().bestSet.weight) }} kg × {{ records().bestSet.reps }}</strong>
          </div>
          <div class="card rec">
            <span class="muted">{{ i18n.t('exHistory.maxVolume') }}</span>
            <strong>{{ i18n.formatNumber(records().volume, 0) }} kg</strong>
          </div>
        </div>

        <h2>{{ i18n.t('exHistory.historyTitle') }}</h2>
        @for (s of sessions(); track s.sessionId) {
          <a class="card card-link" [routerLink]="['/sessions', s.sessionId]">
            <div class="row between" style="margin-bottom:8px">
              <strong>{{ i18n.formatDate(s.performedAt, { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }) }}</strong>
              <span class="badge">1RM {{ i18n.formatNumber(s.oneRm, 1) }} kg</span>
            </div>
            @for (set of s.sets; track $index) {
              <div class="set-line">
                <span class="set-n">{{ set.setNumber }}</span>
                <span>{{ i18n.formatNumber(set.weight) }} kg × {{ set.reps }}</span>
              </div>
            }
          </a>
        }
      }
    </div>
  `,
  styles: `
    .chips { display: flex; gap: 6px; overflow-x: auto; margin-bottom: 12px; padding-bottom: 2px;
      button { flex-shrink: 0; min-height: 34px; padding: 0 12px; border-radius: 999px; border: 1px solid var(--border);
        background: var(--white); color: var(--muted); font-weight: 600; font-size: 0.8rem; cursor: pointer; }
      button.active { background: var(--blue-600); border-color: var(--blue-600); color: var(--white); } }
    .periods { display: flex; gap: 4px; margin-top: 10px; background: var(--blue-50); border-radius: 10px; padding: 3px;
      button { flex: 1; min-height: 32px; border: none; background: transparent; border-radius: 8px; font-weight: 600;
        color: var(--muted); font-size: 0.8rem; cursor: pointer; }
      button.active { background: var(--white); color: var(--blue-700); box-shadow: 0 1px 4px rgba(24, 27, 19, 0.12); } }
    .records { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 8px; }
    .rec { display: flex; flex-direction: column; gap: 4px; margin-bottom: 0; padding: 12px;
      span { font-size: 0.75rem; } strong { color: var(--blue-700); font-size: 1.05rem; } }
    .set-line { display: flex; gap: 10px; align-items: center; padding: 3px 0; font-size: 0.92rem; }
    .set-n { width: 22px; height: 22px; border-radius: 6px; background: var(--blue-100); color: var(--blue-700);
      display: inline-flex; align-items: center; justify-content: center; font-size: 0.72rem; font-weight: 700; }
  `,
})
export class ExerciseHistoryPage implements OnInit {
  private api = inject(ApiService);
  i18n = inject(I18nService);
  id = input.required<string>();

  metrics = computed<{ value: Metric; label: string }[]>(() => [
    { value: 'weight', label: this.i18n.t('exHistory.metricWeight') },
    { value: 'oneRm', label: this.i18n.t('exHistory.metricOneRm') },
    { value: 'volume', label: this.i18n.t('exHistory.metricVolume') },
    { value: 'reps', label: this.i18n.t('exHistory.metricReps') },
  ]);
  periods = computed<{ value: Period; label: string }[]>(() => [
    { value: '1M', label: this.i18n.t('exHistory.period1m') },
    { value: '3M', label: this.i18n.t('exHistory.period3m') },
    { value: '1A', label: this.i18n.t('exHistory.period1y') },
    { value: 'ALL', label: this.i18n.t('exHistory.periodAll') },
  ]);

  loading = signal(true);
  error = signal('');
  exercise = signal<Exercise | null>(null);
  sessions = signal<SessionStats[]>([]);
  metric = signal<Metric>('weight');
  period = signal<Period>('ALL');

  points = computed<ChartPoint[]>(() => {
    const cutoff = this.cutoff(this.period());
    const m = this.metric();
    return this.sessions()
      .filter((s) => !cutoff || new Date(s.performedAt) >= cutoff)
      .slice()
      .reverse()
      .map((s) => ({ date: s.performedAt, value: s[METRIC_FIELD[m]] }));
  });

  records = computed(() => {
    const all = this.sessions();
    const sets = all.flatMap((s) => s.sets);
    const bestSet = sets.reduce((a, b) => (b.weight * b.reps > a.weight * a.reps ? b : a), sets[0]);
    return {
      maxWeight: Math.max(0, ...all.map((s) => s.maxWeight)),
      oneRm: Math.max(0, ...all.map((s) => s.oneRm)),
      volume: Math.max(0, ...all.map((s) => s.volume)),
      bestSet: bestSet ?? { weight: 0, reps: 0 },
    };
  });

  ngOnInit() {
    const id = Number(this.id());
    forkJoin({ exercises: this.api.exercises(), history: this.api.exerciseHistory(id) }).subscribe({
      next: ({ exercises, history }) => {
        this.exercise.set(exercises.find((e) => e.id === id) ?? null);
        this.sessions.set(this.group(history));
        this.loading.set(false);
      },
      error: (err) => { this.error.set(errorMessage(err, this.i18n.t('common.errorGeneric'))); this.loading.set(false); },
    });
  }

  private group(entries: ExerciseHistoryEntry[]): SessionStats[] {
    const map = new Map<number, SessionStats>();
    for (const raw of entries) {
      const e = { ...raw, weight: Number(raw.weight), reps: Number(raw.reps) };
      const s = map.get(e.sessionId) ?? {
        sessionId: e.sessionId, performedAt: e.performedAt, sets: [], maxWeight: 0, oneRm: 0, volume: 0, reps: 0,
      };
      s.sets.push(e);
      s.maxWeight = Math.max(s.maxWeight, e.weight);
      s.oneRm = Math.max(s.oneRm, epley(e.weight, e.reps));
      s.volume += e.weight * e.reps;
      s.reps += e.reps;
      map.set(e.sessionId, s);
    }
    return [...map.values()];
  }

  private cutoff(p: Period): Date | null {
    if (p === 'ALL') return null;
    const d = new Date();
    if (p === '1M') d.setMonth(d.getMonth() - 1);
    if (p === '3M') d.setMonth(d.getMonth() - 3);
    if (p === '1A') d.setFullYear(d.getFullYear() - 1);
    return d;
  }
}
