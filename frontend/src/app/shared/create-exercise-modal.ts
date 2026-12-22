import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, errorMessage } from '../core/api.service';
import { I18nService } from '../core/i18n/i18n.service';
import { Exercise, MuscleGroup } from '../core/models';

/**
 * Modal rápido para criar ou editar um exercício pessoal (visível apenas para o usuário logado).
 */
@Component({
  selector: 'app-create-exercise-modal',
  imports: [FormsModule],
  template: `
    <div class="backdrop" (click)="close.emit()">
      <form class="modal card" (click)="$event.stopPropagation()" (ngSubmit)="save()" #f="ngForm">
        <div class="row between" style="margin-bottom:8px">
          <h2 style="margin:0">{{ isEdit ? i18n.t('exercises.editPersonal') : i18n.t('exercises.newPersonal') }}</h2>
          <button type="button" class="btn btn-ghost btn-icon" (click)="close.emit()" [attr.aria-label]="i18n.t('common.close')">✕</button>
        </div>
        <p class="muted" style="margin:0 0 14px">
          {{ isEdit ? i18n.t('exercises.editHint') : i18n.t('exercises.personalHint') }}
        </p>

        @if (error()) { <div class="alert alert-error">{{ error() }}</div> }

        <div class="field">
          <label for="new-ex-name">{{ i18n.t('exercises.name') }}</label>
          <input id="new-ex-name" class="input" name="name" [(ngModel)]="name" required maxlength="120"
                 [placeholder]="i18n.t('exercises.namePlaceholder')" autofocus />
        </div>
        <div class="field">
          <label for="new-ex-group">{{ i18n.t('exercises.muscleGroup') }}</label>
          <select id="new-ex-group" class="input" name="group" [(ngModel)]="muscleGroup" required>
            @for (g of i18n.muscleGroups(); track g.value) { <option [value]="g.value">{{ g.label }}</option> }
          </select>
        </div>

        <div class="row">
          <button type="button" class="btn btn-outline grow" (click)="close.emit()">{{ i18n.t('common.cancel') }}</button>
          <button type="submit" class="btn grow" [disabled]="f.invalid || saving()">
            {{ saving() ? i18n.t('common.saving') : (isEdit ? i18n.t('exercises.saveChanges') : i18n.t('exercises.createBtn')) }}
          </button>
        </div>
      </form>
    </div>
  `,
  styles: `
    .backdrop {
      position: fixed; inset: 0; z-index: 60;
      background: rgba(24, 27, 19, 0.48);
      display: flex; align-items: flex-end; justify-content: center;
      padding: 16px;
    }
    .modal {
      width: 100%; max-width: 480px; margin: 0;
      animation: pop 0.18s ease-out;
    }
    @media (min-width: 520px) { .backdrop { align-items: center; } }
    @keyframes pop { from { transform: translateY(16px); opacity: 0; } to { transform: none; opacity: 1; } }
  `,
})
export class CreateExerciseModal implements OnInit {
  private api = inject(ApiService);
  i18n = inject(I18nService);
  exercise = input<Exercise | null>(null);
  initialName = input('');
  created = output<Exercise>();
  close = output<void>();

  name = '';
  muscleGroup: MuscleGroup = 'CHEST';
  saving = signal(false);
  error = signal('');

  get isEdit(): boolean {
    return !!this.exercise();
  }

  ngOnInit() {
    const existing = this.exercise();
    if (existing) {
      this.name = existing.name;
      this.muscleGroup = existing.muscleGroup;
    } else {
      this.name = this.initialName();
    }
  }

  save() {
    const trimmed = this.name.trim();
    if (!trimmed) return;
    this.saving.set(true);
    this.error.set('');
    const existing = this.exercise();
    const req = existing
      ? this.api.updateExercise(existing.id, { name: trimmed, muscleGroup: this.muscleGroup })
      : this.api.createExercise({ name: trimmed, muscleGroup: this.muscleGroup });

    req.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.created.emit(saved);
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(errorMessage(err, this.i18n.t('common.errorGeneric')));
      },
    });
  }
}
