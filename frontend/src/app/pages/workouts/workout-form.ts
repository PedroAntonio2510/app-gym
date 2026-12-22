import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../../core/api.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { Exercise } from '../../core/models';
import { CreateExerciseModal } from '../../shared/create-exercise-modal';

interface Item { exerciseId: number | null; sets: number; reps: string; weight: number; restSeconds: number | null; }

@Component({
  selector: 'app-workout-form',
  imports: [FormsModule, RouterLink, CreateExerciseModal],
  template: `
    <div class="page">
      <div class="page-header">
        <a routerLink="/workouts" class="btn btn-ghost btn-sm">‹ {{ i18n.t('common.back') }}</a>
      </div>
      <h1>{{ isEdit ? i18n.t('workoutForm.editTitle') : i18n.t('workoutForm.newTitle') }}</h1>
      @if (error()) { <div class="alert alert-error">{{ error() }}</div> }

      @if (exercises().length === 0 && !loading()) {
        <div class="card empty">
          {{ i18n.t('workoutForm.noExercises') }}<br /><br />
          <a routerLink="/exercises" class="btn">{{ i18n.t('workoutForm.registerExercises') }}</a>
        </div>
      } @else {
        <form (ngSubmit)="save()" #f="ngForm">
          <div class="card">
            <div class="field">
              <label for="name">{{ i18n.t('workoutForm.nameLabel') }}</label>
              <input id="name" class="input" name="name" [(ngModel)]="name" required maxlength="120" [placeholder]="i18n.t('workoutForm.namePlaceholder')" />
            </div>
            <div class="field" style="margin-bottom:0">
              <label for="desc">{{ i18n.t('workoutForm.descLabel') }}</label>
              <input id="desc" class="input" name="desc" [(ngModel)]="description" maxlength="500" />
            </div>
          </div>

          <h2>{{ i18n.t('exercises.title') }}</h2>
          @for (item of items; track $index; let i = $index) {
            <div class="card">
              <div class="row between" style="margin-bottom:10px">
                <strong class="muted">#{{ i + 1 }}</strong>
                <div class="row">
                  <button type="button" class="btn btn-ghost btn-icon" (click)="move(i, -1)" [disabled]="i === 0">↑</button>
                  <button type="button" class="btn btn-ghost btn-icon" (click)="move(i, 1)" [disabled]="i === items.length - 1">↓</button>
                  <button type="button" class="btn btn-ghost btn-icon" (click)="items.splice(i, 1)" [disabled]="items.length === 1">✕</button>
                </div>
              </div>
              <div class="field">
                <div class="row">
                  <select class="input grow" [name]="'ex' + i" [(ngModel)]="item.exerciseId" required>
                    <option [ngValue]="null" disabled>{{ i18n.t('workoutForm.selectExercise') }}</option>
                    @for (e of exercises(); track e.id) {
                      <option [ngValue]="e.id">{{ e.name }}{{ e.isDefault ? '' : i18n.t('exercises.mineSuffix') }}</option>
                    }
                  </select>
                  <button type="button" class="btn btn-outline btn-sm" (click)="creatingForIndex.set(i)" [title]="i18n.t('exercises.newPersonal')">{{ i18n.t('common.new') }}</button>
                </div>
              </div>
              <div class="grid-3">
                <div class="field"><label>{{ i18n.t('workoutForm.sets') }}</label><input class="input" type="number" inputmode="numeric" min="1" [name]="'s' + i" [(ngModel)]="item.sets" required /></div>
                <div class="field"><label>{{ i18n.t('workoutForm.reps') }}</label><input class="input" type="text" [name]="'r' + i" [(ngModel)]="item.reps" #repsCtrl="ngModel" required [pattern]="repsPattern" [placeholder]="i18n.t('workoutForm.repsPlaceholder')" [class.invalid]="repsCtrl.invalid && repsCtrl.touched" /></div>
                <div class="field"><label>{{ i18n.t('workoutForm.weight') }}</label><input class="input" type="number" inputmode="decimal" min="0" step="0.5" [name]="'w' + i" [(ngModel)]="item.weight" required /></div>
              </div>
              @if (repsCtrl.invalid && repsCtrl.touched) {
                <div class="field-error">{{ i18n.t('workoutForm.repsError') }}</div>
              }
              <div class="field" style="margin-top:10px; margin-bottom:0">
                <label>{{ i18n.t('workoutForm.rest') }}</label>
                <select class="input" [name]="'rest' + i" [(ngModel)]="item.restSeconds">
                  @for (opt of i18n.restOptions(); track opt.label) {
                    <option [ngValue]="opt.value">{{ opt.label }}</option>
                  }
                </select>
              </div>
            </div>
          }

          <button type="button" class="btn btn-outline btn-block" (click)="add()">{{ i18n.t('workoutForm.addExercise') }}</button>
          <div style="height:12px"></div>
          <button type="submit" class="btn btn-block" [disabled]="f.invalid || saving()">
            {{ saving() ? i18n.t('common.saving') : i18n.t('workoutForm.saveBtn') }}
          </button>
        </form>
      }
    </div>

    @if (creatingForIndex() !== null) {
      <app-create-exercise-modal (created)="onExerciseCreated($event)" (close)="creatingForIndex.set(null)" />
    }
  `,
  styles: `
    .input.invalid { border-color: var(--danger); }
    .field-error { color: var(--danger); font-size: 0.8rem; margin-top: 6px; }
  `,
})
export class WorkoutFormPage implements OnInit {
  private api = inject(ApiService);
  private router = inject(Router);
  i18n = inject(I18nService);
  id = input<string>();

  exercises = signal<Exercise[]>([]);
  creatingForIndex = signal<number | null>(null);
  loading = signal(true);
  saving = signal(false);
  error = signal('');

  /** Número (10) ou faixa (5 - 7). Definido aqui para não perder as barras dentro do template. */
  repsPattern = /^\s*\d{1,3}(\s*-\s*\d{1,3})?\s*$/;
  name = '';
  description = '';
  items: Item[] = [{ exerciseId: null, sets: 3, reps: '8 - 12', weight: 0, restSeconds: 60 }];

  get isEdit() { return !!this.id(); }

  ngOnInit() {
    this.api.exercises().subscribe((list) => { this.exercises.set(list); this.loading.set(false); });
    if (this.isEdit) {
      this.api.workout(Number(this.id())).subscribe((w) => {
        this.name = w.name;
        this.description = w.description ?? '';
        this.items = w.exercises.map((e) => ({
          exerciseId: e.exerciseId,
          sets: e.sets,
          reps: e.reps,
          weight: Number(e.weight),
          restSeconds: e.restSeconds ?? null,
        }));
      });
    }
  }

  add() { this.items.push({ exerciseId: null, sets: 3, reps: '8 - 12', weight: 0, restSeconds: 60 }); }

  onExerciseCreated(created: Exercise) {
    const idx = this.creatingForIndex();
    this.exercises.update((list) => [...list, created].sort((a, b) => a.name.localeCompare(b.name)));
    if (idx !== null && this.items[idx]) {
      this.items[idx].exerciseId = created.id;
    }
    this.creatingForIndex.set(null);
  }

  move(i: number, dir: number) {
    const [it] = this.items.splice(i, 1);
    this.items.splice(i + dir, 0, it);
  }

  save() {
    this.saving.set(true);
    this.error.set('');
    const body = {
      name: this.name,
      description: this.description || null,
      exercises: this.items.map((i) => ({
        exerciseId: i.exerciseId!,
        sets: i.sets,
        reps: i.reps.trim(),
        weight: i.weight,
        restSeconds: i.restSeconds,
      })),
    };
    const req = this.isEdit ? this.api.updateWorkout(Number(this.id()), body) : this.api.createWorkout(body);
    req.subscribe({
      next: () => this.router.navigate(['/workouts']),
      error: (err) => { this.saving.set(false); this.error.set(errorMessage(err)); },
    });
  }
}
