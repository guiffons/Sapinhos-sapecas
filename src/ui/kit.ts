import { menu, mouse } from '../core/input.ts';
import { sfx } from '../core/audio.ts';
import { C, css, mix, rgba } from '../gfx/pal.ts';
import { lh, text, tw, wrap, type FontName } from '../gfx/text.ts';

export type G = CanvasRenderingContext2D;
export const W = 640, H = 360;
/** Retângulo com cantos "mastigados" em degraus. */
export function box(g: G, x: number, y: number, w: number, h: number, c: number, r = 3) { g.fillStyle = css(c); x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); g.fillRect(x + r, y, w - r * 2, h); g.fillRect(x, y + r, w, h - r * 2); if (r > 2) { g.fillRect(x + 1, y + 1, w - 2, h - 2); } else if (r === 2) g.fillRect(x + 1, y + 1, w - 2, h - 2); }
/** Painel do jogo: contorno escuro grosso, filete lima e fundo de brejo. */
export function panel(g: G, x: number, y: number, w: number, h: number, o: { c?: number; edge?: number; a?: number } = {}) {
  const e = o.edge ?? C.green, c = o.c ?? C.panel, a = g.globalAlpha; g.globalAlpha = a * (o.a ?? 1); box(g, x - 3, y - 2, w + 6, h + 7, 0x0a0c18, 5); box(g, x, y, w, h, e, 4); box(g, x, y + h - 3, w, 3, mix(e, 0x0a1020, 0.5), 1); box(g, x + 2, y + 2, w - 4, h - 5, mix(c, 0, 0.35), 3); box(g, x + 3, y + 3, w - 6, h - 7, c, 3); g.fillStyle = css(mix(c, 0xffffff, 0.07)); g.fillRect(x + 6, y + 3, w - 12, 1); g.globalAlpha = a;
}
export const dim = (g: G, a = 0.6) => { g.fillStyle = rgba(0x060a14, a); g.fillRect(0, 0, W, H); };
export function title(g: G, s: string, x: number, y: number, c: number = C.yellow, al: 'c' | 'l' = 'c') { text(g, s, x + (al === 'c' ? 0 : 0), y + 2, { f: 'big', al, c: C.wineD, out: C.wineD }); text(g, s, x, y, { f: 'big', al, c, out: C.wineD }); }
export function keycap(g: G, s: string, x: number, y: number) { const w = Math.max(11, tw(s, 'tiny') + 6); box(g, x - w / 2, y - 6, w, 12, C.ink, 2); box(g, x - w / 2 + 1, y - 5, w - 2, 8, C.cream, 1); g.fillStyle = css(0xb8a884); g.fillRect(Math.round(x - w / 2) + 2, Math.round(y) + 3, Math.round(w) - 4, 1); text(g, s, x + 0.5, y - 4, { f: 'tiny', al: 'c', c: C.ink }); return w; }
/** Linha de dicas de tecla, alinhada à direita ou ao centro. */
export function hints(g: G, L: [string, string][], y = 344, x = W / 2) { let w = 0; for (const [k, s] of L) w += Math.max(11, tw(k, 'tiny') + 6) + 5 + tw(s) + 14; x = Math.round(x - (w - 14) / 2); for (const [k, s] of L) { const kw = Math.max(11, tw(k, 'tiny') + 6); keycap(g, k, x + kw / 2, y + 4); text(g, s, x + kw + 5, y, { c: C.cream, out: C.ink }); x += kw + 5 + tw(s) + 14; } }

interface R { x: number; y: number; w: number; h: number }
/** Foco por posição: o direcional vai pro item mais próximo naquela direção; o mouse simplesmente aponta. */
export class Nav {
  sel = 0; its: R[] = []; prev: R[] = []; t = 0; lock = 0.12; off = false;
  begin(dt: number) {
    this.t += dt; this.lock -= dt; this.prev = this.its; this.its = []; const P = this.prev; if (this.off || !P.length) return; this.sel = Math.min(this.sel, P.length - 1);
    if (mouse.moved) { const i = P.findIndex((r) => inR(r)); if (i >= 0 && i !== this.sel) { this.sel = i; sfx('move'); } }
    const d = menu.up ? [0, -1] : menu.down ? [0, 1] : menu.left ? [-1, 0] : menu.right ? [1, 0] : null; if (!d || this.hold) { this.hold = false; return; } const c = P[this.sel], cx = c.x + c.w / 2, cy = c.y + c.h / 2; let b = -1, bs = 1e9;
    P.forEach((r, i) => { if (i === this.sel) return; const dx = r.x + r.w / 2 - cx, dy = r.y + r.h / 2 - cy, al = dx * d[0] + dy * d[1], off = Math.abs(dx * d[1]) + Math.abs(dy * d[0]); if (al < 3) return; const s = al + off * 2.4; if (s < bs) { bs = s; b = i; } });
    if (b < 0 && d[1]) { let e = -1e9; P.forEach((r, i) => { if (Math.abs(r.x + r.w / 2 - cx) > 60) return; const s = -r.y * d[1]; if (s > e) { e = s; b = i; } }); } // dá a volta
    if (b >= 0 && b !== this.sel) { this.sel = b; sfx('move'); }
  }
  hold = false;
  add(x: number, y: number, w: number, h: number): { i: number; hot: boolean; hit: boolean } { const i = this.its.length, r = { x, y, w, h }; this.its.push(r); if (this.off) return { i, hot: false, hit: false }; const hot = this.sel === i, click = mouse.click && inR(r); if (click) this.sel = i; const hit = this.lock <= 0 && (click || (hot && menu.ok)); return { i, hot, hit }; }
}
const inR = (r: R) => mouse.x >= r.x && mouse.x < r.x + r.w && mouse.y >= r.y && mouse.y < r.y + r.h;
export interface BtnOpt { c?: number; f?: FontName; dis?: boolean; sub?: string; al?: 'c' | 'l'; quiet?: boolean }
/** Botão da identidade visual: letra branca, cor quente, extrusão vinho. Devolve se foi acionado. */
export function button(g: G, n: Nav, x: number, y: number, w: number, h: number, s: string, o: BtnOpt = {}): boolean {
  const { hot, hit } = n.add(x, y, w, h), c = o.dis ? 0x4a5a60 : (o.c ?? C.flame), up = hot ? 2 + (Math.sin(n.t * 8) > 0 ? 1 : 0) : 0, Y = y - up, D = 4 + up;
  if (hot) box(g, x - 4, Y - 4, w + 8, h + D + 8, C.white, 5); box(g, x - 2, Y - 2, w + 4, h + D + 4, C.ink, 4); box(g, x, Y + D, w, h, mix(c, C.wineD, 0.7), 3); box(g, x, Y, w, h, c, 3); g.fillStyle = css(mix(c, 0xffffff, 0.4)); g.fillRect(x + 3, Y + 1, w - 6, 2); g.fillStyle = css(mix(c, C.wineD, 0.25)); g.fillRect(x + 2, Y + h - 3, w - 4, 3);
  const f = o.f ?? 'body', ty = Y + (h - (f === 'big' ? 11 : 7)) / 2 - (o.sub ? 5 : 0); text(g, s, o.al === 'l' ? x + 10 : x + w / 2, ty, { f, al: o.al ?? 'c', c: o.dis ? C.gray : C.white, out: mix(c, C.wineD, 0.8) }); if (o.sub) text(g, o.sub, o.al === 'l' ? x + 10 : x + w / 2, ty + (f === 'big' ? 15 : 11), { al: o.al ?? 'c', f: 'tiny', c: 0xffe8c0 });
  if (hit && o.dis) { sfx('nope'); return false; } if (hit && !o.quiet) sfx('ok'); return hit;
}
/** Texto datilografado: devolve as linhas já cortadas em n letras. */
export function typed(s: string, w: number, n: number, f: FontName = 'body'): { ls: string[]; done: boolean } { const ls = wrap(s, w, f), out: string[] = []; let k = n; for (const l of ls) { const len = l.replace(/\*/g, '').length; if (k >= len) { out.push(l); k -= len; continue; } let r = '', c = 0, op = false; for (const ch of l) { if (ch === '*') { op = !op; r += ch; continue; } if (c++ >= k) break; r += ch; } if (op) r += '*'; out.push(r); k = 0; break; } return { ls: out, done: out.length === ls.length && k >= 0 && n >= ls.join('').replace(/\*/g, '').length }; }
export const lines = (g: G, ls: string[], x: number, y: number, o: Parameters<typeof text>[4] = {}) => { ls.forEach((l, i) => text(g, l, x, y + i * lh(o.f), o)); return ls.length * lh(o.f); };
export const mmss = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
