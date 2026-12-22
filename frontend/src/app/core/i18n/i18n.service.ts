import { Injectable, computed, effect, signal } from '@angular/core';
import { MuscleGroup, REST_OPTIONS } from '../models';
import { EN, Lang, MUSCLE_LABELS, PT_BR, TranslationKey, WEEKDAY_LETTERS } from './translations';

const LANG_KEY = 'gym.lang';

const MUSCLE_ORDER: MuscleGroup[] = [
  'CHEST', 'BACK', 'SHOULDERS', 'BICEPS', 'TRICEPS', 'FOREARMS',
  'QUADRICEPS', 'HAMSTRINGS', 'GLUTES', 'CALVES', 'ABS', 'FULL_BODY', 'CARDIO', 'OTHER',
];

function detectInitialLang(): Lang {
  const saved = localStorage.getItem(LANG_KEY);
  if (saved === 'pt-BR' || saved === 'en') return saved;
  const sys = (navigator.languages?.[0] ?? navigator.language ?? 'pt-BR').toLowerCase();
  return sys.startsWith('pt') ? 'pt-BR' : 'en';
}

@Injectable({ providedIn: 'root' })
export class I18nService {
  readonly lang = signal<Lang>(detectInitialLang());
  readonly locale = computed(() => (this.lang() === 'pt-BR' ? 'pt-BR' : 'en-US'));
  readonly dict = computed(() => (this.lang() === 'pt-BR' ? PT_BR : EN));

  readonly muscleGroups = computed(() =>
    MUSCLE_ORDER.map((value) => ({ value, label: MUSCLE_LABELS[this.lang()][value] })),
  );

  readonly restOptions = computed(() =>
    REST_OPTIONS.map((opt) => (opt.value === null ? { value: null, label: this.t('timer.noRest') } : opt)),
  );

  readonly weekdayLetters = computed(() => WEEKDAY_LETTERS[this.lang()]);

  constructor() {
    effect(() => {
      document.documentElement.lang = this.lang();
    });
  }

  setLang(lang: Lang) {
    this.lang.set(lang);
    localStorage.setItem(LANG_KEY, lang);
  }

  toggle() {
    this.setLang(this.lang() === 'pt-BR' ? 'en' : 'pt-BR');
  }

  t(key: TranslationKey, params?: Record<string, string | number>): string {
    let text: string = this.dict()[key] ?? key;
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        text = text.replaceAll(`{{${k}}}`, String(v));
      }
    }
    return text;
  }

  muscleLabel(group: MuscleGroup): string {
    return MUSCLE_LABELS[this.lang()][group] ?? group;
  }

  formatDate(input: string | Date, options: Intl.DateTimeFormatOptions): string {
    const d = typeof input === 'string' ? new Date(input) : input;
    return new Intl.DateTimeFormat(this.locale(), options).format(d);
  }

  formatNumber(value: number, maxFractionDigits = 2): string {
    return new Intl.NumberFormat(this.locale(), { maximumFractionDigits: maxFractionDigits }).format(value);
  }
}
