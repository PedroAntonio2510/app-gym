import { Injectable, computed, signal } from '@angular/core';

export interface ActiveSet { reps: number; weight: number; done: boolean; }
export interface ActiveBlock { exerciseId: number | null; plannedReps?: string; restSeconds: number | null; sets: ActiveSet[]; }
export interface ActiveWorkout {
  workoutId: number | null;
  workoutName: string | null;
  /** Valor do campo datetime-local (yyyy-MM-ddTHH:mm). */
  performedAt: string;
  notes: string;
  /** Timestamp real de início, usado para a duração do treino. */
  startedAt: number;
  blocks: ActiveBlock[];
}

const KEY = 'gym.activeWorkout';

/**
 * Mantém o treino em execução fora da tela de registro, para que ele continue
 * ativo ao navegar pelo app e até ao recarregar a página (persistido no localStorage).
 */
@Injectable({ providedIn: 'root' })
export class ActiveWorkoutService {
  readonly current = signal<ActiveWorkout | null>(this.load());
  private readonly now = signal(Date.now());
  private ticker: ReturnType<typeof setInterval> | null = null;
  private lastSaved = '';

  readonly elapsed = computed(() => {
    const c = this.current();
    return c ? formatDuration(this.now() - c.startedAt) : '';
  });

  constructor() {
    if (this.current()) this.startTicker();
    window.addEventListener('pagehide', () => this.save());
  }

  start(data: Omit<ActiveWorkout, 'startedAt'>): ActiveWorkout {
    const workout: ActiveWorkout = { ...data, startedAt: Date.now() };
    this.current.set(workout);
    this.save();
    this.startTicker();
    return workout;
  }

  /** Persiste o estado atual. Barato: só grava se algo mudou. */
  save() {
    const c = this.current();
    if (!c) return;
    const json = JSON.stringify(c);
    if (json !== this.lastSaved) {
      localStorage.setItem(KEY, json);
      this.lastSaved = json;
    }
  }

  clear() {
    this.current.set(null);
    localStorage.removeItem(KEY);
    this.lastSaved = '';
    if (this.ticker) { clearInterval(this.ticker); this.ticker = null; }
  }

  private startTicker() {
    this.now.set(Date.now());
    this.ticker ??= setInterval(() => this.now.set(Date.now()), 1000);
  }

  private load(): ActiveWorkout | null {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? (JSON.parse(raw) as ActiveWorkout) : null;
    } catch {
      return null;
    }
  }
}

export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => n.toString().padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}
