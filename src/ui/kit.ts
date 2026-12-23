import { input, menu, mouse } from '../core/input.ts';
import { V } from '../core/view.ts';
import { sfx } from '../core/audio.ts';
import { frame } from '../gfx/brejo.ts';
import { C, css, rgba } from '../gfx/pal.ts';
import { lh, text, tw, wrap, type FontName } from '../gfx/text.ts';

export type G = CanvasRenderingContext2D;
export const W = 640, H = 360;
/** Retângulo com cantos "mastigados" em degraus. */
export function box(g: G, x: number, y: number, w: number, h: number, c: number, r = 3) { g.fillStyle = css(c); x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); g.fillRect(x + r, y, w - r * 2, h); g.fillRect(x, y + r, w, h - r * 2); if (r > 2) { g.fillRect(x + 1, y + 1, w - 2, h - 2); } else if (r === 2) g.fillRect(x + 1, y + 1, w - 2, h - 2); }
/** Cores da interface: tinta, musgo e creme. Cor forte só onde quer dizer alguma coisa. */
export const U = { bg: 0x0f1a20, card: 0x182a2e, line: 0x35504e, soft: 0x9ab4ac, tongue: 0xf4607c, tongueD: 0xb83458 } as const;
/** Pinta a tela inteira, inclusive as sobras de telas compridas. */
export const bg = (g: G, c: number, a = 1) => { g.fillStyle = rgba(c, a); g.fillRect(-V.x, 0, W + V.x * 2, H); };
/** Painel do jogo: moldura de madeira com musgo. Os pequenos ficam só com o fio de borda. */
export function panel(g: G, x: number, y: number, w: number, h: number, o: { c?: number; edge?: number; a?: number } = {}) { const a = g.globalAlpha; g.globalAlpha = a * (o.a ?? 1); x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); if (w > 90 && h > 40 && !o.edge) g.drawImage(frame(w - 4, h - 4, o.c ?? U.bg), x - 5, y - 5); else { box(g, x - 1, y - 1, w + 2, h + 5, C.ink, 4); box(g, x, y, w, h, o.edge ?? U.line, 3); box(g, x + 1, y + 1, w - 2, h - 2, o.c ?? U.bg, 3); } g.globalAlpha = a; }
/** Moldura de quem está selecionado. Desenhar antes do item. */
export const halo = (g: G, x: number, y: number, w: number, h: number) => { box(g, x - 4, y - 4, w + 8, h + 11, C.ink, 5); box(g, x - 3, y - 3, w + 6, h + 9, C.cream, 5); };
/** Linguinha grudada na ponta do item escolhido. */
export function lick(g: G, x: number, y: number, t: number) { const w = Math.round(Math.sin(t * 7) * 1.4), l = 12 + Math.round(Math.sin(t * 4)); g.fillStyle = css(C.ink); g.fillRect(x - l - 1, y - 2 + w, l + 2, 5); box(g, x - 4, y - 4, 10, 9, C.ink, 3); g.fillStyle = css(U.tongue); g.fillRect(x - l, y - 1 + w, l, 3); box(g, x - 3, y - 3, 8, 7, U.tongue, 2); g.fillStyle = css(0xffa4b4); g.fillRect(x - 1, y - 2, 3, 1); }
export const dim = (g: G, a = 0.6) => bg(g, 0x060a14, Math.min(0.94, a + 0.08));
export function title(g: G, s: string, x: number, y: number, c: number = C.cream, al: 'c' | 'l' = 'c') { text(g, s, x, y + 2, { f: 'big', al, c: C.ink, out: C.ink }); text(g, s, x, y, { f: 'big', al, c, out: C.ink }); }
export function keycap(g: G, s: string, x: number, y: number) { const w = Math.max(11, tw(s, 'tiny') + 6); box(g, x - w / 2, y - 6, w, 12, C.ink, 2); box(g, x - w / 2 + 1, y - 5, w - 2, 8, C.cream, 1); g.fillStyle = css(0xb8a884); g.fillRect(Math.round(x - w / 2) + 2, Math.round(y) + 3, Math.round(w) - 4, 1); text(g, s, x + 0.5, y - 4, { f: 'tiny', al: 'c', c: C.ink }); return w; }
/** Linha de dicas de tecla, alinhada à direita ou ao centro. */
export function hints(g: G, L: [string, string][], y = 344, x = W / 2) { if (input.device === 'touch') return; let w = 0; for (const [k, s] of L) w += Math.max(11, tw(k, 'tiny') + 6) + 5 + tw(s) + 14; x = Math.round(x - (w - 14) / 2); for (const [k, s] of L) { const kw = Math.max(11, tw(k, 'tiny') + 6); keycap(g, k, x + kw / 2, y + 4); text(g, s, x + kw + 5, y, { c: C.cream, out: C.ink }); x += kw + 5 + tw(s) + 14; } }

interface R { x: number; y: number; w: number; h: number }
/** Foco por posição: o direcional vai pro item mais próximo naquela direção; o mouse simplesmente aponta. */
export class Nav {
  sel = 0; its: R[] = []; prev: R[] = []; t = 0; lock = 0.12; off = false; /** item em que o dedo caiu (o mais perto ganha) */ tap = -1; /** há quanto tempo o foco está parado aqui */ st = 0; private ls = -1;
  begin(dt: number) {
    this.t += dt; this.lock -= dt; this.prev = this.its; this.its = []; const P = this.prev; this.st = this.ls === this.sel ? this.st + dt : 0; this.ls = this.sel; this.tap = -1; if (mouse.click && input.device === 'touch') { let bd = 9; P.forEach((r, i) => { const d = Math.max(r.x - mouse.x, mouse.x - r.x - r.w, r.y - mouse.y, mouse.y - r.y - r.h); if (d < bd) { bd = d; this.tap = i; } }); } if (this.off || !P.length) return; this.sel = Math.min(this.sel, P.length - 1);
    if (mouse.moved) { const i = P.findIndex((r) => inR(r)); if (i >= 0 && i !== this.sel) { this.sel = i; sfx('move'); } }
    const d = menu.up ? [0, -1] : menu.down ? [0, 1] : menu.left ? [-1, 0] : menu.right ? [1, 0] : null; if (!d || this.hold) { this.hold = false; return; } const c = P[this.sel], cx = c.x + c.w / 2, cy = c.y + c.h / 2; let b = -1, bs = 1e9;
    P.forEach((r, i) => { if (i === this.sel) return; const dx = r.x + r.w / 2 - cx, dy = r.y + r.h / 2 - cy, al = dx * d[0] + dy * d[1], off = Math.abs(dx * d[1]) + Math.abs(dy * d[0]); if (al < 3) return; const s = al + off * 2.4; if (s < bs) { bs = s; b = i; } });
    if (b < 0 && d[1]) { let e = -1e9; P.forEach((r, i) => { if (Math.abs(r.x + r.w / 2 - cx) > 60) return; const s = -r.y * d[1]; if (s > e) { e = s; b = i; } }); } // dá a volta
    if (b >= 0 && b !== this.sel) { this.sel = b; sfx('move'); }
  }
  hold = false;
  add(x: number, y: number, w: number, h: number): { i: number; hot: boolean; hit: boolean } { const i = this.its.length, r = { x, y, w, h }; this.its.push(r); if (this.off) return { i, hot: false, hit: false }; const hot = this.sel === i, click = mouse.click && (this.tap >= 0 ? this.tap === i : inR(r)); if (click) this.sel = i; const hit = this.lock <= 0 && (click || (hot && menu.ok)); return { i, hot, hit }; }
}
const inR = (r: R) => mouse.x >= r.x && mouse.x < r.x + r.w && mouse.y >= r.y && mouse.y < r.y + r.h;
export interface BtnOpt { c?: number; f?: FontName; dis?: boolean; sub?: string; al?: 'c' | 'l'; quiet?: boolean }
const DANGER = 0x8a2430;
/** Botão. Sem cor = ação principal (lima); com cor = secundário, sempre no mesmo tom; vinho = perigo. Selecionado vira creme com a língua grudada. Devolve se foi acionado. */
export function button(g: G, n: Nav, x: number, y: number, w: number, h: number, s: string, o: BtnOpt = {}): boolean {
  const { hot, hit } = n.add(x, y, w, h), bad = o.c === DANGER, main = !o.dis && (o.c === undefined || o.c === C.flame), pop = hot ? Math.max(0, 1 - n.st * 9) : 0, X = x + (hot ? 3 - Math.round(pop * 3) : 0), f = o.f ?? 'body';
  const fill = hot ? (o.dis ? 0x5a6a6c : C.cream) : main ? C.lime : U.card, ink = hot ? C.ink : o.dis ? 0x5a7074 : main ? C.ink : bad ? 0xff8a7a : C.cream;
  box(g, X - 1, y - 1, w + 2, h + 5, C.ink, 3); if (!hot && !main) box(g, X, y, w, h, bad ? 0x74303c : U.line, 2); box(g, hot || main ? X : X + 1, hot || main ? y : y + 1, hot || main ? w : w - 2, hot || main ? h : h - 2, fill, 2); if (main && !hot) { g.fillStyle = css(0x7ab43c); g.fillRect(X + 2, y + h - 2, w - 4, 2); }
  const ty = y + (h - (f === 'big' ? 11 : 7)) / 2 - (o.sub ? 5 : 0), tx = o.al === 'l' ? X + 10 : X + w / 2; text(g, s, tx, ty, { f, al: o.al ?? 'c', c: ink }); if (o.sub) text(g, o.sub, tx, ty + (f === 'big' ? 15 : 11), { al: o.al ?? 'c', f: 'tiny', c: hot ? 0x5a4a50 : main ? 0x2c5a34 : U.soft });
  if (hot && !o.dis) lick(g, X, y + h / 2, n.t); if (hit && o.dis) { sfx('nope'); return false; } if (hit && !o.quiet) sfx('ok'); return hit;
}
/** Texto datilografado: devolve as linhas já cortadas em n letras. */
export function typed(s: string, w: number, n: number, f: FontName = 'body'): { ls: string[]; done: boolean } { const ls = wrap(s, w, f), out: string[] = []; let k = n; for (const l of ls) { const len = l.replace(/\*/g, '').length; if (k >= len) { out.push(l); k -= len; continue; } let r = '', c = 0, op = false; for (const ch of l) { if (ch === '*') { op = !op; r += ch; continue; } if (c++ >= k) break; r += ch; } if (op) r += '*'; out.push(r); k = 0; break; } return { ls: out, done: out.length === ls.length && k >= 0 && n >= ls.join('').replace(/\*/g, '').length }; }
export const lines = (g: G, ls: string[], x: number, y: number, o: Parameters<typeof text>[4] = {}) => { ls.forEach((l, i) => text(g, l, x, y + i * lh(o.f), o)); return ls.length * lh(o.f); };
export const mmss = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
