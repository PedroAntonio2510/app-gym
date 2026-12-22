import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService, errorMessage } from '../../core/api.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { Exercise, MuscleGroup, SessionSummary, Workout, formatRest } from '../../core/models';

const UPPER_MUSCLES = new Set<MuscleGroup>(['CHEST', 'BACK', 'SHOULDERS', 'BICEPS', 'TRICEPS', 'FOREARMS']);
const LOWER_MUSCLES = new Set<MuscleGroup>(['QUADRICEPS', 'HAMSTRINGS', 'GLUTES', 'CALVES']);

@Component({
  selector: 'app-workouts',
  imports: [RouterLink],
  template: `
    <div class="routines-screen">
      <!-- Routine library introduction -->
      <section class="intro">
        <p class="eyebrow">{{ i18n.t('routines.eyebrow') }}</p>
        <h1>{{ i18n.t('routines.title') }}</h1>
        <p class="subtitle">{{ i18n.t('routines.subtitle') }}</p>
      </section>

      @if (error()) { <div class="alert alert-error">{{ error() }}</div> }

      <!-- Saved routines heading -->
      <div class="section-head">
        <h2>{{ i18n.t('routines.saved') }}</h2>
        <span class="mono-counter">{{ templateCountLabel() }}</span>
      </div>

      @if (loading()) {
        <div class="loading">{{ i18n.t('routines.loading') }}</div>
      } @else {
        <!-- Routine library -->
        <div class="routine-list">
          @for (w of workouts(); track w.id; let i = $index) {
            <article
              class="routine-card"
              [class.featured]="w.id === featuredId()"
              [class.expanded]="expandedId() === w.id"
            >
              <button
                type="button"
                class="card-trigger"
                (click)="toggleExpand(w.id)"
                [attr.aria-expanded]="expandedId() === w.id"
              >
                <div class="card-top">
                  <div class="routine-num" [class.featured]="w.id === featuredId()">
                    {{ padIndex(i + 1) }}
                  </div>

                  <div class="routine-identity">
                    <span class="category-tag">{{ categoryLabel(w) }}</span>
                    <h3>{{ w.name }}</h3>
                  </div>

                  <img
                    src="/assets/chevron-lg.svg"
                    alt=""
                    width="18"
                    height="18"
                    class="chevron"
                    [class.rotated]="expandedId() === w.id"
                  />
                </div>

                <div class="card-divider"></div>

                <div class="routine-details">
                  <p class="exercise-preview">{{ exercisePreview(w) }}</p>
                  <div class="routine-meta">
                    <img src="/assets/clock-muted.svg" alt="" width="14" height="14" />
                    <span>{{ estimateMeta(w) }}</span>
                  </div>
                </div>
              </button>

              @if (expandedId() === w.id) {
                <div class="card-drawer">
                  @if (w.exercises.length) {
                    <ul class="exercise-breakdown">
                      @for (e of w.exercises; track e.id) {
                        <li>
                          <span class="ex-name">{{ e.exerciseName }}</span>
                          <span class="ex-spec">
                            {{ e.sets }}×{{ e.reps }} · {{ i18n.formatNumber(e.weight) }} kg
                            @if (e.restSeconds) { · {{ formatRest(e.restSeconds) }} }
                          </span>
                        </li>
                      }
                    </ul>
                  }

                  <div class="drawer-actions">
                    <a
                      class="btn-start"
                      [routerLink]="['/sessions/new']"
                      [queryParams]="{ workoutId: w.id }"
                    >
                      <span>{{ i18n.t('home.startWorkout') }}</span>
                      <img src="/assets/arrow-right.svg" alt="" width="16" height="16" />
                    </a>
                    <a class="btn-secondary" [routerLink]="['/workouts', w.id]">{{ i18n.t('common.edit') }}</a>
                    <button type="button" class="btn-delete" (click)="remove(w)">{{ i18n.t('common.delete') }}</button>
                  </div>
                </div>
              }
            </article>
          } @empty {
            <div class="empty-routines">
              <p>{{ i18n.t('routines.emptyTitle') }}</p>
              <span>{{ i18n.t('routines.emptySub') }}</span>
            </div>
          }
        </div>
      }

      <!-- New routine CTA -->
      <a routerLink="/workouts/new" class="new-routine-btn">
        <span>{{ i18n.t('routines.newRoutine') }}</span>
        <img src="/assets/plus-lg.svg" alt="" width="17" height="17" />
      </a>
    </div>
  `,
  styles: `
    .routines-screen {
      max-width: 480px;
      margin: 0 auto;
      padding: 24px;
      display: flex;
      flex-direction: column;
      gap: 18px;
    }

    /* Intro */
    .intro {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .eyebrow {
      margin: 0;
      font-family: var(--font-mono);
      font-weight: 500;
      font-size: 10px;
      line-height: 12px;
      letter-spacing: 0.8px;
      color: var(--ink-muted);
    }

    .intro h1 {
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

    /* Section heading */
    .section-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
    }

    .section-head h2 {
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

    /* Routine cards */
    .routine-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
      width: 100%;
    }

    .routine-card {
      background: var(--white);
      border: 1px solid var(--divider);
      border-radius: 12px;
      overflow: hidden;
      transition: border-color 0.15s;
    }

    .routine-card.featured {
      background: #eef2d9;
    }

    .card-trigger {
      width: 100%;
      border: none;
      background: transparent;
      padding: 13px;
      display: flex;
      flex-direction: column;
      gap: 11px;
      text-align: left;
      cursor: pointer;
      color: inherit;
    }

    .card-top {
      display: flex;
      align-items: center;
      gap: 12px;
      width: 100%;
    }

    .routine-num {
      width: 46px;
      height: 47px;
      border-radius: 8px;
      background: var(--surface);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      font-family: var(--font-mono);
      font-weight: 500;
      font-size: 17px;
      line-height: 21px;
      color: var(--ink);
    }

    .routine-num.featured {
      background: var(--lime);
    }

    .routine-identity {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .category-tag {
      font-family: var(--font-mono);
      font-weight: 500;
      font-size: 10px;
      line-height: 12px;
      letter-spacing: 0.8px;
      color: var(--ink-muted);
      text-transform: uppercase;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .routine-identity h3 {
      margin: 0;
      font-family: var(--font-sans);
      font-weight: 700;
      font-size: 19px;
      line-height: 24px;
      color: var(--ink);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .chevron {
      flex-shrink: 0;
      transition: transform 0.18s ease;
    }

    .chevron.rotated {
      transform: rotate(90deg);
    }

    .card-divider {
      height: 1px;
      width: 100%;
      background: var(--divider);
    }

    .routine-card.featured .card-divider {
      background: #d8debd;
    }

    .routine-details {
      display: flex;
      flex-direction: column;
      gap: 4px;
      width: 100%;
    }

    .exercise-preview {
      margin: 0;
      font-family: var(--font-sans);
      font-weight: 500;
      font-size: 13px;
      line-height: 16px;
      color: var(--ink);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .routine-meta {
      display: flex;
      align-items: center;
      gap: 5px;
      font-family: var(--font-sans);
      font-weight: 400;
      font-size: 11px;
      line-height: 14px;
      color: var(--ink-muted);
    }

    /* Expanded drawer */
    .card-drawer {
      padding: 0 13px 13px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .exercise-breakdown {
      list-style: none;
      margin: 0;
      padding: 8px 0 0;
      border-top: 1px dashed var(--divider);
      display: flex;
      flex-direction: column;
      gap: 6px;

      li {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-size: 12px;
      }

      .ex-name {
        font-weight: 600;
        color: var(--ink);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .ex-spec {
        font-family: var(--font-mono);
        font-size: 10px;
        color: var(--ink-muted);
        white-space: nowrap;
      }
    }

    .drawer-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .btn-start {
      flex: 1;
      height: 38px;
      border-radius: 8px;
      background: var(--card-dark);
      color: var(--on-dark);
      padding: 0 12px;
      display: inline-flex;
      align-items: center;
      justify-content: space-between;
      font-family: var(--font-sans);
      font-weight: 700;
      font-size: 12px;
      img { filter: invert(1); }
      &:active { opacity: 0.88; }
    }

    .btn-secondary, .btn-delete {
      height: 38px;
      padding: 0 12px;
      border-radius: 8px;
      border: 1px solid var(--divider);
      background: var(--white);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-family: var(--font-sans);
      font-weight: 600;
      font-size: 12px;
      color: var(--ink);
      cursor: pointer;
      &:active { background: var(--surface); }
    }

    .btn-delete {
      color: var(--danger);
      border-color: rgba(217, 58, 74, 0.3);
    }

    /* Empty state */
    .empty-routines {
      background: var(--white);
      border: 1px solid var(--divider);
      border-radius: 12px;
      padding: 28px 16px;
      text-align: center;
      p { margin: 0 0 4px; font-weight: 700; font-size: 14px; color: var(--ink); }
      span { font-size: 12px; color: var(--ink-muted); }
    }

    /* New routine button */
    .new-routine-btn {
      display: flex;
      align-items: center;
      justify-content: space-between;
      height: 44px;
      width: 100%;
      padding: 0 13px;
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
  `,
})
export class WorkoutsPage implements OnInit {
  private api = inject(ApiService);
  i18n = inject(I18nService);
  formatRest = formatRest;

  workouts = signal<Workout[]>([]);
  exercises = signal<Exercise[]>([]);
  sessions = signal<SessionSummary[]>([]);
  loading = signal(true);
  error = signal('');
  expandedId = signal<number | null>(null);

  /** Destaca o próximo treino sugerido (ou o primeiro da lista). */
  readonly featuredId = computed<number | null>(() => {
    const list = this.workouts();
    if (!list.length) return null;
    const latest = this.sessions()[0];
    if (latest?.workoutId) {
      const idx = list.findIndex((w) => w.id === latest.workoutId);
      if (idx >= 0) return list[(idx + 1) % list.length].id;
    }
    return list[0].id;
  });

  readonly templateCountLabel = computed(() => {
    const n = this.workouts().length;
    const padded = String(n).padStart(2, '0');
    return `${padded} ${this.i18n.t(n === 1 ? 'routines.template' : 'routines.templates')}`;
  });

  ngOnInit() { this.load(); }

  load() {
    forkJoin({
      workouts: this.api.workouts(),
      exercises: this.api.exercises(),
      sessions: this.api.sessions(),
    }).subscribe({
      next: ({ workouts, exercises, sessions }) => {
        this.workouts.set(workouts);
        this.exercises.set(exercises);
        this.sessions.set(sessions);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(errorMessage(err));
        this.loading.set(false);
      },
    });
  }

  padIndex(n: number): string {
    return String(n).padStart(2, '0');
  }

  toggleExpand(id: number) {
    this.expandedId.set(this.expandedId() === id ? null : id);
  }

  categoryLabel(w: Workout): string {
    if (w.description?.trim() && w.description.trim().length <= 24) {
      return w.description.trim().toUpperCase();
    }
    const map = new Map(this.exercises().map((e) => [e.id, e.muscleGroup]));
    const groups = w.exercises.map((e) => map.get(e.exerciseId)).filter((g): g is MuscleGroup => !!g);
    if (!groups.length) return this.i18n.t('routines.template');

    const hasUpper = groups.some((g) => UPPER_MUSCLES.has(g));
    const hasLower = groups.some((g) => LOWER_MUSCLES.has(g));
    if (hasUpper && hasLower) return this.i18n.t('routines.catFullBody');
    if (hasUpper) return this.i18n.t('routines.catUpper');
    if (hasLower) return this.i18n.t('routines.catLower');
    if (groups.every((g) => g === 'CARDIO')) return this.i18n.t('routines.catCardio');
    if (groups.every((g) => g === 'ABS')) return this.i18n.t('routines.catCore');
    return this.i18n.t('routines.catFullBody');
  }

  exercisePreview(w: Workout): string {
    if (!w.exercises.length) return this.i18n.t('routines.noExercisesYet');
    const firstTwo = w.exercises.slice(0, 2).map((e) => e.exerciseName).join(', ');
    const remaining = w.exercises.length - 2;
    return remaining > 0 ? `${firstTwo} + ${remaining}` : firstTwo;
  }

  estimateMeta(w: Workout): string {
    const count = w.exercises.length;
    const totalSets = w.exercises.reduce((acc, e) => acc + e.sets, 0);
    const estMinutes = Math.max(15, Math.round(totalSets * 3.2));
    const unit = this.i18n.t(count === 1 ? 'common.exercise' : 'common.exercises');
    return `${estMinutes} min  ·  ${count} ${unit}`;
  }

  remove(w: Workout) {
    if (!confirm(this.i18n.t('routines.confirmDelete', { name: w.name }))) return;
    this.api.deleteWorkout(w.id).subscribe({
      next: () => {
        if (this.expandedId() === w.id) this.expandedId.set(null);
        this.load();
      },
      error: (err) => this.error.set(errorMessage(err, this.i18n.t('common.errorGeneric'))),
    });
  }
}
