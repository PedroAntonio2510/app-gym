import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of, switchMap } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { PersonalRecord, Session, SessionSummary } from '../../core/models';

type PeriodWeeks = 4 | 8 | 12;

interface WeekBucket {
  start: Date;
  label: string;
  volumeKg: number;
  displayValue: string;
  heightPct: number;
  isLatest: boolean;
}

@Component({
  selector: 'app-records',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="progress-screen">
      <!-- Progress overview -->
      <section class="overview">
        <div class="period-row">
          <span class="eyebrow">{{ i18n.t('progress.eyebrow') }}</span>

          <label class="period-pill">
            <select [ngModel]="weeks()" (ngModelChange)="setPeriod($event)" [attr.aria-label]="i18n.t('progress.title')">
              <option [ngValue]="4">{{ i18n.t('progress.last4w') }}</option>
              <option [ngValue]="8">{{ i18n.t('progress.last8w') }}</option>
              <option [ngValue]="12">{{ i18n.t('progress.last12w') }}</option>
            </select>
            <img src="/assets/chevron-down.svg" alt="" width="13" height="13" />
          </label>
        </div>

        <h1>{{ i18n.t('progress.title') }}</h1>
        <p class="date-range">{{ dateRangeLabel() }}</p>
      </section>

      <!-- Training totals -->
      <section class="totals-grid">
        <div class="stat-tile">
          <span class="tile-label">{{ i18n.t('progress.workouts') }}</span>
          <strong class="tile-value">{{ filteredSessions().length }}</strong>
          <span class="tile-sub">{{ i18n.t('progress.sessionsCompleted') }}</span>
        </div>

        <div class="stat-tile">
          <span class="tile-label">{{ i18n.t('progress.totalVolume') }}</span>
          <strong class="tile-value">{{ totalVolumeDisplay() }}</strong>
          <span class="tile-sub">{{ i18n.t('progress.weightLifted') }}</span>
        </div>
      </section>

      <!-- Weekly training volume dark card -->
      <section class="volume-card">
        <div class="volume-head">
          <h2>{{ i18n.t('progress.weeklyVolume') }}</h2>
          @if (deltaBadge(); as badge) {
            <span class="delta-badge">{{ badge }}</span>
          }
        </div>
        <p class="volume-sub">{{ i18n.t('progress.weeklyVolumeSub') }}</p>

        @if (loading()) {
          <div class="chart-loading">{{ i18n.t('progress.loadingChart') }}</div>
        } @else {
          <div class="chart-plot">
            <!-- Horizontal gridlines -->
            <div class="grid-row top">
              <span class="y-label">{{ chartData().topLabel }}</span>
              <div class="grid-line"></div>
            </div>
            <div class="grid-row mid">
              <span class="y-label">{{ chartData().midLabel }}</span>
              <div class="grid-line"></div>
            </div>
            <div class="grid-row base">
              <span class="y-label">{{ chartData().baseLabel }}</span>
              <div class="grid-line"></div>
            </div>

            <!-- Bars overlay -->
            <div class="bars-area">
              @for (bar of chartData().bars; track bar.label) {
                <div class="bar-col" [class.latest]="bar.isLatest">
                  <div class="bar-track">
                    <div class="bar-stack" [style.height.%]="bar.heightPct">
                      <span class="bar-val">{{ bar.displayValue }}</span>
                      <div class="bar-rect" [class.empty-bar]="bar.volumeKg === 0"></div>
                    </div>
                  </div>
                  <span class="x-label">{{ bar.label }}</span>
                </div>
              }
            </div>
          </div>
        }
      </section>

      <!-- Personal records -->
      <section class="records-section">
        <div class="records-head">
          <h2>{{ i18n.t('progress.personalRecords') }}</h2>
          <span class="eyebrow">{{ i18n.t('progress.allTime') }}</span>
        </div>

        @if (loading()) {
          <div class="state-msg">{{ i18n.t('progress.loadingRecords') }}</div>
        } @else {
          <div class="records-list">
            @for (r of topRecords(); track r.id; let i = $index) {
              <a [routerLink]="['/exercises', r.exerciseId]" class="record-row">
                <div class="record-icon" [class.highlight]="i === 0">
                  <img src="/assets/trophy.svg" alt="" width="19" height="19" />
                </div>
                <div class="record-details">
                  <strong>{{ r.exerciseName }}</strong>
                  <span>{{ i18n.formatNumber(r.weight) }} kg × {{ r.reps }} {{ i18n.t(r.reps === 1 ? 'common.rep' : 'common.reps') }}</span>
                </div>
                <span class="record-date">{{ formatPrDate(r.achievedAt) }}</span>
              </a>
            } @empty {
              <div class="empty-records">
                {{ i18n.t('progress.emptyRecords') }}
              </div>
            }
          </div>
        }
      </section>
    </div>
  `,
  styles: `
    .progress-screen {
      max-width: 480px;
      margin: 0 auto;
      padding: 24px;
      display: flex;
      flex-direction: column;
      gap: 17px;
    }

    /* Overview */
    .overview {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .period-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
    }

    .eyebrow {
      font-family: var(--font-mono);
      font-weight: 500;
      font-size: 10px;
      line-height: 12px;
      letter-spacing: 0.8px;
      color: var(--ink-muted);
    }

    .period-pill {
      position: relative;
      display: inline-flex;
      align-items: center;
      gap: 3px;
      background: var(--surface);
      border-radius: 6px;
      padding: 4px 8px;
      cursor: pointer;

      select {
        appearance: none;
        -webkit-appearance: none;
        border: none;
        background: transparent;
        font-family: var(--font-sans);
        font-weight: 600;
        font-size: 11px;
        line-height: 14px;
        color: var(--ink);
        padding: 0 2px 0 0;
        outline: none;
        cursor: pointer;
      }

      img { pointer-events: none; flex-shrink: 0; }
    }

    .overview h1 {
      margin: 0;
      font-family: var(--font-sans);
      font-weight: 800;
      font-size: 40px;
      line-height: 45px;
      letter-spacing: -2.1px;
      color: var(--ink);
    }

    .date-range {
      margin: 0;
      font-family: var(--font-sans);
      font-weight: 400;
      font-size: 14px;
      line-height: 17px;
      color: var(--ink-muted);
    }

    /* Totals tiles */
    .totals-grid {
      display: flex;
      gap: 9px;
      width: 100%;
    }

    .stat-tile {
      flex: 1;
      min-width: 0;
      background: var(--surface);
      border-radius: 10px;
      padding: 11px 12px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .tile-label {
      font-family: var(--font-mono);
      font-weight: 500;
      font-size: 10px;
      line-height: 12px;
      letter-spacing: 0.8px;
      color: var(--ink-muted);
    }

    .tile-value {
      font-family: var(--font-sans);
      font-weight: 800;
      font-size: 28px;
      line-height: 32px;
      letter-spacing: -1.2px;
      color: var(--ink);
      font-variant-numeric: tabular-nums;
    }

    .tile-sub {
      font-family: var(--font-sans);
      font-weight: 400;
      font-size: 11px;
      line-height: 14px;
      color: var(--ink-muted);
    }

    /* Dark weekly volume card */
    .volume-card {
      background: var(--card-dark);
      border-radius: 12px;
      padding: 12px 13px;
      display: flex;
      flex-direction: column;
      gap: 9px;
      width: 100%;
    }

    .volume-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .volume-head h2 {
      margin: 0;
      font-family: var(--font-sans);
      font-weight: 700;
      font-size: 16px;
      line-height: 20px;
      color: var(--on-dark);
    }

    .delta-badge {
      background: var(--lime);
      color: var(--ink);
      border-radius: 5px;
      padding: 4px 7px;
      font-family: var(--font-mono);
      font-weight: 500;
      font-size: 10px;
      line-height: 12px;
      letter-spacing: 0.8px;
      white-space: nowrap;
    }

    .volume-sub {
      margin: 0;
      font-family: var(--font-sans);
      font-weight: 400;
      font-size: 11px;
      line-height: 14px;
      color: #d0d6c7;
    }

    .chart-loading {
      height: 132px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #cdd3c3;
      font-size: 12px;
    }

    /* Bar chart plot */
    .chart-plot {
      position: relative;
      height: 132px;
      width: 100%;
    }

    .grid-row {
      position: absolute;
      left: 0;
      right: 0;
      display: flex;
      align-items: center;
      gap: 6px;
      pointer-events: none;
    }
    .grid-row.top { top: 9px; }
    .grid-row.mid { top: 55px; }
    .grid-row.base { top: 101px; }

    .y-label {
      width: 44px;
      font-family: var(--font-mono);
      font-weight: 500;
      font-size: 9px;
      line-height: 11px;
      color: #cdd3c3;
      flex-shrink: 0;
      white-space: nowrap;
      text-align: right;
    }

    .grid-line {
      flex: 1;
      height: 1px;
      background: #4b5441;
    }

    .bars-area {
      position: absolute;
      left: 50px;
      right: 0;
      top: 14px;
      bottom: 0;
      display: flex;
      align-items: stretch;
      justify-content: space-around;
      gap: 6px;
    }

    .bar-col {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    .bar-track {
      height: 92px; /* 14px -> 106px matches Figma gridline span */
      width: 100%;
      display: flex;
      align-items: flex-end;
      justify-content: center;
    }

    .bar-stack {
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-end;
      width: 100%;
      max-width: 32px;
      min-height: 2px;
      transition: height 0.25s ease;
    }

    .bar-val {
      position: absolute;
      bottom: calc(100% + 4px);
      font-family: var(--font-mono);
      font-weight: 500;
      font-size: 9px;
      line-height: 11px;
      color: #e2e7da;
      white-space: nowrap;
    }

    .bar-rect {
      width: 100%;
      height: 100%;
      border-radius: 4px;
      background: #a5b28a;
    }

    .bar-rect.empty-bar {
      height: 3px;
      opacity: 0.35;
    }

    .x-label {
      margin-top: 12px;
      font-family: var(--font-mono);
      font-weight: 500;
      font-size: 9px;
      line-height: 11px;
      color: #cdd3c3;
      white-space: nowrap;
    }

    .bar-col.latest .bar-rect {
      background: var(--lime);
    }

    .bar-col.latest .bar-val,
    .bar-col.latest .x-label {
      color: var(--lime);
    }

    /* Personal records */
    .records-section {
      display: flex;
      flex-direction: column;
      gap: 7px;
      width: 100%;
    }

    .records-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .records-head h2 {
      margin: 0;
      font-family: var(--font-sans);
      font-weight: 700;
      font-size: 19px;
      line-height: 24px;
      color: var(--ink);
    }

    .records-list {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .record-row {
      display: flex;
      align-items: center;
      gap: 12px;
      height: 47px;
      color: inherit;
      &:active { opacity: 0.72; }
    }

    .record-icon {
      width: 36px;
      height: 36px;
      border-radius: 8px;
      background: var(--surface);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .record-icon.highlight {
      background: #e9f2bd;
    }

    .record-details {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 3px;

      strong {
        font-family: var(--font-sans);
        font-weight: 700;
        font-size: 13px;
        line-height: 16px;
        color: var(--ink);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      span {
        font-family: var(--font-sans);
        font-weight: 400;
        font-size: 11px;
        line-height: 14px;
        color: var(--ink-muted);
      }
    }

    .record-date {
      font-family: var(--font-mono);
      font-weight: 500;
      font-size: 10px;
      line-height: 12px;
      letter-spacing: 0.8px;
      color: var(--ink-muted);
      white-space: nowrap;
      flex-shrink: 0;
    }

    .state-msg, .empty-records {
      padding: 18px 0;
      text-align: center;
      font-size: 13px;
      color: var(--ink-muted);
    }
  `,
})
export class RecordsPage implements OnInit {
  private api = inject(ApiService);
  i18n = inject(I18nService);

  weeks = signal<PeriodWeeks>(4);
  sessions = signal<SessionSummary[]>([]);
  sessionDetails = signal<Record<number, Session>>({});
  records = signal<PersonalRecord[]>([]);
  loading = signal(true);

  /** Início (segunda-feira) da janela selecionada. */
  readonly periodRange = computed(() => {
    const w = this.weeks();
    const now = new Date();
    const mondayOffset = (now.getDay() + 6) % 7;
    const currentMonday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - mondayOffset);
    const start = new Date(currentMonday.getFullYear(), currentMonday.getMonth(), currentMonday.getDate() - (w - 1) * 7);
    const end = new Date(currentMonday.getFullYear(), currentMonday.getMonth(), currentMonday.getDate() + 6, 23, 59, 59, 999);
    return { start, end, currentMonday };
  });

  readonly dateRangeLabel = computed(() => {
    const { start, end } = this.periodRange();
    const s = this.i18n.formatDate(start, { month: 'short', day: 'numeric' });
    const e = this.i18n.formatDate(end, { month: 'short', day: 'numeric' });
    return `${s} – ${e}, ${end.getFullYear()}`;
  });

  readonly filteredSessions = computed(() => {
    const { start, end } = this.periodRange();
    return this.sessions().filter((s) => {
      const t = new Date(s.performedAt).getTime();
      return t >= start.getTime() && t <= end.getTime();
    });
  });

  readonly totalVolumeKg = computed(() => {
    const details = this.sessionDetails();
    return this.filteredSessions().reduce((total, s) => {
      const full = details[s.id];
      if (!full) return total;
      return total + full.sets.reduce((acc, set) => acc + set.weight * set.reps, 0);
    }, 0);
  });

  readonly totalVolumeDisplay = computed(() => {
    const kg = Math.round(this.totalVolumeKg());
    return `${this.i18n.formatNumber(kg, 0)} kg`;
  });

  readonly chartData = computed(() => {
    const { start } = this.periodRange();
    const totalWeeks = this.weeks();
    const bucketCount = 4;
    const daysPerBucket = (totalWeeks * 7) / bucketCount;
    const details = this.sessionDetails();
    const sessions = this.filteredSessions();

    const rawBuckets = Array.from({ length: bucketCount }, (_, i) => {
      const bStart = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i * daysPerBucket);
      const bEnd = new Date(start.getFullYear(), start.getMonth(), start.getDate() + (i + 1) * daysPerBucket);
      const vol = sessions
        .filter((s) => {
          const t = new Date(s.performedAt).getTime();
          return t >= bStart.getTime() && t < bEnd.getTime();
        })
        .reduce((sum, s) => {
          const full = details[s.id];
          if (!full) return sum;
          return sum + full.sets.reduce((a, set) => a + set.weight * set.reps, 0);
        }, 0);
      return {
        start: bStart,
        label: this.i18n.formatDate(bStart, { month: 'short', day: '2-digit' }),
        volumeKg: vol,
        isLatest: i === bucketCount - 1,
      };
    });

    const maxKg = Math.max(...rawBuckets.map((b) => b.volumeKg), 0);
    const ceiling = niceCeilingKg(maxKg);

    const bars: WeekBucket[] = rawBuckets.map((b) => {
      const rounded = Math.round(b.volumeKg);
      const pct = ceiling > 0 ? Math.min(100, Math.round((b.volumeKg / ceiling) * 100)) : 0;
      return {
        ...b,
        displayValue: rounded === 0 ? '0' : this.i18n.formatNumber(rounded, 0),
        heightPct: b.volumeKg > 0 ? Math.max(8, pct) : 0,
      };
    });

    const mid = Math.round(ceiling / 2);

    return {
      bars,
      topLabel: `${this.i18n.formatNumber(ceiling, 0)} kg`,
      midLabel: `${this.i18n.formatNumber(mid, 0)} kg`,
      baseLabel: '0 kg',
    };
  });

  readonly deltaBadge = computed<string | null>(() => {
    const bars = this.chartData().bars;
    if (bars.length < 2) return null;
    const latest = bars[bars.length - 1].volumeKg;
    const prior = bars[bars.length - 2].volumeKg;
    if (prior <= 0) return latest > 0 ? this.i18n.t('progress.newStreak') : null;
    const pct = Math.round(((latest - prior) / prior) * 100);
    const sign = pct >= 0 ? '+' : '';
    return this.i18n.t('progress.vsPriorWk', { delta: `${sign}${pct}` });
  });

  readonly topRecords = computed(() => {
    const all = this.records();
    const prs = all.filter((r) => r.type === 'MAX_WEIGHT');
    const source = prs.length ? prs : all;
    // Mantém o recorde mais alto (ou mais recente) por exercício para exibir a lista de PRs limpa
    const byExercise = new Map<number, PersonalRecord>();
    for (const r of source) {
      const existing = byExercise.get(r.exerciseId);
      if (!existing || r.weight > existing.weight || (r.weight === existing.weight && r.achievedAt > existing.achievedAt)) {
        byExercise.set(r.exerciseId, r);
      }
    }
    return [...byExercise.values()].sort((a, b) => b.achievedAt.localeCompare(a.achievedAt));
  });

  ngOnInit() {
    this.loadData();
  }

  setPeriod(w: PeriodWeeks) {
    this.weeks.set(w);
    this.hydrateMissingSessions();
  }

  formatPrDate(iso: string): string {
    return this.i18n.formatDate(iso, { month: 'short', day: '2-digit' }).toUpperCase();
  }

  private loadData() {
    this.loading.set(true);
    forkJoin({
      sessions: this.api.sessions(),
      records: this.api.records(),
    }).pipe(
      switchMap(({ sessions, records }) => {
        this.sessions.set(sessions);
        this.records.set(records);
        return this.fetchDetailsForFiltered();
      }),
    ).subscribe({
      next: () => this.loading.set(false),
      error: () => this.loading.set(false),
    });
  }

  private hydrateMissingSessions() {
    this.fetchDetailsForFiltered().subscribe();
  }

  private fetchDetailsForFiltered() {
    const known = this.sessionDetails();
    const missing = this.filteredSessions().filter((s) => !known[s.id]);
    if (!missing.length) return of(null);

    return forkJoin(
      missing.map((s) => this.api.session(s.id).pipe(catchError(() => of(null)))),
    ).pipe(
      switchMap((loaded) => {
        this.sessionDetails.update((map) => {
          const next = { ...map };
          for (const s of loaded) {
            if (s) next[s.id] = s;
          }
          return next;
        });
        return of(null);
      }),
    );
  }
}

function niceCeilingKg(maxKg: number): number {
  if (maxKg <= 0) return 1000;
  const target = maxKg * 1.15;
  const magnitude = Math.pow(10, Math.floor(Math.log10(target)));
  const normalized = target / magnitude;
  const nice = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return nice * magnitude;
}
