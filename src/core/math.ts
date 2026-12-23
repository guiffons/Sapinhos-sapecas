export const TAU = Math.PI * 2;
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const hyp = Math.hypot;
export const damp = (a: number, b: number, k: number, dt: number) => lerp(a, b, 1 - Math.exp(-k * dt));
export const angDiff = (a: number, b: number) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export const easeOut = (t: number) => 1 - (1 - t) ** 3;
export const easeBack = (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
/** Distância de ponto a segmento. */
export function segDist(px: number, py: number, x0: number, y0: number, x1: number, y1: number) {
  const dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy || 1, t = clamp(((px - x0) * dx + (py - y0) * dy) / l, 0, 1);
  return hyp(px - x0 - dx * t, py - y0 - dy * t);
}
/** Gerador com semente: mesma semente, mesma masmorra (Desafio Diário). */
export class Rng {
  s: number;
  constructor(seed: number) { this.s = (seed >>> 0) || 1; }
  n(): number { this.s = (this.s + 0x6d2b79f5) >>> 0; let t = this.s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  r(a: number, b: number) { return a + (b - a) * this.n(); }
  i(a: number, b: number) { return Math.floor(this.r(a, b + 1)); }
  ch(p: number) { return this.n() < p; }
  pick<T>(a: readonly T[]): T { return a[Math.floor(this.n() * a.length)]; }
  shuf<T>(a: T[]): T[] { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.n() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  weighted<T>(a: readonly T[], w: (t: T) => number): T { let s = 0; for (const x of a) s += w(x); let r = this.n() * s; for (const x of a) { r -= w(x); if (r <= 0) return x; } return a[a.length - 1]; }
}
export const hash2 = (x: number, y: number, s = 0) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 2246822519); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise(x: number, y: number, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), a = x - xi, b = y - yi, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
  return lerp(lerp(hash2(xi, yi, s), hash2(xi + 1, yi, s), u), lerp(hash2(xi, yi + 1, s), hash2(xi + 1, yi + 1, s), u), v);
}
