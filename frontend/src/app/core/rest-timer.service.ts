import { Injectable, computed, signal } from '@angular/core';

const MAX_REST_MS = 6 * 60 * 1000;
const KEY = 'gym.restTimer';

interface StoredTimer { endAt: number; totalMs: number; label: string; }

/**
 * Cronômetro de descanso global: continua contando ao trocar de página e ao recarregar o app.
 * Baseado em timestamp (endAt), então fica correto mesmo com a tela do celular bloqueada.
 */
@Injectable({ providedIn: 'root' })
export class RestTimerService {
  readonly active = signal(false);
  readonly finished = signal(false);
  readonly label = signal('');
  private readonly remainingMs = signal(0);
  private readonly totalMs = signal(1);

  private endAt = 0;
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private hideTimeout: ReturnType<typeof setTimeout> | null = null;
  private audio: AudioContext | null = null;

  readonly display = computed(() => {
    const total = Math.ceil(this.remainingMs() / 1000);
    return `${Math.floor(total / 60)}:${(total % 60).toString().padStart(2, '0')}`;
  });
  readonly progress = computed(() => (this.remainingMs() / this.totalMs()) * 100);

  constructor() {
    this.restore();
  }

  /** Inicia (ou reinicia) o descanso. Chamar a partir de um clique para liberar o áudio no iOS. */
  start(seconds: number, label = 'Descanso') {
    const ms = Math.min(Math.max(seconds, 0) * 1000, MAX_REST_MS);
    if (ms <= 0) return;
    this.unlockAudio();
    this.run(Date.now() + ms, ms, label);
  }

  add(deltaSeconds: number) {
    if (!this.active() || this.finished()) return;
    const remaining = Math.min(Math.max(this.endAt - Date.now() + deltaSeconds * 1000, 0), MAX_REST_MS);
    this.endAt = Date.now() + remaining;
    this.totalMs.set(Math.max(this.totalMs(), remaining));
    this.persist();
    this.tick();
  }

  stop() {
    this.clearTimers();
    localStorage.removeItem(KEY);
    this.active.set(false);
    this.finished.set(false);
  }

  private run(endAt: number, totalMs: number, label: string) {
    this.clearTimers();
    this.endAt = endAt;
    this.totalMs.set(totalMs);
    this.label.set(label);
    this.finished.set(false);
    this.active.set(true);
    this.persist();
    this.tick();
    this.intervalId = setInterval(() => this.tick(), 250);
  }

  private tick() {
    const remaining = Math.max(0, this.endAt - Date.now());
    this.remainingMs.set(remaining);
    if (remaining === 0) this.finish();
  }

  private finish() {
    if (this.intervalId) { clearInterval(this.intervalId); this.intervalId = null; }
    localStorage.removeItem(KEY);
    this.finished.set(true);
    this.beep();
    navigator.vibrate?.([250, 120, 250, 120, 250]);
    this.hideTimeout = setTimeout(() => this.stop(), 4000);
  }

  private persist() {
    const data: StoredTimer = { endAt: this.endAt, totalMs: this.totalMs(), label: this.label() };
    localStorage.setItem(KEY, JSON.stringify(data));
  }

  private restore() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return;
      const t = JSON.parse(raw) as StoredTimer;
      if (t.endAt > Date.now()) this.run(t.endAt, t.totalMs, t.label);
      else localStorage.removeItem(KEY);
    } catch {
      localStorage.removeItem(KEY);
    }
  }

  private clearTimers() {
    if (this.intervalId) { clearInterval(this.intervalId); this.intervalId = null; }
    if (this.hideTimeout) { clearTimeout(this.hideTimeout); this.hideTimeout = null; }
  }

  private unlockAudio() {
    try {
      const Ctx = window.AudioContext ?? (window as any).webkitAudioContext;
      this.audio ??= Ctx ? new Ctx() : null;
      this.audio?.resume();
    } catch {
      this.audio = null;
    }
  }

  private beep() {
    const ctx = this.audio;
    if (!ctx) return;
    [0, 0.3, 0.6].forEach((t) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const at = ctx.currentTime + t;
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.3, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
      osc.connect(gain).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + 0.22);
    });
  }
}
