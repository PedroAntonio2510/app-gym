import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../../core/api.service';
import { Exercise, MUSCLE_GROUPS, MuscleGroup, muscleLabel } from '../../core/models';

@Component({
  selector: 'app-exercises',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="page">
      <div class="page-header">
        <h1>Exercícios</h1>
        @if (!showForm()) { <button class="btn btn-sm" (click)="openNew()">+ Novo</button> }
      </div>

      @if (error()) { <div class="alert alert-error">{{ error() }}</div> }

      @if (showForm()) {
        <form class="card" (ngSubmit)="save()" #f="ngForm">
          <h2>{{ editingId ? 'Editar exercício' : 'Novo exercício' }}</h2>
          <div class="field">
            <label for="name">Nome</label>
            <input id="name" class="input" name="name" [(ngModel)]="name" required maxlength="120" placeholder="Ex.: Supino reto" />
          </div>
          <div class="field">
            <label for="group">Grupo muscular</label>
            <select id="group" class="input" name="group" [(ngModel)]="muscleGroup" required>
              @for (g of groups; track g.value) { <option [value]="g.value">{{ g.label }}</option> }
            </select>
          </div>
          <div class="row">
            <button type="button" class="btn btn-outline grow" (click)="showForm.set(false)">Cancelar</button>
            <button type="submit" class="btn grow" [disabled]="f.invalid || saving()">Salvar</button>
          </div>
        </form>
      }

      <div class="filters row">
        <input class="input grow" type="search" placeholder="Buscar exercício..." [ngModel]="search()" (ngModelChange)="search.set($event)" />
        <select class="input group-select" [ngModel]="filterGroup()" (ngModelChange)="filterGroup.set($event)">
          <option value="">Todos</option>
          @for (g of groups; track g.value) { <option [value]="g.value">{{ g.label }}</option> }
        </select>
      </div>

      @if (loading()) {
        <div class="loading">Carregando...</div>
      } @else {
        @for (e of filtered(); track e.id) {
          <div class="card row">
            <a class="grow" [routerLink]="['/exercises', e.id]">
              <div class="row" style="gap: 6px; flex-wrap: wrap;">
                <strong>{{ e.name }}</strong>
                @if (e.isDefault) { <span class="badge">Padrão</span> }
              </div>
              <div class="muted">{{ label(e.muscleGroup) }} · ver evolução ›</div>
            </a>
            @if (!e.isDefault) {
              <button class="btn btn-ghost btn-icon" (click)="edit(e)" aria-label="Editar">✏️</button>
              <button class="btn btn-ghost btn-icon" (click)="remove(e)" aria-label="Excluir">🗑️</button>
            }
          </div>
        } @empty {
          <div class="card empty"><span class="emoji">💪</span>Nenhum exercício encontrado.</div>
        }
      }
    </div>
  `,
  styles: `
    .filters { margin-bottom: 12px; }
    .group-select { width: auto; max-width: 145px; }
  `,
})
export class ExercisesPage implements OnInit {
  private api = inject(ApiService);

  groups = MUSCLE_GROUPS;
  label = muscleLabel;
  exercises = signal<Exercise[]>([]);
  search = signal('');
  filterGroup = signal('');
  loading = signal(true);
  saving = signal(false);
  showForm = signal(false);
  error = signal('');

  filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    const g = this.filterGroup();
    return this.exercises().filter((e) =>
      (!g || e.muscleGroup === g) && (!q || e.name.toLowerCase().includes(q)),
    );
  });

  editingId: number | null = null;
  name = '';
  muscleGroup: MuscleGroup = 'CHEST';

  ngOnInit() { this.load(); }

  load() {
    this.api.exercises().subscribe({
      next: (list) => { this.exercises.set(list); this.loading.set(false); },
      error: (err) => { this.error.set(errorMessage(err)); this.loading.set(false); },
    });
  }

  openNew() {
    this.editingId = null;
    this.name = '';
    this.muscleGroup = 'CHEST';
    this.showForm.set(true);
  }

  edit(e: Exercise) {
    this.editingId = e.id;
    this.name = e.name;
    this.muscleGroup = e.muscleGroup;
    this.showForm.set(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  save() {
    this.saving.set(true);
    this.error.set('');
    const body = { name: this.name, muscleGroup: this.muscleGroup };
    const req = this.editingId ? this.api.updateExercise(this.editingId, body) : this.api.createExercise(body);
    req.subscribe({
      next: () => { this.saving.set(false); this.showForm.set(false); this.load(); },
      error: (err) => { this.saving.set(false); this.error.set(errorMessage(err)); },
    });
  }

  remove(e: Exercise) {
    if (!confirm(`Excluir "${e.name}"?`)) return;
    this.api.deleteExercise(e.id).subscribe({
      next: () => this.load(),
      error: (err) => this.error.set(errorMessage(err)),
    });
  }
}
