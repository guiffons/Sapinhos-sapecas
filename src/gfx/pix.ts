import { rp } from '../core/view.ts';
import type { Ramp } from './pal.ts';

/** Cria um canvas pequeno sem suavização. */
export function mk(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  return [c, g];
}

/** Elipsoide: centro x,y · raios rx,ry · profundidade rz · deslocamento z (quem fica na frente). */
export type Part = [x: number, y: number, rx: number, ry: number, rz?: number, z?: number];
type RampFn = Ramp | ((x: number, y: number) => Ramp);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/**
 * Tela de pixel art. Os sprites são "esculpidos": volumes elipsoidais iluminados de cima
 * pela esquerda e quantizados em rampas de cor, depois detalhados pixel a pixel.
 */
export class Pix {
  d: Int32Array;
  w: number;
  h: number;
  ox: number;
  oy: number;
  s: number;
  /** ox,oy = origem (normalmente os pés); s = escala das coordenadas. */
  constructor(w: number, h: number, ox = 0, oy = 0, s = 1) {
    this.w = Math.ceil(w * s); this.h = Math.ceil(h * s);
    this.ox = ox * s; this.oy = oy * s; this.s = s;
    this.d = new Int32Array(this.w * this.h).fill(-1);
  }
  raw(x: number, y: number, c: number) {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c;
  }
  at(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : -1;
  }
  /** pixel (vira bloco quando s>1). */
  px(x: number, y: number, c: number, w = 1, h = 1) {
    const x0 = Math.round(x * this.s + this.ox), y0 = Math.round(y * this.s + this.oy);
    const W = Math.max(1, Math.round(w * this.s)), H = Math.max(1, Math.round(h * this.s));
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) this.raw(x0 + i, y0 + j, c);
    return this;
  }
  /** Volume sombreado (união de elipsoides). */
  vol(parts: Part[], ramp: RampFn, o: { bias?: number; dither?: number; only?: boolean } = {}) {
    const { s, ox, oy } = this, bias = o.bias ?? 0, dith = o.dither ?? 0;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    const P = parts.map(([x, y, rx, ry, rz, z]) => {
      const q = [x * s + ox, y * s + oy, rx * s, ry * s, (rz ?? (rx + ry) / 2) * s, (z ?? 0) * s];
      x0 = Math.min(x0, q[0] - q[2]); x1 = Math.max(x1, q[0] + q[2]);
      y0 = Math.min(y0, q[1] - q[3]); y1 = Math.max(y1, q[1] + q[3]);
      return q;
    });
    x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0));
    x1 = Math.min(this.w - 1, Math.ceil(x1)); y1 = Math.min(this.h - 1, Math.ceil(y1));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      let best = -1e9, L = 0;
      for (const p of P) {
        const nx = (x + 0.5 - p[0]) / p[2], ny = (y + 0.5 - p[1]) / p[3], r = nx * nx + ny * ny;
        if (r > 1) continue;
        const nz = Math.sqrt(1 - r), z = p[5] + p[4] * nz;
        if (z > best) { best = z; L = -nx * 0.2 - ny * 0.78 + nz * 0.42; }
      }
      if (best < -1e8) continue;
      if (o.only && this.at(x, y) < 0) continue;
      const rmp = typeof ramp === 'function' ? ramp((x - ox) / s, (y - oy) / s) : ramp;
      // cor chapada de desenho: base larga, sombra embaixo e um brilho pequeno em cima
      const v = L + bias * 1.6 + (dith ? (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * dith * 0.3 : 0), n = rmp.length;
      const k = v < -0.42 ? 1 : v < 0.06 ? 2 : v < 0.8 ? 3 : 4;
      this.d[y * this.w + x] = rmp[n >= 6 ? k : Math.max(0, Math.min(n - 1, Math.floor(((k - 1) / 3) * (n - 1) + 0.5)))];
    }
    return this;
  }
  ell(x: number, y: number, rx: number, ry: number, c: number, only = false) {
    const { s, ox, oy } = this; x = x * s + ox; y = y * s + oy; rx *= s; ry *= s;
    for (let j = Math.floor(y - ry); j <= y + ry; j++) for (let i = Math.floor(x - rx); i <= x + rx; i++) {
      const a = (i + 0.5 - x) / rx, b = (j + 0.5 - y) / ry;
      if (a * a + b * b <= 1 && (!only || this.at(i, j) >= 0)) this.raw(i, j, c);
    }
    return this;
  }
  /** Linha com espessura (coordenadas lógicas). */
  line(x0: number, y0: number, x1: number, y1: number, c: number, t = 1) {
    const { s, ox, oy } = this; x0 = x0 * s + ox; x1 = x1 * s + ox; y0 = y0 * s + oy; y1 = y1 * s + oy;
    const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1, r = Math.max(1, Math.round(t * s));
    for (let i = 0; i <= n; i++) {
      const x = Math.floor(x0 + ((x1 - x0) * i) / n - (r - 1) / 2), y = Math.floor(y0 + ((y1 - y0) * i) / n - (r - 1) / 2);
      for (let a = 0; a < r; a++) for (let b = 0; b < r; b++) this.raw(x + a, y + b, c);
    }
    return this;
  }
  poly(pts: number[][], c: number | ((x: number, y: number) => number), only = false) {
    const { s, ox, oy } = this, P = pts.map(([x, y]) => [x * s + ox, y * s + oy]);
    const ys = P.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const xs: number[] = [];
      P.forEach((a, i) => {
        const b = P[(i + 1) % P.length], yy = y + 0.5;
        if (a[1] <= yy !== b[1] <= yy) xs.push(a[0] + ((yy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      });
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2)
        for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) if (!only || this.at(x, y) >= 0)
          this.raw(x, y, typeof c === 'function' ? c((x - ox) / s, (y - oy) / s) : c);
    }
    return this;
  }
  /** Desenho em texto: cada letra vira uma cor do mapa. */
  art(x: number, y: number, rows: string[], map: Record<string, number>, flip = false) {
    rows.forEach((r, j) => [...r].forEach((ch, i) => {
      const c = map[ch]; if (c !== undefined) this.px(x + (flip ? r.length - 1 - i : i), y + j, c);
    }));
    return this;
  }
  /** Contorno externo; 8 direções deixa grosso, estilo adesivo. */
  outline(c: number, diag = false) {
    const src = this.d.slice(), { w, h } = this;
    const on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && src[y * w + x] >= 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (src[y * w + x] >= 0) continue;
      if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1) ||
        (diag && (on(x - 1, y - 1) || on(x + 1, y - 1) || on(x - 1, y + 1) || on(x + 1, y + 1)))) this.d[y * w + x] = c;
    }
    return this;
  }
  each(f: (x: number, y: number, c: number) => number) {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const i = y * this.w + x; if (this.d[i] >= 0) this.d[i] = f((x - this.ox) / this.s, (y - this.oy) / this.s, this.d[i]);
    }
    return this;
  }
  canvas(): HTMLCanvasElement {
    const [c, g] = mk(this.w, this.h), im = g.createImageData(this.w, this.h), o = new Uint32Array(im.data.buffer);
    for (let i = 0; i < this.d.length; i++) {
      const v = this.d[i]; if (v >= 0) o[i] = 0xff000000 | ((v & 255) << 16) | (v & 0xff00) | (v >> 16);
    }
    g.putImageData(im, 0, 0);
    return c;
  }
  sprite(): Sprite { return { c: this.canvas(), ox: Math.round(this.ox), oy: Math.round(this.oy) }; }
}

export interface Sprite { c: HTMLCanvasElement; ox: number; oy: number }

const tintCache = new WeakMap<HTMLCanvasElement, Map<string, HTMLCanvasElement>>();
/** Silhueta colorida (flash de dano, congelado, etc). */
export function tinted(c: HTMLCanvasElement, color: string, a = 1): HTMLCanvasElement {
  let m = tintCache.get(c); if (!m) tintCache.set(c, (m = new Map()));
  const k = color + a; let t = m.get(k);
  if (!t) {
    const [cv, g] = mk(c.width, c.height);
    g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = a; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
    m.set(k, (t = cv));
  }
  return t;
}

export interface DrawOpt { flip?: boolean; sx?: number; sy?: number; rot?: number; a?: number; tint?: string; tintA?: number; add?: boolean }
/** Desenha um sprite pela origem (pés), com posição sempre num pixel real da tela. */
export function spr(g: CanvasRenderingContext2D, s: Sprite, x: number, y: number, o: DrawOpt = {}) {
  const img = o.tint ? tinted(s.c, o.tint, o.tintA ?? 1) : s.c;
  x = rp(x); y = rp(y);
  const a0 = g.globalAlpha; if (o.a !== undefined) g.globalAlpha = a0 * o.a;
  if (o.add) g.globalCompositeOperation = 'lighter';
  const sx = o.sx ?? 1, sy = o.sy ?? 1;
  if (!o.rot && !o.flip && sx === 1 && sy === 1) g.drawImage(img, x - s.ox, y - s.oy);
  else if (!o.rot) {
    const w = rp(s.c.width * sx), h = rp(s.c.height * sy), ox = rp(s.ox * sx), oy = rp(s.oy * sy);
    if (o.flip) { g.save(); g.translate(x, y); g.scale(-1, 1); g.drawImage(img, -ox, -oy, w, h); g.restore(); }
    else g.drawImage(img, x - ox, y - oy, w, h);
  } else {
    g.save(); g.translate(x, y); g.rotate(o.rot); g.scale(o.flip ? -sx : sx, sy); g.drawImage(img, -s.ox, -s.oy); g.restore();
  }
  if (o.add) g.globalCompositeOperation = 'source-over';
  g.globalAlpha = a0;
}

const cache = new Map<string, Sprite>();
export function cached(key: string, make: () => Pix): Sprite {
  let s = cache.get(key); if (!s) cache.set(key, (s = make().sprite()));
  return s;
}
