import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../../core/api.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { Exercise, MuscleGroup } from '../../core/models';

type OriginFilter = 'ALL' | 'CUSTOM' | 'DEFAULT';

@Component({
  selector: 'app-exercises',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="page">
      <div class="page-header">
        <h1>{{ i18n.t('exercises.title') }}</h1>
        @if (!showForm()) { <button class="btn btn-sm" (click)="openNew()">{{ i18n.t('common.new') }}</button> }
      </div>

      @if (error()) { <div class="alert alert-error">{{ error() }}</div> }

      @if (showForm()) {
        <form class="card" (ngSubmit)="save()" #f="ngForm">
          <h2>{{ editingId ? i18n.t('exercises.editPersonal') : i18n.t('exercises.newPersonal') }}</h2>
          @if (!editingId) {
            <p class="muted" style="margin:-4px 0 12px">{{ i18n.t('exercises.personalHint') }}</p>
          }
          <div class="field">
            <label for="name">{{ i18n.t('exercises.name') }}</label>
            <input id="name" class="input" name="name" [(ngModel)]="name" required maxlength="120" [placeholder]="i18n.t('exercises.namePlaceholder')" />
          </div>
          <div class="field">
            <label for="group">{{ i18n.t('exercises.muscleGroup') }}</label>
            <select id="group" class="input" name="group" [(ngModel)]="muscleGroup" required>
              @for (g of i18n.muscleGroups(); track g.value) { <option [value]="g.value">{{ g.label }}</option> }
            </select>
          </div>
          <div class="row">
            <button type="button" class="btn btn-outline grow" (click)="showForm.set(false)">{{ i18n.t('common.cancel') }}</button>
            <button type="submit" class="btn grow" [disabled]="f.invalid || saving()">{{ i18n.t('common.save') }}</button>
          </div>
        </form>
      }

      <div class="tabs">
        <button type="button" [class.active]="origin() === 'ALL'" (click)="origin.set('ALL')">{{ i18n.t('common.all') }} ({{ exercises().length }})</button>
        <button type="button" [class.active]="origin() === 'CUSTOM'" (click)="origin.set('CUSTOM')">{{ i18n.t('common.mine') }} ({{ customCount() }})</button>
        <button type="button" [class.active]="origin() === 'DEFAULT'" (click)="origin.set('DEFAULT')">{{ i18n.t('common.default') }}</button>
      </div>

      <div class="filters row">
        <input class="input grow" type="search" [placeholder]="i18n.t('exercises.searchPlaceholder')" [ngModel]="search()" (ngModelChange)="search.set($event)" />
        <select class="input group-select" [ngModel]="filterGroup()" (ngModelChange)="filterGroup.set($event)">
          <option value="">{{ i18n.t('common.all') }}</option>
          @for (g of i18n.muscleGroups(); track g.value) { <option [value]="g.value">{{ g.label }}</option> }
        </select>
      </div>

      @if (loading()) {
        <div class="loading">{{ i18n.t('common.loading') }}</div>
      } @else {
        @for (e of filtered(); track e.id) {
          <div class="card row">
            <a class="grow" [routerLink]="['/exercises', e.id]">
              <div class="row" style="gap: 6px; flex-wrap: wrap;">
                <strong>{{ e.name }}</strong>
                @if (e.isDefault) {
                  <span class="badge">{{ i18n.t('common.default') }}</span>
                } @else {
                  <span class="badge badge-custom">{{ i18n.t('common.mineBadge') }}</span>
                }
              </div>
              <div class="muted">{{ i18n.muscleLabel(e.muscleGroup) }} · {{ i18n.t('exercises.seeProgress') }}</div>
            </a>
            @if (!e.isDefault) {
              <button class="btn btn-ghost btn-icon" (click)="edit(e)" [attr.aria-label]="i18n.t('common.edit')">✏️</button>
              <button class="btn btn-ghost btn-icon" (click)="remove(e)" [attr.aria-label]="i18n.t('common.delete')">🗑️</button>
            }
          </div>
        } @empty {
          <div class="card empty">
            <span class="emoji">💪</span>
            @if (search().trim()) {
              {{ i18n.t('exercises.notFoundFor', { query: search().trim() }) }}<br /><br />
              <button type="button" class="btn btn-sm" (click)="openNew(search().trim())">
                {{ i18n.t('exercises.registerNamed', { query: search().trim() }) }}
              </button>
            } @else if (origin() === 'CUSTOM') {
              {{ i18n.t('exercises.noCustomYet') }}<br /><br />
              <button type="button" class="btn btn-sm" (click)="openNew()">{{ i18n.t('exercises.registerFirst') }}</button>
            } @else {
              {{ i18n.t('exercises.noneFound') }}
            }
          </div>
        }
      }
    </div>
  `,
  styles: `
    .tabs { display: flex; gap: 6px; background: var(--white); padding: 4px; border-radius: 12px; border: 1px solid var(--border); margin-bottom: 10px;
      button { flex: 1; min-height: 36px; border: none; background: transparent; border-radius: 9px; font-weight: 600; color: var(--muted); font-size: 0.82rem; cursor: pointer; }
      button.active { background: var(--blue-600); color: var(--white); } }
    .filters { margin-bottom: 12px; }
    .group-select { width: auto; max-width: 145px; }
    .badge-custom { background: var(--lime); color: var(--ink); }
  `,
})
export class ExercisesPage implements OnInit {
  private api = inject(ApiService);
  i18n = inject(I18nService);

  exercises = signal<Exercise[]>([]);
  origin = signal<OriginFilter>('ALL');
  search = signal('');
  filterGroup = signal('');
  loading = signal(true);
  saving = signal(false);
  showForm = signal(false);
  error = signal('');

  customCount = computed(() => this.exercises().filter((e) => !e.isDefault).length);

  filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    const g = this.filterGroup();
    const o = this.origin();
    return this.exercises().filter((e) =>
      (o === 'ALL' || (o === 'CUSTOM' ? !e.isDefault : e.isDefault))
      && (!g || e.muscleGroup === g)
      && (!q || e.name.toLowerCase().includes(q) || this.i18n.muscleLabel(e.muscleGroup).toLowerCase().includes(q)),
    );
  });

  editingId: number | null = null;
  name = '';
  muscleGroup: MuscleGroup = 'CHEST';

  ngOnInit() { this.load(); }

  load() {
    this.api.exercises().subscribe({
      next: (list) => { this.exercises.set(list); this.loading.set(false); },
      error: (err) => { this.error.set(errorMessage(err, this.i18n.t('common.errorGeneric'))); this.loading.set(false); },
    });
  }

  openNew(prefillName = '') {
    this.editingId = null;
    this.name = prefillName;
    this.muscleGroup = (this.filterGroup() as MuscleGroup) || 'CHEST';
    this.showForm.set(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
      error: (err) => { this.saving.set(false); this.error.set(errorMessage(err, this.i18n.t('common.errorGeneric'))); },
    });
  }

  remove(e: Exercise) {
    if (!confirm(this.i18n.t('exercises.confirmDelete', { name: e.name }))) return;
    this.api.deleteExercise(e.id).subscribe({
      next: () => this.load(),
      error: (err) => this.error.set(errorMessage(err, this.i18n.t('common.errorGeneric'))),
    });
  }
}
