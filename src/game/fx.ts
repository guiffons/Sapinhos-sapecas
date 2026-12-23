import { mk } from '../gfx/pix.ts';
import { css } from '../gfx/pal.ts';
import { text, type FontName } from '../gfx/text.ts';
import { S } from '../core/save.ts';

export interface Pt { x: number; y: number; z: number; vx: number; vy: number; vz: number; g: number; l: number; m: number; s: number; c: number; k: 0 | 1 | 2 | 3; dr: number }
interface Flo { x: number; y: number; vy: number; l: number; m: number; s: string; c: number; f: FontName; out: number; id?: number; v?: number }
interface Ring { x: number; y: number; r: number; r1: number; l: number; m: number; c: number; w: number; flat: boolean }
interface Arc { p: number[]; l: number; c: number }
interface Slash { x: number; y: number; a: number; r: number; arc: number; l: number; m: number; c: number; dir: number }
/** Partículas, números, anéis, raios e tremor. Limites fixos: nunca engasga por excesso de efeito. */
export class Fx {
  pts: Pt[] = []; flo: Flo[] = []; rings: Ring[] = []; arcs: Arc[] = []; slashes: Slash[] = [];
  trauma = 0; flash = 0; flashC = 0xffffff; stop = 0; kx = 0; ky = 0; vig = 0;
  p(o: Partial<Pt> & { x: number; y: number }) { if (this.pts.length > 700) return; const l = o.l ?? 0.5; this.pts.push({ z: 0, vx: 0, vy: 0, vz: 0, g: 0, l, m: l, s: 2, c: 0xffffff, k: 0, dr: 1, ...o } as Pt); }
  /** Estouro. k: 0 quadradinho no chão · 1 brilho · 2 fumaça · 3 gota */
  burst(x: number, y: number, n: number, c: number | number[], sp = 90, o: Partial<Pt> = {}) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = sp * (0.3 + Math.random() * 0.7); this.p({ x, y, z: 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, vz: 40 + Math.random() * 90, g: 320, l: 0.35 + Math.random() * 0.4, s: 1 + Math.random() * 2.4, c: Array.isArray(c) ? c[(Math.random() * c.length) | 0] : c, dr: 2, ...o }); }
  }
  puff(x: number, y: number, n = 5, c = 0xd8e4d0, sp = 30) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283; this.p({ x: x + Math.cos(a) * 4, y: y + Math.sin(a) * 2, z: 2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.5, vz: 12, l: 0.3 + Math.random() * 0.25, s: 3 + Math.random() * 3, c, k: 2, dr: 3 }); } }
  ring(x: number, y: number, r: number, c: number, l = 0.35, w = 3, flat = true) { this.rings.push({ x, y, r: r * 0.25, r1: r, l, m: l, c, w, flat }); }
  zap(x0: number, y0: number, x1: number, y1: number, c = 0xfff08c) { const p = [x0, y0], n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 12)); for (let i = 1; i < n; i++) p.push(x0 + ((x1 - x0) * i) / n + (Math.random() - 0.5) * 12, y0 + ((y1 - y0) * i) / n + (Math.random() - 0.5) * 12); p.push(x1, y1); this.arcs.push({ p, l: 0.16, c }); }
  slash(x: number, y: number, a: number, r: number, arc: number, c: number, dir = 1) { this.slashes.push({ x, y, a, r, arc, l: 0.17, m: 0.17, c, dir }); }
  /** Número de dano. Acertos seguidos no mesmo alvo somam num número só, em vez de empilhar. */
  num(x: number, y: number, v: number, crit = false, c = 0xffffff, id = 0) {
    if (!S.o.numbers) return; const o = id ? this.flo.find((q) => q.id === id && q.m - q.l < 0.22) : undefined;
    if (o) { o.v! += v; o.s = String(Math.max(1, Math.round(o.v!))); o.y = Math.min(o.y, y - 14); if (crit) { o.c = 0xffd21c; o.f = 'big'; o.l = o.m; } return; }
    if (this.flo.length > 40) return; this.flo.push({ x: x + (Math.random() - 0.5) * 12, y: y - 14, vy: -52, l: 0.7, m: 0.7, s: String(Math.max(1, Math.round(v))), c: crit ? 0xffd21c : c, f: crit ? 'big' : 'body', out: 0x1a1020, id, v });
  }
  say(x: number, y: number, s: string, c = 0xffffff, f: FontName = 'body', l = 1.1) { this.flo.push({ x, y, vy: -20, l, m: l, s, c, f, out: 0x1a1020 }); }
  shake(v: number) { this.trauma = Math.min(1, this.trauma + v * S.o.shake); }
  kick(a: number, v: number) { this.kx += Math.cos(a) * v * S.o.shake; this.ky += Math.sin(a) * v * S.o.shake; }
  hit(t: number) { this.stop = Math.max(this.stop, t); }
  pop(c: number, v: number) { if (S.o.flash) { this.flash = Math.max(this.flash, v); this.flashC = c; } }
  clear() { this.pts.length = this.flo.length = this.rings.length = this.arcs.length = this.slashes.length = 0; }
  update(dt: number) {
    this.trauma = Math.max(0, this.trauma - dt * 1.9); this.flash = Math.max(0, this.flash - dt * 3.4); this.kx *= Math.exp(-dt * 16); this.ky *= Math.exp(-dt * 16); this.vig = Math.max(0, this.vig - dt * 1.5);
    const P = this.pts; let j = 0;
    for (let i = 0; i < P.length; i++) { const p = P[i]; p.l -= dt; if (p.l <= 0) continue; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= p.g * dt; if (p.z < 0) { p.z = 0; p.vz *= -0.42; p.vx *= 0.6; p.vy *= 0.6; } const d = Math.exp(-p.dr * dt); p.vx *= d; p.vy *= d; P[j++] = p; } P.length = j;
    const upd = <T extends { l: number }>(a: T[], f?: (o: T) => void) => { let k = 0; for (const o of a) { o.l -= dt; if (o.l > 0) { f?.(o); a[k++] = o; } } a.length = k; };
    upd(this.flo, (o) => { o.y += o.vy * dt; o.vy *= Math.exp(-dt * 4); }); upd(this.rings, (o) => { o.r += (o.r1 - o.r) * (1 - Math.exp(-dt * 12)); }); upd(this.arcs); upd(this.slashes);
  }
  /** Camada iluminada (sofre a escuridão da sala). */
  drawLow(g: CanvasRenderingContext2D, x0: number, y0: number) {
    for (const p of this.pts) { if (p.k === 1) continue; const t = p.l / p.m, s = Math.max(1, Math.round(p.k === 2 ? p.s * (0.5 + t * 0.5) : p.s * Math.min(1, t * 2))); g.fillStyle = css(p.c); if (p.k === 2) g.globalAlpha = Math.min(1, t * 1.6) * 0.75; g.fillRect(Math.round(p.x - x0 - s / 2), Math.round(p.y - p.z - y0 - s / 2), s, p.k === 3 ? s + 1 : s); if (p.k === 2) g.globalAlpha = 1; }
  }
  drawHigh(g: CanvasRenderingContext2D, x0: number, y0: number) {
    g.globalCompositeOperation = 'lighter';
    for (const p of this.pts) if (p.k === 1) { const t = p.l / p.m, s = Math.max(1, Math.round(p.s * t)); g.globalAlpha = Math.min(1, t * 1.5); g.fillStyle = css(p.c); g.fillRect(Math.round(p.x - x0 - s / 2), Math.round(p.y - p.z - y0 - s / 2), s, s); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    for (const r of this.rings) pxRing(g, r.x - x0, r.y - y0, r.r, r.flat ? 0.6 : 1, r.c, Math.max(1, Math.round(r.w * (r.l / r.m))));
    for (const a of this.arcs) { for (const [w, c] of [[3, css(a.c)], [1, '#ffffff']] as const) for (let i = 2; i < a.p.length; i += 2) pxLine(g, a.p[i - 2] - x0, a.p[i - 1] - y0, a.p[i] - x0, a.p[i + 1] - y0, w, c); }
    for (const s of this.slashes) { const t = 1 - s.l / s.m, n = 26; for (let i = 0; i < n; i++) { const u = i / n; if (u > t * 1.7 || u < t * 1.7 - 0.9) continue; const an = s.a + (u - 0.5) * s.arc * s.dir, w = Math.max(1, Math.round(5 * Math.sin(u * 3.14) * (1 - t * 0.6))); g.fillStyle = css(i % 3 ? s.c : 0xffffff); g.fillRect(Math.round(s.x + Math.cos(an) * s.r - x0 - w / 2), Math.round(s.y + Math.sin(an) * s.r * 0.85 - y0 - w / 2), w, w); } }
  }
  drawText(g: CanvasRenderingContext2D, x0: number, y0: number) { for (const f of this.flo) { const t = 1 - f.l / f.m, pop = t < 0.12 ? -Math.round(3 * Math.sin((t / 0.12) * 3.14)) : 0; text(g, f.s, f.x - x0, f.y - y0 + pop, { al: 'c', c: f.c, f: f.f, out: f.out, a: Math.min(1, f.l * 4) }); } }
}
export function pxLine(g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, w: number, c: string) {
  g.fillStyle = c; const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), o = w >> 1;
  for (let i = 0; i <= n; i += w > 2 ? 1.5 : 1) g.fillRect(Math.round(x0 + ((x1 - x0) * i) / n) - o, Math.round(y0 + ((y1 - y0) * i) / n) - o, w, w);
}
export function pxRing(g: CanvasRenderingContext2D, x: number, y: number, r: number, sq: number, c: number, w: number, dash = 0) {
  g.fillStyle = css(c); const n = Math.max(12, Math.ceil(r * 5)); let lx = 1e9, ly = 0;
  for (let i = 0; i < n; i++) { if (dash && Math.floor((i / n) * dash) & 1) continue; const a = (i / n) * 6.2832, px = Math.round(x + Math.cos(a) * r), py = Math.round(y + Math.sin(a) * r * sq); if (px === lx && py === ly) continue; lx = px; ly = py; g.fillRect(px - (w >> 1), py - (w >> 1), w, w); }
}
const lights = new Map<number, HTMLCanvasElement>();
/** Luz radial em degraus (combina com pixel art). */
export function lightSprite(c: number): HTMLCanvasElement {
  let s = lights.get(c); if (s) return s; const N = 64, [cv, g] = mk(N, N), im = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const d = Math.hypot(x - 31.5, y - 31.5) / 32, v = Math.max(0, 1 - d), q = Math.ceil(v * v * 7) / 7, i = (y * N + x) * 4; im.data[i] = c >> 16; im.data[i + 1] = (c >> 8) & 255; im.data[i + 2] = c & 255; im.data[i + 3] = d < 1 ? q * 255 : 0; }
  g.putImageData(im, 0, 0); lights.set(c, (s = cv)); return s;
}
