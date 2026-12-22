import { Component, inject } from '@angular/core';
import { I18nService } from '../core/i18n/i18n.service';
import { RestTimerService } from '../core/rest-timer.service';

/** Barra flutuante do cronômetro de descanso. O estado vive no RestTimerService. */
@Component({
  selector: 'app-rest-timer',
  template: `
    @if (t.active()) {
      <div class="timer" [class.finished]="t.finished()" role="timer" aria-live="polite">
        <div class="progress" [style.width.%]="t.progress()"></div>
        <div class="content">
          <button type="button" class="ctl" (click)="t.add(-15)" [disabled]="t.finished()" aria-label="Menos 15 segundos">−15</button>
          <div class="center">
            <span class="label">{{ t.finished() ? i18n.t('timer.finished') : t.label() }}</span>
            <strong>{{ t.display() }}</strong>
          </div>
          <button type="button" class="ctl" (click)="t.add(15)" [disabled]="t.finished()" aria-label="+15s">+15</button>
          <button type="button" class="ctl skip" (click)="t.stop()">{{ t.finished() ? i18n.t('timer.ok') : i18n.t('timer.skip') }}</button>
        </div>
      </div>
    }
  `,
  styles: `
    .timer {
      position: fixed; z-index: 21;
      left: 0; right: 0; margin: 0 auto;
      width: calc(100% - 24px); max-width: 616px;
      bottom: calc(var(--nav-height) + env(safe-area-inset-bottom) + 10px + var(--banner-offset, 0px));
      background: var(--blue-600); color: var(--white);
      border-radius: 16px; overflow: hidden;
      box-shadow: 0 8px 24px rgba(11, 42, 107, 0.35);
      animation: slide-up 0.2s ease-out;
    }
    .timer.finished { background: var(--success); }
    .progress { position: absolute; left: 0; bottom: 0; height: 4px; background: rgba(255, 255, 255, 0.7); transition: width 0.25s linear; }
    .content { display: flex; align-items: center; gap: 8px; padding: 10px 12px 12px; }
    .center { flex: 1; display: flex; flex-direction: column; align-items: center; min-width: 0; }
    .label { font-size: 0.72rem; opacity: 0.9; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
    strong { font-size: 1.6rem; font-variant-numeric: tabular-nums; line-height: 1.15; }
    .ctl {
      min-width: 46px; min-height: 40px; padding: 0 10px; border: none; border-radius: 10px;
      background: rgba(255, 255, 255, 0.18); color: var(--white); font-weight: 700; font-size: 0.85rem; cursor: pointer;
      &:active { background: rgba(255, 255, 255, 0.3); }
      &:disabled { opacity: 0.4; }
    }
    .skip { background: var(--white); color: var(--blue-700); }
    .finished .skip { color: var(--success); }
    @keyframes slide-up { from { transform: translateY(20px); opacity: 0; } to { transform: none; opacity: 1; } }
  `,
})
export class RestTimer {
  t = inject(RestTimerService);
  i18n = inject(I18nService);
}
