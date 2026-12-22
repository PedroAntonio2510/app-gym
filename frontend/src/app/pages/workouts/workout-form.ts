import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../../core/api.service';
import { Exercise, REST_OPTIONS } from '../../core/models';

interface Item { exerciseId: number | null; sets: number; reps: string; weight: number; restSeconds: number | null; }

@Component({
  selector: 'app-workout-form',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="page">
      <div class="page-header">
        <a routerLink="/workouts" class="btn btn-ghost btn-sm">‹ Voltar</a>
      </div>
      <h1>{{ isEdit ? 'Editar treino' : 'Novo treino' }}</h1>
      @if (error()) { <div class="alert alert-error">{{ error() }}</div> }

      @if (exercises().length === 0 && !loading()) {
        <div class="card empty">
          Você ainda não tem exercícios cadastrados.<br /><br />
          <a routerLink="/exercises" class="btn">Cadastrar exercícios</a>
        </div>
      } @else {
        <form (ngSubmit)="save()" #f="ngForm">
          <div class="card">
            <div class="field">
              <label for="name">Nome do treino</label>
              <input id="name" class="input" name="name" [(ngModel)]="name" required maxlength="120" placeholder="Ex.: Treino A – Peito e Tríceps" />
            </div>
            <div class="field" style="margin-bottom:0">
              <label for="desc">Descrição (opcional)</label>
              <input id="desc" class="input" name="desc" [(ngModel)]="description" maxlength="500" />
            </div>
          </div>

          <h2>Exercícios</h2>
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
                <select class="input" [name]="'ex' + i" [(ngModel)]="item.exerciseId" required>
                  <option [ngValue]="null" disabled>Selecione o exercício</option>
                  @for (e of exercises(); track e.id) { <option [ngValue]="e.id">{{ e.name }}</option> }
                </select>
              </div>
              <div class="grid-3">
                <div class="field"><label>Séries</label><input class="input" type="number" inputmode="numeric" min="1" [name]="'s' + i" [(ngModel)]="item.sets" required /></div>
                <div class="field"><label>Reps</label><input class="input" type="text" [name]="'r' + i" [(ngModel)]="item.reps" #repsCtrl="ngModel" required [pattern]="repsPattern" placeholder="Ex: 5 - 7" [class.invalid]="repsCtrl.invalid && repsCtrl.touched" /></div>
                <div class="field"><label>Carga (kg)</label><input class="input" type="number" inputmode="decimal" min="0" step="0.5" [name]="'w' + i" [(ngModel)]="item.weight" required /></div>
              </div>
              @if (repsCtrl.invalid && repsCtrl.touched) {
                <div class="field-error">Reps: use um número (10) ou uma faixa (5 - 7).</div>
              }
              <div class="field" style="margin-top:10px; margin-bottom:0">
                <label>Descanso (máx. 6 min)</label>
                <select class="input" [name]="'rest' + i" [(ngModel)]="item.restSeconds">
                  @for (opt of restOptions; track opt.label) {
                    <option [ngValue]="opt.value">{{ opt.label }}</option>
                  }
                </select>
              </div>
            </div>
          }

          <button type="button" class="btn btn-outline btn-block" (click)="add()">+ Adicionar exercício</button>
          <div style="height:12px"></div>
          <button type="submit" class="btn btn-block" [disabled]="f.invalid || saving()">
            {{ saving() ? 'Salvando...' : 'Salvar treino' }}
          </button>
        </form>
      }
    </div>
  `,
  styles: `
    .input.invalid { border-color: var(--danger); }
    .field-error { color: var(--danger); font-size: 0.8rem; margin-top: 6px; }
  `,
})
export class WorkoutFormPage implements OnInit {
  private api = inject(ApiService);
  private router = inject(Router);
  id = input<string>();

  exercises = signal<Exercise[]>([]);
  loading = signal(true);
  saving = signal(false);
  error = signal('');

  restOptions = REST_OPTIONS;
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
