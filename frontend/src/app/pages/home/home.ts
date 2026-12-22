import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ActiveWorkoutService } from '../../core/active-workout.service';
import { ApiService, errorMessage } from '../../core/api.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { Exercise, SessionSummary, Workout } from '../../core/models';
import { CreateExerciseModal } from '../../shared/create-exercise-modal';

type ExerciseFilter = 'ALL' | 'CUSTOM' | 'DEFAULT';

interface WeekDayCell {
  letter: string;
  dayNumber: number;
  completed: boolean;
  isToday: boolean;
}

@Component({
  selector: 'app-home',
  imports: [RouterLink, FormsModule, CreateExerciseModal],
  template: `
    <div class="train-screen">
      <!-- Training overview -->
      <section class="overview">
        <div class="overview-top">
          <div>
            <p class="date-eyebrow">{{ todayLabel() }}</p>
            <h1>{{ i18n.t('home.title') }}</h1>
          </div>
          <button
            type="button"
            class="search-trigger"
            (click)="openSearch()"
            [attr.aria-label]="i18n.t('home.searchAria')"
            [title]="i18n.t('home.searchAria')"
          >
            <img src="/assets/search.svg" [alt]="i18n.t('home.searchAria')" width="18" height="18" />
          </button>
        </div>
        <p class="subtitle">
          @if (active.current()) {
            {{ i18n.t('home.inProgressSub', { elapsed: active.elapsed() }) }}
          } @else {
            {{ i18n.t('home.idleSub') }}
          }
        </p>
      </section>

      <!-- Next workout card -->
      <section class="next-card">
        <img src="/assets/weight-plate-diagram.svg" alt="" class="plate-diagram" />

        <span class="next-badge">{{ active.current() ? i18n.t('home.badgeInProgress') : i18n.t('home.badgeNextUp') }}</span>

        <div class="routine-details">
          <h2>{{ nextTitle() }}</h2>
          <p>{{ nextSubtitle() }}</p>
        </div>

        <div class="workout-estimate">
          <img src="/assets/clock.svg" alt="" width="15" height="15" />
          <span>{{ nextEstimate() }}</span>
        </div>

        <a routerLink="/sessions/new" [queryParams]="nextQueryParams()" class="start-btn">
          <span>{{ active.current() ? i18n.t('home.resumeWorkout') : i18n.t('home.startWorkout') }}</span>
          <img src="/assets/arrow-right.svg" alt="" width="18" height="18" />
        </a>
      </section>

      <!-- Weekly consistency -->
      <section class="weekly">
        <div class="section-head">
          <h3>{{ i18n.t('home.thisWeek') }}</h3>
          <span class="mono-counter">{{ i18n.t('home.weekCounter', { done: weekCompletedCount(), goal: weekGoal() }) }}</span>
        </div>

        <div class="calendar-strip">
          @for (day of weekDays(); track $index) {
            <div class="day-col">
              <span class="day-letter">{{ day.letter }}</span>
              <div class="day-box" [class.completed]="day.completed" [class.today]="!day.completed && day.isToday">
                @if (day.completed) {
                  <img src="/assets/check.svg" [alt]="i18n.t('home.completed')" width="15" height="15" />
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
          <h3>{{ i18n.t('home.recentWorkouts') }}</h3>
          <a routerLink="/sessions" class="history-link">
            <span>{{ i18n.t('home.viewHistory') }}</span>
            <img src="/assets/chevron-sm.svg" alt="" width="14" height="14" />
          </a>
        </div>

        @if (loading()) {
          <div class="state-msg">{{ i18n.t('home.loadingWorkouts') }}</div>
        } @else {
          @for (s of recentSessions(); track s.id; let last = $last) {
            <a [routerLink]="['/sessions', s.id]" class="session-row">
              <div class="workout-icon">
                <img src="/assets/dumbbell.svg" alt="" width="19" height="19" />
              </div>
              <div class="session-details">
                <strong>{{ s.workoutName ?? i18n.t('common.freeWorkout') }}</strong>
                <span>{{ formatSessionMeta(s) }}</span>
              </div>
              <img src="/assets/chevron-md.svg" alt="" width="16" height="16" class="row-chevron" />
            </a>
            @if (!last) {
              <div class="session-divider"></div>
            }
          } @empty {
            <div class="empty-recent">
              <p>{{ i18n.t('home.noWorkouts') }}</p>
              <a routerLink="/sessions/new" class="empty-cta">{{ i18n.t('home.logFirst') }}</a>
            </div>
          }
        }
      </section>
    </div>

    <!-- Exercise search overlay -->
    @if (searchOpen()) {
      <div class="search-backdrop" (click)="searchOpen.set(false)">
        <section class="search-sheet" (click)="$event.stopPropagation()" [attr.aria-label]="i18n.t('home.searchAria')">
          <div class="sheet-head">
            <h2>{{ i18n.t('exercises.title') }}</h2>
            <div class="sheet-actions">
              <button type="button" class="btn btn-sm" (click)="openCreateModal()">{{ i18n.t('common.new') }}</button>
              <button type="button" class="icon-close" (click)="searchOpen.set(false)" [attr.aria-label]="i18n.t('common.close')">✕</button>
            </div>
          </div>

          @if (exerciseError()) {
            <div class="alert alert-error">{{ exerciseError() }}</div>
          }

          <div class="search-input-wrap">
            <img src="/assets/search.svg" alt="" width="16" height="16" />
            <input
              type="search"
              [placeholder]="i18n.t('exercises.searchPlaceholder')"
              [ngModel]="searchQuery()"
              (ngModelChange)="searchQuery.set($event)"
              autofocus
            />
            @if (searchQuery()) {
              <button type="button" class="clear-q" (click)="searchQuery.set('')" [attr.aria-label]="i18n.t('common.clear')">✕</button>
            }
          </div>

          <div class="search-filters">
            <div class="pill-tabs">
              <button type="button" [class.active]="originFilter() === 'ALL'" (click)="originFilter.set('ALL')">{{ i18n.t('common.all') }}</button>
              <button type="button" [class.active]="originFilter() === 'CUSTOM'" (click)="originFilter.set('CUSTOM')">{{ i18n.t('common.mine') }} ({{ customExercisesCount() }})</button>
              <button type="button" [class.active]="originFilter() === 'DEFAULT'" (click)="originFilter.set('DEFAULT')">{{ i18n.t('common.default') }}</button>
            </div>
            <select class="muscle-filter" [ngModel]="groupFilter()" (ngModelChange)="groupFilter.set($event)" [attr.aria-label]="i18n.t('exercises.muscleGroup')">
              <option value="">{{ i18n.t('exercises.allGroups') }}</option>
              @for (g of i18n.muscleGroups(); track g.value) {
                <option [value]="g.value">{{ g.label }}</option>
              }
            </select>
          </div>

          <div class="search-results">
            @for (e of filteredExercises(); track e.id) {
              <div class="ex-result-row">
                <a class="ex-result-main" [routerLink]="['/exercises', e.id]" (click)="searchOpen.set(false)">
                  <div class="ex-title-line">
                    <strong>{{ e.name }}</strong>
                    @if (!e.isDefault) {
                      <span class="badge badge-gold">{{ i18n.t('common.mineBadge') }}</span>
                    }
                  </div>
                  <span class="ex-muscle">{{ i18n.muscleLabel(e.muscleGroup) }}</span>
                </a>
                @if (!e.isDefault) {
                  <div class="ex-row-actions">
                    <button type="button" class="ex-action-btn" (click)="openEditModal(e)" [attr.aria-label]="i18n.t('common.edit')" [title]="i18n.t('common.edit')">✏️</button>
                    <button type="button" class="ex-action-btn danger" (click)="deleteExercise(e)" [attr.aria-label]="i18n.t('common.delete')" [title]="i18n.t('common.delete')">🗑️</button>
                  </div>
                } @else {
                  <img src="/assets/chevron-md.svg" alt="" width="15" height="15" class="row-chevron" />
                }
              </div>
            } @empty {
              <div class="empty-search">
                @if (searchQuery().trim()) {
                  <p>{{ i18n.t('exercises.notFoundFor', { query: searchQuery().trim() }) }}</p>
                  <button type="button" class="btn btn-sm" (click)="openCreateModal(searchQuery().trim())">
                    {{ i18n.t('exercises.registerNamed', { query: searchQuery().trim() }) }}
                  </button>
                } @else {
                  <p>{{ i18n.t('exercises.noneFound') }}</p>
                  <button type="button" class="btn btn-sm" (click)="openCreateModal()">{{ i18n.t('exercises.createBtn') }}</button>
                }
              </div>
            }
          </div>
        </section>
      </div>
    }

    @if (modalOpen()) {
      <app-create-exercise-modal
        [exercise]="editingExercise()"
        [initialName]="prefillName()"
        (created)="onExerciseSaved($event)"
        (close)="closeModal()"
      />
    }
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

    .overview-top {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
    }

    .search-trigger {
      width: 40px;
      height: 40px;
      border-radius: 12px;
      border: 1px solid var(--divider);
      background: var(--white);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      flex-shrink: 0;
      margin-top: 6px;
      box-shadow: var(--shadow);
      transition: background 0.15s, transform 0.1s;
      &:hover { background: var(--surface); }
      &:active { transform: scale(0.95); }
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

    /* Exercise search sheet */
    .search-backdrop {
      position: fixed;
      inset: 0;
      z-index: 40;
      background: rgba(24, 27, 19, 0.48);
      display: flex;
      align-items: flex-end;
      justify-content: center;
    }
    @media (min-width: 520px) {
      .search-backdrop { align-items: center; padding: 16px; }
    }

    .search-sheet {
      width: 100%;
      max-width: 480px;
      max-height: 85vh;
      background: var(--bg);
      border-radius: 18px 18px 0 0;
      padding: 18px 18px calc(env(safe-area-inset-bottom) + 18px);
      display: flex;
      flex-direction: column;
      gap: 12px;
      box-shadow: 0 -8px 30px rgba(24, 27, 19, 0.22);
      animation: sheet-up 0.18s ease-out;
    }
    @media (min-width: 520px) {
      .search-sheet { border-radius: 18px; }
    }
    @keyframes sheet-up {
      from { transform: translateY(20px); opacity: 0; }
      to { transform: none; opacity: 1; }
    }

    .sheet-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      h2 { margin: 0; font-size: 1.2rem; font-weight: 800; color: var(--ink); }
    }

    .sheet-actions {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .icon-close {
      width: 34px;
      height: 34px;
      border-radius: 8px;
      border: 1px solid var(--divider);
      background: var(--white);
      color: var(--ink);
      font-size: 14px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .search-input-wrap {
      display: flex;
      align-items: center;
      gap: 8px;
      background: var(--white);
      border: 1px solid var(--divider);
      border-radius: 10px;
      padding: 0 12px;
      height: 44px;
      input {
        flex: 1;
        min-width: 0;
        border: none;
        background: transparent;
        outline: none;
        font-family: var(--font-sans);
        font-size: 0.95rem;
        color: var(--ink);
      }
      &:focus-within { border-color: var(--ink); }
    }

    .clear-q {
      border: none;
      background: transparent;
      color: var(--ink-muted);
      cursor: pointer;
      padding: 4px;
    }

    .search-filters {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .pill-tabs {
      display: flex;
      gap: 4px;
      background: var(--surface);
      padding: 3px;
      border-radius: 9px;
      button {
        flex: 1;
        height: 32px;
        border: none;
        background: transparent;
        border-radius: 7px;
        font-family: var(--font-sans);
        font-size: 12px;
        font-weight: 600;
        color: var(--ink-muted);
        cursor: pointer;
      }
      button.active {
        background: var(--ink);
        color: var(--white);
      }
    }

    .muscle-filter {
      width: 100%;
      height: 38px;
      padding: 0 10px;
      border: 1px solid var(--divider);
      border-radius: 9px;
      background: var(--white);
      font-family: var(--font-sans);
      font-size: 13px;
      color: var(--ink);
      outline: none;
    }

    .search-results {
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 6px;
      min-height: 140px;
      padding-right: 2px;
    }

    .ex-result-row {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 12px;
      border-radius: 10px;
      background: var(--white);
      border: 1px solid var(--divider);
    }

    .ex-result-main {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .ex-title-line {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
      strong {
        font-size: 14px;
        font-weight: 700;
        color: var(--ink);
      }
    }

    .ex-muscle {
      font-size: 12px;
      color: var(--ink-muted);
    }

    .ex-row-actions {
      display: flex;
      align-items: center;
      gap: 4px;
      flex-shrink: 0;
    }

    .ex-action-btn {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      border: 1px solid var(--divider);
      background: var(--bg);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: 13px;
      &:active { background: var(--surface); }
      &.danger { border-color: rgba(217, 58, 74, 0.25); }
    }

    .empty-search {
      text-align: center;
      padding: 24px 12px;
      color: var(--ink-muted);
      font-size: 13px;
      p { margin: 0 0 12px; }
    }
  `,
})
export class HomePage implements OnInit {
  active = inject(ActiveWorkoutService);
  i18n = inject(I18nService);
  private api = inject(ApiService);

  loading = signal(true);
  sessions = signal<SessionSummary[]>([]);
  workouts = signal<Workout[]>([]);
  exercises = signal<Exercise[]>([]);

  searchOpen = signal(false);
  searchQuery = signal('');
  originFilter = signal<ExerciseFilter>('ALL');
  groupFilter = signal('');
  exerciseError = signal('');
  modalOpen = signal(false);
  editingExercise = signal<Exercise | null>(null);
  prefillName = signal('');

  readonly customExercisesCount = computed(() => this.exercises().filter((e) => !e.isDefault).length);

  readonly filteredExercises = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const g = this.groupFilter();
    const o = this.originFilter();
    return this.exercises().filter((e) =>
      (o === 'ALL' || (o === 'CUSTOM' ? !e.isDefault : e.isDefault))
      && (!g || e.muscleGroup === g)
      && (!q || e.name.toLowerCase().includes(q) || this.i18n.muscleLabel(e.muscleGroup).toLowerCase().includes(q)),
    );
  });

  readonly todayLabel = computed(() =>
    this.i18n.formatDate(new Date(), { weekday: 'long', month: 'long', day: 'numeric' }).toUpperCase(),
  );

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
    if (cur) return cur.workoutName ?? this.i18n.t('home.activeSession');
    return this.nextWorkout()?.name ?? this.i18n.t('home.quickWorkout');
  });

  readonly nextSubtitle = computed(() => {
    const cur = this.active.current();
    if (cur) {
      const count = cur.blocks.length;
      return this.i18n.t('home.exercisesInProgress', {
        count,
        unit: this.i18n.t(count === 1 ? 'common.exercise' : 'common.exercises'),
      });
    }
    const w = this.nextWorkout();
    if (!w) return this.i18n.t('home.createOrTrain');
    if (w.description?.trim()) return w.description;
    const names = w.exercises.slice(0, 3).map((e) => e.exerciseName);
    return names.length ? names.join(', ') : this.i18n.t('home.ready');
  });

  readonly nextEstimate = computed(() => {
    const cur = this.active.current();
    if (cur) {
      const count = cur.blocks.length;
      const unit = this.i18n.t(count === 1 ? 'common.exercise' : 'common.exercises');
      return `${this.active.elapsed()}  ·  ${count} ${unit}`;
    }
    const w = this.nextWorkout();
    if (!w) return this.i18n.t('home.customSession');
    const exCount = w.exercises.length;
    const totalSets = w.exercises.reduce((acc, e) => acc + e.sets, 0);
    const estMinutes = Math.max(15, Math.round(totalSets * 3.2));
    const unit = this.i18n.t(exCount === 1 ? 'common.exercise' : 'common.exercises');
    return `${estMinutes} min  ·  ${exCount} ${unit}`;
  });

  readonly nextQueryParams = computed(() => {
    if (this.active.current()) return null;
    const w = this.nextWorkout();
    return w ? { workoutId: w.id } : null;
  });

  readonly weekGoal = computed(() => Math.max(3, this.workouts().length || 3));

  readonly weekDays = computed<WeekDayCell[]>(() => {
    const letters = this.i18n.weekdayLetters();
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
    forkJoin({
      sessions: this.api.sessions(),
      workouts: this.api.workouts(),
      exercises: this.api.exercises(),
    }).subscribe({
      next: ({ sessions, workouts, exercises }) => {
        this.sessions.set(sessions);
        this.workouts.set(workouts);
        this.exercises.set(exercises);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  openSearch() {
    this.exerciseError.set('');
    this.searchOpen.set(true);
    this.api.exercises().subscribe((list) => this.exercises.set(list));
  }

  openCreateModal(prefill = '') {
    this.editingExercise.set(null);
    this.prefillName.set(prefill);
    this.modalOpen.set(true);
  }

  openEditModal(ex: Exercise) {
    this.editingExercise.set(ex);
    this.prefillName.set('');
    this.modalOpen.set(true);
  }

  closeModal() {
    this.modalOpen.set(false);
    this.editingExercise.set(null);
    this.prefillName.set('');
  }

  onExerciseSaved(saved: Exercise) {
    this.exercises.update((list) =>
      [...list.filter((e) => e.id !== saved.id), saved].sort((a, b) => a.name.localeCompare(b.name)),
    );
    this.closeModal();
  }

  deleteExercise(ex: Exercise) {
    if (!confirm(this.i18n.t('exercises.confirmDelete', { name: ex.name }))) return;
    this.exerciseError.set('');
    this.api.deleteExercise(ex.id).subscribe({
      next: () => this.exercises.update((list) => list.filter((e) => e.id !== ex.id)),
      error: (err) => this.exerciseError.set(errorMessage(err, this.i18n.t('common.errorGeneric'))),
    });
  }

  formatSessionMeta(s: SessionSummary): string {
    const datePart = this.i18n.formatDate(s.performedAt, { weekday: 'short', month: 'short', day: 'numeric' });
    const unit = this.i18n.t(s.totalSets === 1 ? 'common.set' : 'common.sets');
    return `${datePart} · ${s.totalSets} ${unit}`;
  }
}

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
