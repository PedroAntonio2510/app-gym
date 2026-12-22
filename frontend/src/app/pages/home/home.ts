import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ActiveWorkoutService } from '../../core/active-workout.service';
import { ApiService } from '../../core/api.service';
import { SessionSummary, Workout } from '../../core/models';

interface WeekDayCell {
  letter: string;
  dayNumber: number;
  completed: boolean;
  isToday: boolean;
}

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  template: `
    <div class="train-screen">
      <!-- Training overview -->
      <section class="overview">
        <p class="date-eyebrow">{{ todayLabel }}</p>
        <h1>Your training</h1>
        <p class="subtitle">
          @if (active.current()) {
            Workout in progress · {{ active.elapsed() }}
          } @else {
            Pick up where you left off.
          }
        </p>
      </section>

      <!-- Next workout card -->
      <section class="next-card">
        <img src="/assets/weight-plate-diagram.svg" alt="" class="plate-diagram" />

        <span class="next-badge">{{ active.current() ? 'IN PROGRESS' : 'NEXT UP' }}</span>

        <div class="routine-details">
          <h2>{{ nextTitle() }}</h2>
          <p>{{ nextSubtitle() }}</p>
        </div>

        <div class="workout-estimate">
          <img src="/assets/clock.svg" alt="" width="15" height="15" />
          <span>{{ nextEstimate() }}</span>
        </div>

        <a routerLink="/sessions/new" [queryParams]="nextQueryParams()" class="start-btn">
          <span>{{ active.current() ? 'Resume workout' : 'Start workout' }}</span>
          <img src="/assets/arrow-right.svg" alt="" width="18" height="18" />
        </a>
      </section>

      <!-- Weekly consistency -->
      <section class="weekly">
        <div class="section-head">
          <h3>This week</h3>
          <span class="mono-counter">{{ weekCompletedCount() }} OF {{ weekGoal() }} WORKOUTS</span>
        </div>

        <div class="calendar-strip">
          @for (day of weekDays(); track $index) {
            <div class="day-col">
              <span class="day-letter">{{ day.letter }}</span>
              <div class="day-box" [class.completed]="day.completed" [class.today]="!day.completed && day.isToday">
                @if (day.completed) {
                  <img src="/assets/check.svg" alt="Completed" width="15" height="15" />
                } @else {
                  <span>{{ day.dayNumber }}</span>
                }
              </div>
            </div>
          }
        </div>
      </section>

      <!-- Recent workouts -->
      <section class="recent">
        <div class="section-head">
          <h3>Recent workouts</h3>
          <a routerLink="/sessions" class="history-link">
            <span>View history</span>
            <img src="/assets/chevron-sm.svg" alt="" width="14" height="14" />
          </a>
        </div>

        @if (loading()) {
          <div class="state-msg">Loading workouts...</div>
        } @else {
          @for (s of recentSessions(); track s.id; let last = $last) {
            <a [routerLink]="['/sessions', s.id]" class="session-row">
              <div class="workout-icon">
                <img src="/assets/dumbbell.svg" alt="" width="19" height="19" />
              </div>
              <div class="session-details">
                <strong>{{ s.workoutName ?? 'Free workout' }}</strong>
                <span>{{ formatSessionMeta(s) }}</span>
              </div>
              <img src="/assets/chevron-md.svg" alt="" width="16" height="16" class="row-chevron" />
            </a>
            @if (!last) {
              <div class="session-divider"></div>
            }
          } @empty {
            <div class="empty-recent">
              <p>No workouts logged yet.</p>
              <a routerLink="/sessions/new" class="empty-cta">Log your first session</a>
            </div>
          }
        }
      </section>
    </div>
  `,
  styles: `
    .train-screen {
      max-width: 480px;
      margin: 0 auto;
      padding: 24px;
      display: flex;
      flex-direction: column;
      gap: 19px;
    }

    /* Overview */
    .overview {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .date-eyebrow {
      margin: 0;
      font-family: var(--font-mono);
      font-weight: 500;
      font-size: 10px;
      line-height: 12px;
      letter-spacing: 0.8px;
      color: var(--ink-muted);
      text-transform: uppercase;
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

    .subtitle {
      margin: 0;
      font-family: var(--font-sans);
      font-weight: 400;
      font-size: 14px;
      line-height: 17px;
      color: var(--ink-muted);
    }

    /* Next workout dark hero card */
    .next-card {
      position: relative;
      overflow: hidden;
      background: var(--card-dark);
      border-radius: 14px;
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .plate-diagram {
      position: absolute;
      right: -12px;
      top: 0;
      width: 166px;
      height: 148px;
      pointer-events: none;
      user-select: none;
    }

    .next-badge {
      position: relative;
      z-index: 1;
      align-self: flex-start;
      background: var(--lime);
      color: var(--ink);
      border-radius: 5px;
      padding: 5px 8px;
      font-family: var(--font-mono);
      font-weight: 500;
      font-size: 10px;
      line-height: 12px;
      letter-spacing: 0.8px;
    }

    .routine-details {
      position: relative;
      z-index: 1;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .routine-details h2 {
      margin: 0;
      font-family: var(--font-sans);
      font-weight: 800;
      font-size: 34px;
      line-height: 42px;
      letter-spacing: -1.2px;
      color: var(--on-dark);
    }

    .routine-details p {
      margin: 0;
      font-family: var(--font-sans);
      font-weight: 500;
      font-size: 13px;
      line-height: 16px;
      color: var(--on-dark-muted);
    }

    .workout-estimate {
      position: relative;
      z-index: 1;
      display: flex;
      align-items: center;
      gap: 6px;
      font-family: var(--font-sans);
      font-weight: 500;
      font-size: 12px;
      line-height: 15px;
      color: var(--on-dark-muted);
    }

    .start-btn {
      position: relative;
      z-index: 1;
      display: flex;
      align-items: center;
      justify-content: space-between;
      height: 44px;
      padding: 0 14px;
      border-radius: 9px;
      background: var(--lime);
      color: var(--ink);
      font-family: var(--font-sans);
      font-weight: 700;
      font-size: 13px;
      line-height: 16px;
      transition: opacity 0.15s;
      &:active { opacity: 0.88; }
    }

    /* Section headings */
    .section-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .section-head h3 {
      margin: 0;
      font-family: var(--font-sans);
      font-weight: 700;
      font-size: 19px;
      line-height: 24px;
      color: var(--ink);
    }

    .mono-counter {
      font-family: var(--font-mono);
      font-weight: 500;
      font-size: 10px;
      line-height: 12px;
      letter-spacing: 0.8px;
      color: var(--ink-muted);
    }

    /* Weekly consistency */
    .weekly {
      display: flex;
      flex-direction: column;
      gap: 9px;
    }

    .calendar-strip {
      background: var(--surface);
      border-radius: 12px;
      padding: 9px 8px;
      display: flex;
      gap: 6px;
      align-items: center;
    }

    .day-col {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 5px;
    }

    .day-letter {
      font-family: var(--font-sans);
      font-weight: 600;
      font-size: 10px;
      line-height: 12px;
      color: var(--ink-muted);
    }

    .day-box {
      width: 33px;
      height: 29px;
      border-radius: 6px;
      background: var(--bg);
      color: var(--ink-muted);
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: var(--font-sans);
      font-weight: 500;
      font-size: 11px;
      line-height: 14px;
    }

    .day-box.completed {
      background: var(--ink);
    }

    .day-box.today {
      background: var(--lime);
      color: var(--ink);
      font-weight: 700;
    }

    /* Recent workouts */
    .recent {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .history-link {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      font-family: var(--font-sans);
      font-weight: 600;
      font-size: 12px;
      line-height: 15px;
      color: var(--ink-muted);
      &:hover { color: var(--ink); }
    }

    .session-row {
      display: flex;
      align-items: center;
      gap: 12px;
      height: 51px;
      color: inherit;
      &:active { opacity: 0.7; }
    }

    .workout-icon {
      width: 37px;
      height: 37px;
      border-radius: 8px;
      background: var(--surface);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .session-details {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .session-details strong {
      font-family: var(--font-sans);
      font-weight: 700;
      font-size: 14px;
      line-height: 17px;
      color: var(--ink);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .session-details span {
      font-family: var(--font-sans);
      font-weight: 400;
      font-size: 12px;
      line-height: 15px;
      color: var(--ink-muted);
    }

    .row-chevron {
      flex-shrink: 0;
    }

    .session-divider {
      height: 1px;
      background: var(--divider);
      width: 100%;
    }

    .state-msg, .empty-recent {
      padding: 20px 0;
      text-align: center;
      color: var(--ink-muted);
      font-size: 13px;
    }

    .empty-recent p { margin: 0 0 8px; }
    .empty-cta {
      font-weight: 700;
      color: var(--ink);
      text-decoration: underline;
    }
  `,
})
export class HomePage implements OnInit {
  active = inject(ActiveWorkoutService);
  private api = inject(ApiService);

  loading = signal(true);
  sessions = signal<SessionSummary[]>([]);
  workouts = signal<Workout[]>([]);

  readonly todayLabel = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date()).toUpperCase();

  readonly nextWorkout = computed<Workout | null>(() => {
    const list = this.workouts();
    if (!list.length) return null;
    const latestSession = this.sessions()[0];
    if (latestSession?.workoutId) {
      const idx = list.findIndex((w) => w.id === latestSession.workoutId);
      if (idx >= 0) return list[(idx + 1) % list.length];
    }
    return list[0];
  });

  readonly nextTitle = computed(() => {
    const cur = this.active.current();
    if (cur) return cur.workoutName ?? 'Active session';
    return this.nextWorkout()?.name ?? 'Quick workout';
  });

  readonly nextSubtitle = computed(() => {
    const cur = this.active.current();
    if (cur) {
      const count = cur.blocks.length;
      return `${count} ${count === 1 ? 'exercise' : 'exercises'} in progress`;
    }
    const w = this.nextWorkout();
    if (!w) return 'Create a routine or train freely';
    if (w.description?.trim()) return w.description;
    const names = w.exercises.slice(0, 3).map((e) => e.exerciseName);
    return names.length ? names.join(', ') : 'Ready when you are';
  });

  readonly nextEstimate = computed(() => {
    const cur = this.active.current();
    if (cur) {
      const count = cur.blocks.length;
      return `${this.active.elapsed()}  ·  ${count} ${count === 1 ? 'exercise' : 'exercises'}`;
    }
    const w = this.nextWorkout();
    if (!w) return 'Custom session';
    const exCount = w.exercises.length;
    const totalSets = w.exercises.reduce((acc, e) => acc + e.sets, 0);
    const estMinutes = Math.max(15, Math.round(totalSets * 3.2));
    return `${estMinutes} min  ·  ${exCount} ${exCount === 1 ? 'exercise' : 'exercises'}`;
  });

  readonly nextQueryParams = computed(() => {
    if (this.active.current()) return null;
    const w = this.nextWorkout();
    return w ? { workoutId: w.id } : null;
  });

  readonly weekGoal = computed(() => Math.max(3, this.workouts().length || 3));

  readonly weekDays = computed<WeekDayCell[]>(() => {
    const letters = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    const now = new Date();
    const todayKey = toDateKey(now);
    const mondayOffset = (now.getDay() + 6) % 7;
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - mondayOffset);

    const completedKeys = new Set(
      this.sessions().map((s) => toDateKey(new Date(s.performedAt))),
    );

    return letters.map((letter, i) => {
      const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
      const key = toDateKey(d);
      return {
        letter,
        dayNumber: d.getDate(),
        completed: completedKeys.has(key),
        isToday: key === todayKey,
      };
    });
  });

  readonly weekCompletedCount = computed(() =>
    this.weekDays().filter((d) => d.completed).length,
  );

  readonly recentSessions = computed(() => this.sessions().slice(0, 3));

  ngOnInit() {
    forkJoin({ sessions: this.api.sessions(), workouts: this.api.workouts() }).subscribe({
      next: ({ sessions, workouts }) => {
        this.sessions.set(sessions);
        this.workouts.set(workouts);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  formatSessionMeta(s: SessionSummary): string {
    const datePart = new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }).format(new Date(s.performedAt));
    return `${datePart} · ${s.totalSets} ${s.totalSets === 1 ? 'set' : 'sets'}`;
  }
}

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
