import { Component, inject } from '@angular/core';
import { I18nService } from '../core/i18n/i18n.service';

@Component({
  selector: 'app-lang-switch',
  template: `
    <div class="lang-switch" role="group" aria-label="Language">
      <button type="button" [class.active]="i18n.lang() === 'pt-BR'" (click)="i18n.setLang('pt-BR')">PT</button>
      <button type="button" [class.active]="i18n.lang() === 'en'" (click)="i18n.setLang('en')">EN</button>
    </div>
  `,
  styles: `
    .lang-switch {
      display: inline-flex;
      background: var(--surface-pill);
      border-radius: 6px;
      padding: 2px;
      gap: 2px;
    }
    button {
      border: none;
      background: transparent;
      border-radius: 4px;
      padding: 3px 6px;
      font-family: var(--font-mono);
      font-size: 9px;
      font-weight: 600;
      letter-spacing: 0.4px;
      color: var(--ink-muted);
      cursor: pointer;
    }
    button.active {
      background: var(--ink);
      color: var(--white);
    }
  `,
})
export class LangSwitch {
  i18n = inject(I18nService);
}
