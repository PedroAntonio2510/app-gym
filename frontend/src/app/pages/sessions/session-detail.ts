import { Component, OnInit, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../../core/api.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { Session, SessionSet } from '../../core/models';

interface Group { exerciseId: number; exerciseName: string; sets: SessionSet[]; }

@Component({
  selector: 'app-session-detail',
  imports: [RouterLink],
  template: `
    <div class="page">
      <div class="page-header">
        <a routerLink="/sessions" class="btn btn-ghost btn-sm">{{ i18n.t('sessionDetail.back') }}</a>
      </div>
      @if (error()) { <div class="alert alert-error">{{ error() }}</div> }

      @if (session(); as s) {
        @if (justCreated) {
          <div class="alert alert-success">{{ i18n.t('sessionDetail.saved') }}</div>
        }

        <h1>{{ s.workoutName ?? i18n.t('common.freeWorkout') }}</h1>
        <p class="muted">{{ i18n.formatDate(s.performedAt, { weekday: 'long', day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit' }) }}</p>

        @if (s.records.length) {
          <div class="card celebrate">
            <h2>{{ i18n.t('sessionDetail.achievements') }}</h2>
            @for (r of s.records; track r.id) {
              <div class="row rec">
                <span class="badge" [class.badge-gold]="r.type === 'MAX_WEIGHT'">{{ r.type === 'MAX_WEIGHT' ? i18n.t('sessionDetail.prBadge') : i18n.t('sessionDetail.loadBadge') }}</span>
                <span class="grow">{{ r.exerciseName }}</span>
                <strong>{{ i18n.formatNumber(r.previousWeight) }} → {{ i18n.formatNumber(r.weight) }} kg</strong>
              </div>
            }
          </div>
        }

        @for (g of groups(); track g.exerciseId) {
          <div class="card">
            <a class="row between" [routerLink]="['/exercises', g.exerciseId]" style="margin-bottom:8px">
              <h3 style="margin:0">{{ g.exerciseName }}</h3>
              <span class="muted">{{ i18n.t('sessionDetail.seeChart') }}</span>
            </a>
            @for (set of g.sets; track set.id) {
              <div class="row between set">
                <span class="muted">{{ i18n.t('sessionDetail.setNum', { num: set.setNumber }) }}</span>
                <span>{{ set.reps }} {{ i18n.t(set.reps === 1 ? 'common.rep' : 'common.reps') }} × <strong>{{ i18n.formatNumber(set.weight) }} kg</strong></span>
              </div>
            }
          </div>
        }

        @if (s.notes) {
          <div class="card"><h3>{{ i18n.t('sessionDetail.notes') }}</h3><p style="margin:0">{{ s.notes }}</p></div>
        }

        <button class="btn btn-danger btn-block" (click)="remove(s)">{{ i18n.t('sessionDetail.delete') }}</button>
      } @else if (!error()) {
        <div class="loading">{{ i18n.t('common.loading') }}</div>
      }
    </div>
  `,
  styles: `
    .celebrate { background: var(--card-dark); color: var(--on-dark); border: none;
      h2 { color: var(--on-dark); } .rec { padding: 6px 0; } .badge { background: rgba(255,255,255,0.16); color: var(--on-dark); }
      .badge-gold { background: var(--lime); color: var(--ink); } }
    .set { padding: 6px 0; border-bottom: 1px dashed var(--border); &:last-child { border-bottom: none; } }
  `,
})
export class SessionDetailPage implements OnInit {
  private api = inject(ApiService);
  private router = inject(Router);
  i18n = inject(I18nService);
  id = input.required<string>();

  session = signal<Session | null>(null);
  groups = signal<Group[]>([]);
  error = signal('');
  justCreated = !!history.state?.justCreated;

  ngOnInit() {
    this.api.session(Number(this.id())).subscribe({
      next: (s) => {
        this.session.set(s);
        const map = new Map<number, Group>();
        for (const set of s.sets) {
          const g = map.get(set.exerciseId) ?? { exerciseId: set.exerciseId, exerciseName: set.exerciseName, sets: [] };
          g.sets.push(set);
          map.set(set.exerciseId, g);
        }
        this.groups.set([...map.values()]);
      },
      error: (err) => this.error.set(errorMessage(err, this.i18n.t('common.errorGeneric'))),
    });
  }

  remove(s: Session) {
    if (!confirm(this.i18n.t('sessionDetail.confirmDelete'))) return;
    this.api.deleteSession(s.id).subscribe({
      next: () => this.router.navigate(['/sessions']),
      error: (err) => this.error.set(errorMessage(err, this.i18n.t('common.errorGeneric'))),
    });
  }
}
