import { Component, OnInit, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../../core/api.service';
import { Workout } from '../../core/models';

@Component({
  selector: 'app-workouts',
  imports: [RouterLink, DecimalPipe],
  template: `
    <div class="page">
      <div class="page-header">
        <h1>Meus treinos</h1>
        <a routerLink="/workouts/new" class="btn btn-sm">+ Novo</a>
      </div>
      @if (error()) { <div class="alert alert-error">{{ error() }}</div> }

      @if (loading()) {
        <div class="loading">Carregando...</div>
      } @else {
        @for (w of workouts(); track w.id) {
          <div class="card">
            <div class="row between">
              <div class="grow">
                <h2 style="margin:0">{{ w.name }}</h2>
                @if (w.description) { <div class="muted">{{ w.description }}</div> }
              </div>
              <span class="badge">{{ w.exercises.length }} exercícios</span>
            </div>
            <ul class="ex-list">
              @for (e of w.exercises; track e.id) {
                <li><span>{{ e.exerciseName }}</span><span class="muted">{{ e.sets }}×{{ e.reps }} · {{ e.weight | number: '1.0-2' }}kg</span></li>
              }
            </ul>
            <div class="row">
              <a class="btn grow" [routerLink]="['/sessions/new']" [queryParams]="{ workoutId: w.id }">▶ Iniciar</a>
              <a class="btn btn-outline btn-icon" [routerLink]="['/workouts', w.id]" aria-label="Editar">✏️</a>
              <button class="btn btn-danger btn-icon" (click)="remove(w)" aria-label="Excluir">🗑️</button>
            </div>
          </div>
        } @empty {
          <div class="card empty">
            <span class="emoji">📋</span>
            Crie seu primeiro treino modelo (ex.: Treino A – Peito).
          </div>
        }
      }
    </div>
  `,
  styles: `
    .ex-list { list-style: none; padding: 0; margin: 12px 0;
      li { display: flex; justify-content: space-between; gap: 8px; padding: 8px 0; border-bottom: 1px dashed var(--border); font-size: 0.92rem; }
      li:last-child { border-bottom: none; } }
  `,
})
export class WorkoutsPage implements OnInit {
  private api = inject(ApiService);
  workouts = signal<Workout[]>([]);
  loading = signal(true);
  error = signal('');

  ngOnInit() { this.load(); }

  load() {
    this.api.workouts().subscribe({
      next: (w) => { this.workouts.set(w); this.loading.set(false); },
      error: (err) => { this.error.set(errorMessage(err)); this.loading.set(false); },
    });
  }

  remove(w: Workout) {
    if (!confirm(`Excluir o treino "${w.name}"?`)) return;
    this.api.deleteWorkout(w.id).subscribe({
      next: () => this.load(),
      error: (err) => this.error.set(errorMessage(err)),
    });
  }
}
