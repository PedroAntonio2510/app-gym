import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { Exercise, PersonalRecord, RecordType } from '../../core/models';

@Component({
  selector: 'app-records',
  imports: [FormsModule, RouterLink, DatePipe, DecimalPipe],
  template: `
    <div class="page">
      <h1>PRs e evolução</h1>

      <div class="tabs">
        <button [class.active]="type === null" (click)="setType(null)">Todos</button>
        <button [class.active]="type === 'MAX_WEIGHT'" (click)="setType('MAX_WEIGHT')">🏆 PRs</button>
        <button [class.active]="type === 'LOAD_INCREASE'" (click)="setType('LOAD_INCREASE')">⬆ Carga</button>
      </div>

      <div class="field">
        <select class="input" [(ngModel)]="exerciseId" (ngModelChange)="load()">
          <option [ngValue]="null">Todos os exercícios</option>
          @for (e of exercises(); track e.id) { <option [ngValue]="e.id">{{ e.name }}</option> }
        </select>
      </div>

      @if (loading()) {
        <div class="loading">Carregando...</div>
      } @else {
        @for (r of records(); track r.id) {
          <a class="card card-link row" [routerLink]="['/sessions', r.sessionId]">
            <span class="icon" [class.gold]="r.type === 'MAX_WEIGHT'">{{ r.type === 'MAX_WEIGHT' ? '🏆' : '⬆' }}</span>
            <div class="grow">
              <strong>{{ r.exerciseName }}</strong>
              <div class="muted">{{ r.type === 'MAX_WEIGHT' ? 'Recorde pessoal' : 'Mais carga que o último treino' }} · {{ r.reps }} reps</div>
              <div class="muted">{{ r.achievedAt | date: 'dd/MM/yyyy' }}</div>
            </div>
            <div class="weights">
              <strong>{{ r.weight | number: '1.0-2' }} kg</strong>
              <span class="muted">antes {{ r.previousWeight | number: '1.0-2' }}</span>
            </div>
          </a>
        } @empty {
          <div class="card empty"><span class="emoji">🏆</span>Nenhuma conquista ainda. Continue treinando!</div>
        }
      }
    </div>
  `,
  styles: `
    .tabs { display: flex; gap: 6px; background: var(--white); padding: 4px; border-radius: 12px; border: 1px solid var(--border); margin-bottom: 12px;
      button { flex: 1; min-height: 38px; border: none; background: transparent; border-radius: 9px; font-weight: 600; color: var(--muted); font-size: 0.85rem; }
      button.active { background: var(--blue-600); color: var(--white); } }
    .icon { width: 42px; height: 42px; border-radius: 12px; display: flex; align-items: center; justify-content: center;
      background: var(--blue-100); font-size: 1.2rem; flex-shrink: 0; }
    .icon.gold { background: #fff4de; }
    .weights { text-align: right; display: flex; flex-direction: column; strong { color: var(--blue-600); } }
  `,
})
export class RecordsPage implements OnInit {
  private api = inject(ApiService);

  exercises = signal<Exercise[]>([]);
  records = signal<PersonalRecord[]>([]);
  loading = signal(true);
  type: RecordType | null = null;
  exerciseId: number | null = null;

  ngOnInit() {
    this.api.exercises().subscribe((e) => this.exercises.set(e));
    this.load();
  }

  setType(t: RecordType | null) { this.type = t; this.load(); }

  load() {
    this.loading.set(true);
    this.api.records(this.exerciseId, this.type).subscribe({
      next: (r) => { this.records.set(r); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }
}
