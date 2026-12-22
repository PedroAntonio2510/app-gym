import { Component, DoCheck, OnDestroy, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService, errorMessage } from '../../core/api.service';
import { ActiveBlock, ActiveSet, ActiveWorkout, ActiveWorkoutService } from '../../core/active-workout.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { RestTimerService } from '../../core/rest-timer.service';
import { Exercise, ExerciseHistoryEntry, Workout } from '../../core/models';
import { CreateExerciseModal } from '../../shared/create-exercise-modal';

const DEFAULT_REST = 90;

@Component({
  selector: 'app-session-form',
  imports: [FormsModule, CreateExerciseModal],
  template: `
    <div class="log-screen">
      @if (error()) { <div class="alert alert-error">{{ error() }}</div> }

      @if (!w) {
        <div class="loading">{{ i18n.t('log.loading') }}</div>
      } @else {
        <!-- Active session header -->
        <section class="session-header">
          <div class="session-state">
            <span class="eyebrow">{{ i18n.t('log.eyebrow') }}</span>
            <div class="live-timer">
              <img src="/assets/clock-dark.svg" alt="" width="14" height="14" />
              <span>{{ active.elapsed() }}</span>
            </div>
          </div>

          <div class="title-row">
            @if (!hasProgress() && workouts().length > 0) {
              <select
                class="workout-title-select"
                [ngModel]="w.workoutId"
                (ngModelChange)="applyWorkout($event)"
                [attr.aria-label]="i18n.t('routines.title')"
              >
                <option [ngValue]="null">{{ i18n.t('common.freeWorkout') }}</option>
                @for (t of workouts(); track t.id) {
                  <option [ngValue]="t.id">{{ t.name }}</option>
                }
              </select>
            } @else {
              <h1>{{ w.workoutName ?? i18n.t('common.freeWorkout') }}</h1>
            }
          </div>

          <p class="sets-summary">{{ i18n.t('log.setsComplete', { done: completedSets(), total: totalSets() }) }}</p>
        </section>

        <!-- Set completion progress bar -->
        <div class="progress-track" role="progressbar" [attr.aria-valuenow]="progressPercent()" aria-valuemin="0" aria-valuemax="100">
          <div class="progress-fill" [style.width.%]="progressPercent()"></div>
        </div>

        <!-- Exercise blocks -->
        @for (b of w.blocks; track $index; let bi = $index) {
          <article class="exercise-card">
            <div class="exercise-head">
              <div class="exercise-identity">
                <div class="exercise-icon">
                  <img src="/assets/dumbbell.svg" alt="" width="19" height="19" />
                </div>
                <div class="exercise-details">
                  @if (!b.exerciseId || editingExerciseIdx() === bi) {
                    <div class="exercise-picker">
                      <select
                        class="exercise-select"
                        [(ngModel)]="b.exerciseId"
                        (ngModelChange)="onExerciseSelected(b, bi)"
                        aria-label="Selecionar exercício"
                      >
                        <option [ngValue]="null" disabled>{{ i18n.t('log.selectExercise') }}</option>
                        @for (e of exercises(); track e.id) {
                          <option [ngValue]="e.id">{{ e.name }}{{ e.isDefault ? '' : i18n.t('exercises.mineSuffix') }}</option>
                        }
                      </select>
                      <button
                        type="button"
                        class="new-ex-btn"
                        (click)="creatingForBlock.set(bi)"
                        [title]="i18n.t('exercises.newPersonal')"
                      >{{ i18n.t('common.new') }}</button>
                    </div>
                  } @else {
                    <strong (click)="editingExerciseIdx.set(bi)">{{ exerciseName(b.exerciseId) }}</strong>
                  }
                  <span>{{ exerciseSubtitle(b) }}</span>
                </div>
              </div>

              <button
                type="button"
                class="more-btn"
                (click)="toggleMenu(bi)"
                aria-label="Opções do exercício"
              >
                <img src="/assets/more.svg" alt="" width="18" height="18" />
              </button>
            </div>

            @if (openMenuIdx() === bi) {
              <div class="exercise-menu">
                <button type="button" (click)="addSet(b); openMenuIdx.set(null)">{{ i18n.t('log.addSet') }}</button>
                @if (b.sets.length > 1) {
                  <button type="button" (click)="b.sets.pop(); openMenuIdx.set(null)">{{ i18n.t('log.removeSet') }}</button>
                }
                <button type="button" (click)="editingExerciseIdx.set(bi); openMenuIdx.set(null)">{{ i18n.t('log.changeExercise') }}</button>
                <button type="button" (click)="creatingForBlock.set(bi); openMenuIdx.set(null)">{{ i18n.t('log.newExercise') }}</button>
                <label class="menu-rest">
                  {{ i18n.t('log.rest') }}
                  <select [(ngModel)]="b.restSeconds">
                    @for (opt of i18n.restOptions(); track opt.label) {
                      <option [ngValue]="opt.value">{{ opt.label }}</option>
                    }
                  </select>
                </label>
                <button type="button" class="danger" (click)="removeBlock(bi)">{{ i18n.t('log.remove') }}</button>
              </div>
            }

            <!-- Set table -->
            <div class="set-table">
              <div class="set-cols">
                <span>{{ i18n.t('log.colSet') }}</span>
                <span>{{ i18n.t('log.colPrev') }}</span>
                <span>{{ i18n.t('log.colKg') }}</span>
                <span>{{ i18n.t('log.colReps') }}</span>
                <span class="check-col"><img src="/assets/check-dark.svg" alt="" width="12" height="12" /></span>
              </div>

              @for (s of b.sets; track $index; let si = $index) {
                <div class="set-row" [class.done]="s.done">
                  <span class="col-set">{{ si + 1 }}</span>
                  <span class="col-prev">{{ previousLabel(b, si) }}</span>
                  <input
                    class="col-input"
                    type="number"
                    inputmode="decimal"
                    min="0"
                    step="0.5"
                    [(ngModel)]="s.weight"
                    aria-label="Carga em kg"
                  />
                  <input
                    class="col-input"
                    type="number"
                    inputmode="numeric"
                    min="0"
                    [(ngModel)]="s.reps"
                    aria-label="Repetições"
                  />
                  <div class="col-check">
                    <button
                      type="button"
                      class="check-box"
                      [class.checked]="s.done"
                      (click)="toggleSet(b, s, si)"
                      [attr.aria-label]="'Concluir série ' + (si + 1)"
                    >
                      @if (s.done) {
                        <img src="/assets/check.svg" alt="" width="15" height="15" />
                      }
                    </button>
                  </div>
                </div>
              }
            </div>
          </article>

          <!-- Inline Rest Timer bar after first exercise or active exercise -->
          @if (timer.active() && bi === activeTimerBlockIdx()) {
            <div class="rest-bar" [class.finished]="timer.finished()">
              <div class="rest-left">
                <img src="/assets/clock-timer.svg" alt="" width="17" height="17" />
                <span>{{ i18n.t('log.restTimer') }}</span>
              </div>
              <div class="rest-right">
                <span class="rest-countdown">{{ timer.finished() ? i18n.t('log.done') : i18n.t('log.left', { time: timer.display() }) }}</span>
                <button type="button" class="rest-skip" (click)="timer.stop()">{{ i18n.t('log.skip') }}</button>
              </div>
            </div>
          }
        }

        <!-- Remaining exercises / notes toggle -->
        <button type="button" class="remaining-row" (click)="showNotes.set(!showNotes())">
          <span>{{ remainingLabel() }}</span>
          <img src="/assets/chevron-sm.svg" alt="" width="14" height="14" [class.rotated]="showNotes()" />
        </button>

        @if (showNotes()) {
          <div class="notes-panel">
            <label for="notes">{{ i18n.t('log.notesLabel') }}</label>
            <textarea id="notes" class="input" [(ngModel)]="w.notes" maxlength="500" [placeholder]="i18n.t('log.notesPlaceholder')"></textarea>
            <button type="button" class="discard-link" (click)="discard()">{{ i18n.t('log.discard') }}</button>
          </div>
        }

        <!-- Bottom workout actions -->
        <div class="workout-actions">
          <button type="button" class="btn-add-ex" (click)="addBlock()">
            <img src="/assets/plus.svg" alt="" width="15" height="15" />
            <span>{{ i18n.t('log.addExercise') }}</span>
          </button>

          <button type="button" class="btn-finish" (click)="save()" [disabled]="saving() || !canSave()">
            <span>{{ saving() ? i18n.t('common.saving') : i18n.t('log.finish') }}</span>
            <img src="/assets/arrow-right.svg" alt="" width="18" height="18" />
          </button>
        </div>
      }
    </div>

    @if (creatingForBlock() !== null) {
      <app-create-exercise-modal (created)="onExerciseCreated($event)" (close)="creatingForBlock.set(null)" />
    }
  `,
  styles: `
    .log-screen {
      max-width: 480px;
      margin: 0 auto;
      padding: 24px;
      display: flex;
      flex-direction: column;
      gap: 13px;
    }

    /* Header */
    .session-header {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .session-state {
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

    .live-timer {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      background: var(--lime);
      border-radius: 6px;
      padding: 4px 8px;
      font-family: var(--font-mono);
      font-weight: 500;
      font-size: 10px;
      line-height: 12px;
      letter-spacing: 0.8px;
      color: var(--ink);
      font-variant-numeric: tabular-nums;
    }

    .title-row h1 {
      margin: 0;
      font-family: var(--font-sans);
      font-weight: 800;
      font-size: 40px;
      line-height: 45px;
      letter-spacing: -2.1px;
      color: var(--ink);
    }

    .workout-title-select {
      width: 100%;
      border: none;
      background: transparent;
      padding: 0;
      margin: 0;
      font-family: var(--font-sans);
      font-weight: 800;
      font-size: 40px;
      line-height: 45px;
      letter-spacing: -2.1px;
      color: var(--ink);
      outline: none;
      cursor: pointer;
    }

    .sets-summary {
      margin: 0;
      font-family: var(--font-sans);
      font-weight: 500;
      font-size: 13px;
      line-height: 16px;
      color: var(--ink-muted);
    }

    /* Progress bar */
    .progress-track {
      width: 100%;
      height: 4px;
      border-radius: 2px;
      background: var(--surface);
      overflow: hidden;
    }

    .progress-fill {
      height: 100%;
      border-radius: 2px;
      background: #657626;
      transition: width 0.25s ease;
    }

    /* Exercise card */
    .exercise-card {
      background: var(--white);
      border: 1px solid var(--divider);
      border-radius: 12px;
      padding: 11px 12px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .exercise-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .exercise-identity {
      display: flex;
      align-items: center;
      gap: 9px;
      min-width: 0;
      flex: 1;
    }

    .exercise-icon {
      width: 34px;
      height: 34px;
      border-radius: 8px;
      background: var(--surface);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .exercise-details {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
      flex: 1;

      strong {
        font-family: var(--font-sans);
        font-weight: 700;
        font-size: 14px;
        line-height: 17px;
        color: var(--ink);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        cursor: pointer;
      }

      span {
        font-family: var(--font-sans);
        font-weight: 400;
        font-size: 11px;
        line-height: 14px;
        color: var(--ink-muted);
      }
    }

    .exercise-picker {
      display: flex;
      align-items: center;
      gap: 6px;
      width: 100%;
    }

    .exercise-select {
      font-family: var(--font-sans);
      font-weight: 700;
      font-size: 14px;
      color: var(--ink);
      border: 1px solid var(--divider);
      border-radius: 6px;
      background: var(--bg);
      padding: 4px 6px;
      flex: 1;
      min-width: 0;
    }

    .new-ex-btn {
      flex-shrink: 0;
      border: 1px solid var(--divider);
      background: var(--lime);
      color: var(--ink);
      border-radius: 6px;
      padding: 4px 8px;
      font-family: var(--font-sans);
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
      &:active { opacity: 0.85; }
    }

    .more-btn {
      border: none;
      background: transparent;
      padding: 4px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 6px;
      &:active { background: var(--surface); }
    }

    .exercise-menu {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      padding: 8px;
      border-radius: 8px;
      background: var(--bg);
      border: 1px solid var(--divider);

      button, .menu-rest {
        border: none;
        background: var(--white);
        border-radius: 6px;
        padding: 5px 8px;
        font-family: var(--font-sans);
        font-size: 11px;
        font-weight: 600;
        color: var(--ink);
        cursor: pointer;
      }
      .menu-rest {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        select { border: none; background: transparent; font-size: 11px; font-weight: 600; color: var(--ink); }
      }
      button.danger { color: var(--danger); margin-left: auto; }
    }

    /* Set table */
    .set-table {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .set-cols, .set-row {
      display: grid;
      grid-template-columns: 33px 1fr 64px 62px 32px;
      gap: 5px;
      align-items: center;
    }

    .set-cols {
      height: 14px;
      span {
        font-family: var(--font-mono);
        font-weight: 500;
        font-size: 10px;
        line-height: 12px;
        letter-spacing: 0.8px;
        color: var(--ink-muted);
        text-align: center;
      }
      .check-col {
        display: flex;
        align-items: center;
        justify-content: center;
      }
    }

    .set-row {
      height: 28px;
      border-radius: 5px;
      background: var(--bg);
      transition: background 0.15s;
    }

    .set-row.done {
      background: #eff4d9;
    }

    .col-set {
      font-family: var(--font-sans);
      font-weight: 600;
      font-size: 12px;
      line-height: 15px;
      color: var(--ink);
      text-align: center;
    }

    .col-prev {
      font-family: var(--font-sans);
      font-weight: 400;
      font-size: 12px;
      line-height: 15px;
      color: var(--ink-muted);
      text-align: center;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .col-input {
      width: 100%;
      height: 27px;
      border: none;
      background: transparent;
      text-align: center;
      font-family: var(--font-sans);
      font-weight: 600;
      font-size: 12px;
      line-height: 15px;
      color: var(--ink);
      outline: none;
      padding: 0;
      font-variant-numeric: tabular-nums;
      &:focus { background: rgba(255, 255, 255, 0.7); border-radius: 4px; }
    }

    .col-check {
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .check-box {
      width: 21px;
      height: 21px;
      border-radius: 5px;
      border: 1px solid var(--divider);
      background: var(--white);
      padding: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: transform 0.1s, background 0.15s;
      &:active { transform: scale(0.92); }
    }

    .check-box.checked {
      background: #344119;
      border-color: #344119;
    }

    /* Inline Rest timer bar */
    .rest-bar {
      height: 38px;
      border-radius: 8px;
      background: var(--surface);
      padding: 0 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .rest-bar.finished {
      background: var(--lime);
    }

    .rest-left {
      display: flex;
      align-items: center;
      gap: 7px;
      font-family: var(--font-sans);
      font-weight: 600;
      font-size: 12px;
      line-height: 15px;
      color: var(--ink);
    }

    .rest-right {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .rest-countdown {
      font-family: var(--font-mono);
      font-weight: 500;
      font-size: 10px;
      line-height: 12px;
      letter-spacing: 0.8px;
      color: var(--ink);
      font-variant-numeric: tabular-nums;
    }

    .rest-skip {
      border: none;
      background: transparent;
      padding: 2px 4px;
      font-family: var(--font-mono);
      font-size: 10px;
      color: var(--ink-muted);
      cursor: pointer;
      &:hover { color: var(--ink); }
    }

    /* Remaining exercises row */
    .remaining-row {
      border: none;
      background: transparent;
      padding: 2px 0;
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      cursor: pointer;

      span {
        font-family: var(--font-mono);
        font-weight: 500;
        font-size: 10px;
        line-height: 12px;
        letter-spacing: 0.8px;
        color: var(--ink-muted);
      }

      img { transition: transform 0.15s; }
      img.rotated { transform: rotate(90deg); }
    }

    .notes-panel {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 12px;
      border-radius: 12px;
      background: var(--white);
      border: 1px solid var(--divider);

      label { font-size: 12px; font-weight: 600; color: var(--ink); }
    }

    .discard-link {
      align-self: flex-start;
      border: none;
      background: transparent;
      padding: 4px 0;
      font-size: 12px;
      font-weight: 600;
      color: var(--danger);
      cursor: pointer;
    }

    /* Bottom actions */
    .workout-actions {
      display: flex;
      align-items: center;
      gap: 10px;
      width: 100%;
    }

    .btn-add-ex {
      width: 126px;
      height: 44px;
      border: none;
      border-radius: 9px;
      background: var(--surface);
      color: var(--ink);
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      font-family: var(--font-sans);
      font-weight: 700;
      font-size: 11px;
      line-height: 14px;
      cursor: pointer;
      flex-shrink: 0;
      &:active { opacity: 0.85; }
    }

    .btn-finish {
      flex: 1;
      min-width: 0;
      height: 44px;
      border: none;
      border-radius: 9px;
      background: var(--lime);
      color: var(--ink);
      padding: 0 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-family: var(--font-sans);
      font-weight: 700;
      font-size: 13px;
      line-height: 16px;
      cursor: pointer;
      &:active { opacity: 0.88; }
      &:disabled { opacity: 0.5; cursor: default; }
    }
  `,
})
export class SessionFormPage implements OnInit, DoCheck, OnDestroy {
  private api = inject(ApiService);
  private router = inject(Router);
  i18n = inject(I18nService);
  active = inject(ActiveWorkoutService);
  timer = inject(RestTimerService);
  workoutIdParam = input<string>(undefined, { alias: 'workoutId' });

  exercises = signal<Exercise[]>([]);
  creatingForBlock = signal<number | null>(null);
  workouts = signal<Workout[]>([]);
  saving = signal(false);
  error = signal('');
  openMenuIdx = signal<number | null>(null);
  editingExerciseIdx = signal<number | null>(null);
  activeTimerBlockIdx = signal<number>(0);
  showNotes = signal(false);

  /** Histórico recente por exerciseId para preencher a coluna PREVIOUS. */
  private historyMap = signal<Record<number, ExerciseHistoryEntry[]>>({});

  /** Referência ao treino ativo (mesmo objeto do serviço, então as edições são preservadas). */
  w: ActiveWorkout | null = null;

  ngOnInit() {
    const param = Number(this.workoutIdParam()) || null;
    const current = this.active.current();

    if (current && (!param || param === current.workoutId)) {
      this.w = current;
      this.prefetchHistories(current.blocks);
    }

    this.api.exercises().subscribe((e) => this.exercises.set(e));
    this.api.workouts().subscribe((list) => {
      this.workouts.set(list);
      if (this.w) return;
      if (current && !confirm(this.i18n.t('log.confirmReplace'))) {
        this.w = current;
        this.prefetchHistories(current.blocks);
        this.router.navigate(['/sessions/new'], { replaceUrl: true });
        return;
      }
      this.timer.stop();
      this.w = this.active.start({
        workoutId: null, workoutName: null, performedAt: nowLocal(), notes: '', blocks: [],
      });
      this.applyWorkout(param);
    });
  }

  ngDoCheck() { this.active.save(); }
  ngOnDestroy() { this.active.save(); }

  hasProgress() { return !!this.w?.blocks.some((b) => b.sets.some((s) => s.done)); }

  totalSets(): number {
    return this.w?.blocks.reduce((sum, b) => sum + b.sets.length, 0) ?? 0;
  }

  completedSets(): number {
    return this.w?.blocks.reduce((sum, b) => sum + b.sets.filter((s) => s.done).length, 0) ?? 0;
  }

  progressPercent(): number {
    const total = this.totalSets();
    return total ? Math.round((this.completedSets() / total) * 100) : 0;
  }

  remainingExercisesCount(): number {
    if (!this.w) return 0;
    return this.w.blocks.filter((b) => b.sets.some((s) => !s.done)).length;
  }

  remainingLabel(): string {
    const count = this.remainingExercisesCount();
    const unit = this.i18n.t(count === 1 ? 'common.exercise' : 'common.exercises').toUpperCase();
    return this.i18n.t(count === 1 ? 'log.exerciseToGo' : 'log.exercisesToGo', { count, unit });
  }

  exerciseName(id: number | null): string {
    if (!id) return this.i18n.t('log.selectExercise');
    return this.exercises().find((e) => e.id === id)?.name ?? this.i18n.t('exHistory.fallbackTitle');
  }

  exerciseSubtitle(b: ActiveBlock): string {
    const ex = b.exerciseId ? this.exercises().find((e) => e.id === b.exerciseId) : null;
    const muscle = ex ? this.i18n.muscleLabel(ex.muscleGroup) : this.i18n.t('exHistory.fallbackTitle');
    const count = b.sets.length;
    const unit = this.i18n.t(count === 1 ? 'common.set' : 'common.sets');
    return this.i18n.t('log.workingSets', { muscle, count, unit });
  }

  previousLabel(b: ActiveBlock, setIndex: number): string {
    if (!b.exerciseId) return '—';
    const entries = this.historyMap()[b.exerciseId];
    if (entries?.length) {
      const latestSessionId = entries[0].sessionId;
      const sessionSets = entries.filter((e) => e.sessionId === latestSessionId);
      const match = sessionSets.find((e) => e.setNumber === setIndex + 1) ?? sessionSets[setIndex];
      if (match) return `${match.weight} × ${match.reps}`;
    }
    return b.plannedReps ? this.i18n.t('log.target', { reps: b.plannedReps }) : '—';
  }

  toggleMenu(i: number) {
    this.openMenuIdx.set(this.openMenuIdx() === i ? null : i);
  }

  onExerciseSelected(b: ActiveBlock, i: number) {
    this.editingExerciseIdx.set(null);
    if (b.exerciseId) this.fetchHistory(b.exerciseId);
  }

  onExerciseCreated(created: Exercise) {
    const idx = this.creatingForBlock();
    this.exercises.update((list) => [...list, created].sort((a, b) => a.name.localeCompare(b.name)));
    if (idx !== null && this.w?.blocks[idx]) {
      this.w.blocks[idx].exerciseId = created.id;
      this.editingExerciseIdx.set(null);
      this.active.save();
    }
    this.creatingForBlock.set(null);
  }

  applyWorkout(id: number | null) {
    if (!this.w) return;
    const t = this.workouts().find((x) => x.id === id);
    this.w.workoutId = t?.id ?? null;
    this.w.workoutName = t?.name ?? null;
    if (!t) {
      this.w.blocks = [];
      this.addBlock();
      return;
    }
    this.w.blocks = t.exercises.map((e) => {
      const initialReps = parseInt(e.reps, 10) || 10;
      return {
        exerciseId: e.exerciseId,
        plannedReps: e.reps,
        restSeconds: e.restSeconds,
        sets: Array.from({ length: e.sets }, () => ({ reps: initialReps, weight: Number(e.weight), done: false })),
      };
    });
    this.prefetchHistories(this.w.blocks);
  }

  addBlock() {
    this.w?.blocks.push({ exerciseId: null, restSeconds: DEFAULT_REST, sets: [{ reps: 10, weight: 0, done: false }] });
  }

  removeBlock(i: number) {
    const b = this.w?.blocks[i];
    if (b?.sets.some((s) => s.done) && !confirm(this.i18n.t('log.confirmRemoveBlock'))) return;
    this.w?.blocks.splice(i, 1);
    this.openMenuIdx.set(null);
  }

  addSet(b: ActiveBlock) {
    const last = b.sets[b.sets.length - 1];
    b.sets.push({ reps: last?.reps ?? 10, weight: last?.weight ?? 0, done: false });
  }

  toggleSet(b: ActiveBlock, s: ActiveSet, index: number) {
    s.done = !s.done;
    if (s.done && b.restSeconds && this.w) {
      this.activeTimerBlockIdx.set(this.w.blocks.indexOf(b));
      const name = this.exerciseName(b.exerciseId);
      this.timer.start(b.restSeconds, `${name} · ${this.i18n.t('sessionDetail.setNum', { num: index + 1 })}`);
    }
  }

  canSave() { return !!this.w && this.w.blocks.length > 0 && this.w.blocks.every((b) => b.exerciseId && b.sets.length); }

  discard() {
    if (!confirm(this.i18n.t('log.confirmDiscard'))) return;
    this.timer.stop();
    this.active.clear();
    this.w = null;
    this.router.navigate(['/']);
  }

  save() {
    const w = this.w;
    if (!w) return;
    const anyDone = w.blocks.some((b) => b.sets.some((s) => s.done));
    const sets = w.blocks.flatMap((b) =>
      b.sets
        .map((s, i) => ({ ...s, setNumber: i + 1 }))
        .filter((s) => !anyDone || s.done)
        .map((s) => ({ exerciseId: b.exerciseId!, setNumber: s.setNumber, reps: s.reps, weight: s.weight })),
    );
    if (!sets.length) { this.error.set(this.i18n.t('log.minOneSet')); return; }

    this.saving.set(true);
    this.error.set('');
    this.api.createSession({
      workoutId: w.workoutId,
      performedAt: w.performedAt ? `${w.performedAt}:00` : null,
      notes: w.notes || null,
      sets,
    }).subscribe({
      next: (s) => {
        this.timer.stop();
        this.active.clear();
        this.w = null;
        this.router.navigate(['/sessions', s.id], { state: { justCreated: true } });
      },
      error: (err) => { this.saving.set(false); this.error.set(errorMessage(err)); },
    });
  }

  private prefetchHistories(blocks: ActiveBlock[]) {
    for (const b of blocks) {
      if (b.exerciseId) this.fetchHistory(b.exerciseId);
    }
  }

  private fetchHistory(exerciseId: number) {
    if (this.historyMap()[exerciseId]) return;
    this.api.exerciseHistory(exerciseId).subscribe({
      next: (entries) => {
        this.historyMap.update((m) => ({ ...m, [exerciseId]: entries }));
      },
    });
  }
}

function nowLocal() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}
