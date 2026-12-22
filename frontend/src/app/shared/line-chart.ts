import { Component, DestroyRef, ElementRef, computed, effect, inject, input, signal } from '@angular/core';
import { I18nService } from '../core/i18n/i18n.service';

export interface ChartPoint { date: string; value: number; }

let uid = 0;

/**
 * Gráfico de linha em SVG (estilo Hevy): toque/arraste para ver o valor de cada treino.
 * A largura acompanha o container via ResizeObserver, então textos e pontos não distorcem.
 */
@Component({
  selector: 'app-line-chart',
  template: `
    <div class="head">
      @if (selected(); as p) {
        <strong>{{ i18n.formatNumber(p.value, 1) }} <small>{{ unit() }}</small></strong>
        <span class="muted">{{ i18n.formatDate(p.date, { day: '2-digit', month: 'short', year: 'numeric' }) }}</span>
      }
    </div>

    @if (points().length) {
      <svg [attr.width]="width()" [attr.height]="height" (pointerdown)="pick($event)" (pointermove)="pick($event)">
        <defs>
          <linearGradient [attr.id]="gradId" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#738324" stop-opacity="0.35" />
            <stop offset="100%" stop-color="#738324" stop-opacity="0" />
          </linearGradient>
        </defs>

        @for (t of geo().ticks; track $index) {
          <line class="grid" [attr.x1]="pad.l" [attr.x2]="width() - pad.r" [attr.y1]="t.y" [attr.y2]="t.y" />
          <text class="ylabel" [attr.x]="pad.l - 6" [attr.y]="t.y + 3">{{ i18n.formatNumber(t.value, 0) }}</text>
        }
        @for (l of geo().xLabels; track l.i) {
          <text class="xlabel" [attr.x]="l.x" [attr.y]="height - 6" [attr.text-anchor]="l.anchor">{{ i18n.formatDate(l.date, { day: '2-digit', month: '2-digit' }) }}</text>
        }

        <path [attr.d]="geo().area" [attr.fill]="fillUrl" />
        <path class="line" [attr.d]="geo().line" />

        @if (geo().xy[selIdx()]; as s) {
          <line class="guide" [attr.x1]="s.x" [attr.x2]="s.x" [attr.y1]="pad.t" [attr.y2]="height - pad.b" />
        }
        @for (p of geo().xy; track $index) {
          <circle [attr.cx]="p.x" [attr.cy]="p.y" [attr.r]="$index === selIdx() ? 5.5 : 3.5" [class.sel]="$index === selIdx()" />
        }
      </svg>
    }
  `,
  styles: `
    :host { display: block; }
    .head { display: flex; flex-direction: column; min-height: 46px; margin-bottom: 6px;
      strong { font-size: 1.6rem; color: var(--blue-900); line-height: 1.2; }
      small { font-size: 0.9rem; color: var(--muted); font-weight: 600; } }
    svg { display: block; touch-action: pan-y; user-select: none; -webkit-user-select: none; }
    .grid { stroke: var(--border); stroke-dasharray: 3 4; }
    .ylabel { font-size: 10px; fill: var(--muted); text-anchor: end; }
    .xlabel { font-size: 10px; fill: var(--muted); }
    .line { fill: none; stroke: var(--blue-600); stroke-width: 2.5; stroke-linejoin: round; stroke-linecap: round; }
    .guide { stroke: var(--blue-500); stroke-dasharray: 4 3; }
    circle { fill: var(--white); stroke: var(--blue-600); stroke-width: 2; transition: r 0.15s; }
    circle.sel { fill: var(--blue-600); }
  `,
})
export class LineChart {
  i18n = inject(I18nService);
  points = input.required<ChartPoint[]>();
  unit = input('kg');

  readonly height = 200;
  readonly pad = { l: 40, r: 14, t: 12, b: 26 };
  readonly gradId = `chart-grad-${++uid}`;

  width = signal(320);
  private sel = signal<number | null>(null);

  selIdx = computed(() => {
    const n = this.points().length;
    const s = this.sel();
    return s === null || s >= n ? n - 1 : s;
  });
  selected = computed(() => this.points()[this.selIdx()] ?? null);

  geo = computed(() => {
    const pts = this.points();
    const w = this.width();
    const { l, r, t, b } = this.pad;
    const iw = Math.max(10, w - l - r);
    const ih = this.height - t - b;

    const vals = pts.map((p) => p.value);
    let min = vals.length ? Math.min(...vals) : 0;
    let max = vals.length ? Math.max(...vals) : 1;
    if (min === max) { min -= Math.max(1, min * 0.1); max += Math.max(1, max * 0.1); }
    const span = max - min;
    min = Math.max(0, min - span * 0.15);
    max = max + span * 0.15;

    const x = (i: number) => (pts.length === 1 ? l + iw / 2 : l + (i / (pts.length - 1)) * iw);
    const y = (v: number) => t + ih - ((v - min) / (max - min)) * ih;

    const xy = pts.map((p, i) => ({ x: x(i), y: y(p.value) }));
    const line = xy.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const area = xy.length > 1
      ? `${line} L${xy[xy.length - 1].x.toFixed(1)},${t + ih} L${xy[0].x.toFixed(1)},${t + ih} Z`
      : '';
    const ticks = [0, 1, 2, 3].map((k) => {
      const v = min + (k / 3) * (max - min);
      return { value: v, y: y(v) };
    });

    const n = pts.length;
    const idxs = n <= 4 ? pts.map((_, i) => i) : [0, Math.round((n - 1) / 3), Math.round((2 * (n - 1)) / 3), n - 1];
    const xLabels = [...new Set(idxs)].map((i) => ({
      i,
      x: xy[i].x,
      date: pts[i].date,
      anchor: n === 1 ? 'middle' : i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle',
    }));

    return { xy, line, area, ticks, xLabels };
  });

  /** Com <base href="/">, o Safari não resolve url(#id) em rotas aninhadas; usamos a URL completa. */
  get fillUrl() {
    return `url(${location.pathname}${location.search}#${this.gradId})`;
  }

  constructor() {
    const host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
    const ro = new ResizeObserver(([entry]) => {
      const w = Math.floor(entry.contentRect.width);
      if (w > 0) this.width.set(w);
    });
    ro.observe(host);
    inject(DestroyRef).onDestroy(() => ro.disconnect());

    // Ao trocar de métrica/período, volta a destacar o treino mais recente.
    effect(() => {
      this.points();
      this.sel.set(null);
    });
  }

  pick(ev: PointerEvent) {
    const xy = this.geo().xy;
    if (!xy.length) return;
    const rect = (ev.currentTarget as SVGElement).getBoundingClientRect();
    const px = ev.clientX - rect.left;
    let best = 0;
    for (let i = 1; i < xy.length; i++) {
      if (Math.abs(xy[i].x - px) < Math.abs(xy[best].x - px)) best = i;
    }
    this.sel.set(best);
  }
}
