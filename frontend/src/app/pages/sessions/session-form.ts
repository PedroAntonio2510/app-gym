import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../../core/api.service';
import { Exercise, Workout } from '../../core/models';

interface SetRow { reps: number; weight: number; done: boolean; }
interface Block { exerciseId: number | null; sets: SetRow[]; }

@Component({
  selector: 'app-session-form',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="page">
      <div class="page-header">
        <a routerLink="/sessions" class="btn btn-ghost btn-sm">‹ Voltar</a>
      </div>
      <h1>Registrar treino</h1>
      @if (error()) { <div class="alert alert-error">{{ error() }}</div> }

      <div class="card">
        <div class="field">
          <label for="workout">Treino modelo</label>
          <select id="workout" class="input" [(ngModel)]="workoutId" (ngModelChange)="applyWorkout($event)">
            <option [ngValue]="null">Treino livre</option>
            @for (w of workouts(); track w.id) { <option [ngValue]="w.id">{{ w.name }}</option> }
          </select>
        </div>
        <div class="field" style="margin-bottom:0">
          <label for="date">Data e hora</label>
          <input id="date" class="input" type="datetime-local" [(ngModel)]="performedAt" />
        </div>
      </div>

      @for (b of blocks; track $index; let bi = $index) {
        <div class="card">
          <div class="row" style="margin-bottom:10px">
            <select class="input grow" [(ngModel)]="b.exerciseId">
              <option [ngValue]="null" disabled>Selecione o exercício</option>
              @for (e of exercises(); track e.id) { <option [ngValue]="e.id">{{ e.name }}</option> }
            </select>
            <button type="button" class="btn btn-ghost btn-icon" (click)="blocks.splice(bi, 1)">✕</button>
          </div>

          <div class="set-head"><span>Série</span><span>Reps</span><span>Kg</span><span></span></div>
          @for (s of b.sets; track $index; let si = $index) {
            <div class="set-row" [class.done]="s.done">
              <span class="set-num">{{ si + 1 }}</span>
              <input class="input" type="number" inputmode="numeric" min="0" [(ngModel)]="s.reps" />
              <input class="input" type="number" inputmode="decimal" min="0" step="0.5" [(ngModel)]="s.weight" />
              <button type="button" class="btn btn-icon" [class.btn-outline]="!s.done" (click)="s.done = !s.done">✓</button>
            </div>
          }
          <div class="row" style="margin-top:8px">
            <button type="button" class="btn btn-ghost btn-sm" (click)="addSet(b)">+ Série</button>
            @if (b.sets.length > 1) { <button type="button" class="btn btn-ghost btn-sm" (click)="b.sets.pop()">− Série</button> }
          </div>
        </div>
      }

      <button type="button" class="btn btn-outline btn-block" (click)="addBlock()">+ Adicionar exercício</button>

      <div class="card" style="margin-top:12px">
        <div class="field" style="margin-bottom:0">
          <label for="notes">Observações</label>
          <textarea id="notes" class="input" [(ngModel)]="notes" maxlength="500" placeholder="Como foi o treino?"></textarea>
        </div>
      </div>

      <p class="muted">Dica: marque ✓ nas séries concluídas. Se nenhuma for marcada, todas serão salvas.</p>
      <button class="btn btn-block" (click)="save()" [disabled]="saving() || !canSave()">
        {{ saving() ? 'Salvando...' : 'Finalizar treino' }}
      </button>
    </div>
  `,
  styles: `
    .set-head, .set-row { display: grid; grid-template-columns: 44px 1fr 1fr 44px; gap: 8px; align-items: center; }
    .set-head { font-size: 0.75rem; color: var(--muted); font-weight: 600; margin-bottom: 4px; span { text-align: center; } }
    .set-row { margin-bottom: 6px; .input { text-align: center; min-height: 42px; } }
    .set-row.done .input { background: var(--blue-100); border-color: var(--blue-500); }
    .set-num { text-align: center; font-weight: 700; color: var(--blue-600); }
  `,
})
export class SessionFormPage implements OnInit {
  private api = inject(ApiService);
  private router = inject(Router);
  workoutIdParam = input<string>(undefined, { alias: 'workoutId' });

  exercises = signal<Exercise[]>([]);
  workouts = signal<Workout[]>([]);
  saving = signal(false);
  error = signal('');

  workoutId: number | null = null;
  performedAt = this.nowLocal();
  notes = '';
  blocks: Block[] = [];

  ngOnInit() {
    this.api.exercises().subscribe((e) => this.exercises.set(e));
    this.api.workouts().subscribe((w) => {
      this.workouts.set(w);
      const param = Number(this.workoutIdParam());
      if (param) { this.workoutId = param; this.applyWorkout(param); }
      else if (!this.blocks.length) this.addBlock();
    });
  }

  applyWorkout(id: number | null) {
    const w = this.workouts().find((x) => x.id === id);
    if (!w) { this.blocks = []; this.addBlock(); return; }
    this.blocks = w.exercises.map((e) => ({
      exerciseId: e.exerciseId,
      sets: Array.from({ length: e.sets }, () => ({ reps: e.reps, weight: Number(e.weight), done: false })),
    }));
  }

  addBlock() { this.blocks.push({ exerciseId: null, sets: [{ reps: 10, weight: 0, done: false }] }); }

  addSet(b: Block) {
    const last = b.sets[b.sets.length - 1];
    b.sets.push({ reps: last?.reps ?? 10, weight: last?.weight ?? 0, done: false });
  }

  canSave() { return this.blocks.length > 0 && this.blocks.every((b) => b.exerciseId && b.sets.length); }

  save() {
    const anyDone = this.blocks.some((b) => b.sets.some((s) => s.done));
    const sets = this.blocks.flatMap((b) =>
      b.sets
        .map((s, i) => ({ ...s, setNumber: i + 1 }))
        .filter((s) => !anyDone || s.done)
        .map((s) => ({ exerciseId: b.exerciseId!, setNumber: s.setNumber, reps: s.reps, weight: s.weight })),
    );
    if (!sets.length) { this.error.set('Adicione ao menos uma série.'); return; }

    this.saving.set(true);
    this.error.set('');
    this.api.createSession({
      workoutId: this.workoutId,
      performedAt: this.performedAt ? `${this.performedAt}:00` : null,
      notes: this.notes || null,
      sets,
    }).subscribe({
      next: (s) => this.router.navigate(['/sessions', s.id], { state: { justCreated: true } }),
      error: (err) => { this.saving.set(false); this.error.set(errorMessage(err)); },
    });
  }

  private nowLocal() {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  }
}
