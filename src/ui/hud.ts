import { app } from '../app.ts';
import { hint, input } from '../core/input.ts';
import { edgeL, edgeR, V } from '../core/view.ts';
import { FAMS, MUT, type Fam } from '../data/mutations.ts';
import { icon } from '../gfx/icons.ts';
import { prop } from '../gfx/props.ts';
import { C, css, mix, rgba } from '../gfx/pal.ts';
import { spr } from '../gfx/pix.ts';
import { text, tw } from '../gfx/text.ts';
import { DIRS } from '../game/dungeon.ts';
import type { Player } from '../game/player.ts';
import { xpNeed, type World } from '../game/world.ts';
import { card } from './modals.ts';
import { box, H, keycap, U, W, type G } from './kit.ts';

/** cor de cada tipo de sala no mapinha */
export const KC: Record<string, number> = { boss: 0xff4a4a, elite: 0xff8a3c, shop: 0xffd21c, chest: 0xc07af0, event: 0x4cd8ff, shrine: 0xe05af0, start: 0x7bc96b, combat: 0x5a7478 };
function bar(g: G, x: number, y: number, w: number, h: number, v: number, c: number, bg = 0x1c2438) { box(g, x - 1, y - 1, w + 2, h + 2, C.ink, 2); g.fillStyle = css(bg); g.fillRect(x, y, w, h); const n = Math.round(w * Math.max(0, Math.min(1, v))); if (n) { g.fillStyle = css(c); g.fillRect(x, y, n, h); g.fillStyle = css(mix(c, 0xffffff, 0.5)); g.fillRect(x, y, n, 1); g.fillStyle = css(mix(c, 0x100818, 0.35)); g.fillRect(x, y + h - 1, n, 1); } }
const lag = { boss: 1 };
export function drawHud(g: G, w: World) {
  const r = w.run, x0 = edgeL(); w.players.forEach((p, i) => plate(g, w, p, i));
  if (!w.camp && r) {
    // moedas e relógio
    const y = 52; spr(g, prop('gold', (w.t * 4) | 0), x0 + 14, y + 8); text(g, String(r.gold), x0 + 24, y, { c: C.yellow, out: C.ink }); if (r.larvae) { spr(g, prop('larva', (w.t * 4) | 0), x0 + 58, y + 9); text(g, String(r.larvae), x0 + 70, y, { c: 0x8fe0fa, out: C.ink }); }
    minimap(g, w); fams(g, w.players[0]);
    if (w.combo > 4) text(g, `${w.combo}x`, edgeR() - 12, 128, { al: 'r', f: 'big', c: w.combo > 24 ? C.flame : C.yellow, out: C.ink, a: Math.min(1, w.comboT) });
    const e = w.bossE; if (e && e.boss!.intro <= 0) { const v = Math.max(0, e.hp / e.mhp); lag.boss += (v - lag.boss) * 0.05; if (lag.boss < v) lag.boss = v; const bw = 300, x = (W - bw) / 2, y2 = H - 20; bar(g, x, y2, bw, 8, lag.boss, 0xffe0a0); bar(g, x, y2, Math.max(1, Math.round(bw * v)), 8, 1, e.inv && e.boss!.dying <= 0 ? 0x5affa0 : C.flame); for (const q of [1 / 3, 2 / 3]) { g.fillStyle = css(C.ink); g.fillRect(Math.round(x + bw * q), y2, 2, 8); } text(g, e.boss!.n, W / 2, y2 - 16, { al: 'c', f: 'big', c: C.cream, out: C.ink }); }
  }
  // na loja, a carta inteira da mutação: ninguém compra no escuro
  const a = w.near[0]; if (a?.k === 'ware' && a.item && MUT[a.item]) card(g, w.players[0], a.item, 60, 72, 128, 216, false, w.t);
  const b = w.banner; if (b.t > 0) { const a = Math.min(1, b.t * 2, (3.4 - b.t) * 3), y = 96; g.globalAlpha = Math.max(0, a); g.fillStyle = rgba(0x0a1216, 0.78); g.fillRect(-V.x, y - 10, W + V.x * 2, 44); text(g, b.a, W / 2 - (1 - a) * 40, y - 1, { al: 'c', f: 'big', c: C.cream, out: C.ink, sp: 2 }); text(g, b.b, W / 2 + (1 - a) * 40, y + 19, { al: 'c', c: C.lime }); g.globalAlpha = 1; }
}
function plate(g: G, w: World, p: Player, i: number) {
  const L = i === 0, two = w.players.length > 1, dx = edgeL() + (L ? 8 : 150), y = 6; void two; const per = 10;
  for (let k = 0; k < p.mhp; k++) { const x = dx + 6 + (k % per) * 12, yy = y + 12 + Math.floor(k / per) * 10, full = k < p.hp, low = p.hp <= 1 && full; spr(g, prop('heart', low ? (w.t * 8) | 0 : 0), x, yy, full ? {} : { tint: '#1c1428', tintA: 0.82 }); }
  const yy = y + 18 + (Math.ceil(p.mhp / per) - 1) * 10, full = p.papo >= 100; bar(g, dx, yy, 92, 6, p.supT > 0 ? p.supT / 4 : p.papo / 100, full || p.supT > 0 ? (Math.sin(w.t * 12) > 0 ? 0xffe45c : C.gold) : 0x68c04e); text(g, full ? p.def.sup : 'papo', dx + 4, yy - 1, { f: 'tiny', c: full ? C.wineD : 0xd8f0c0 }); if (full && L && input.device !== 'touch') keycap(g, hint('special'), dx + 104, yy + 3);
  const r = w.run; if (L && r && !w.camp) { bar(g, dx, yy + 9, 92, 3, r.xp / xpNeed(r.level), 0x4cb4ee); if (r.pend) text(g, `+${r.pend} mutação`, dx + 98, yy + 7, { f: 'tiny', c: C.lime, out: C.ink }); }
}
function minimap(g: G, w: World) {
  const F = w.run.F, c0 = w.run.cell, cw = 11, ch = 8; let x0 = 9, y0 = 9, x1 = -9, y1 = -9; for (const c of F.cells.values()) if (c.seen || c.st.known || w.run.runes.includes('mapa')) { x0 = Math.min(x0, c.x); y0 = Math.min(y0, c.y); x1 = Math.max(x1, c.x); y1 = Math.max(y1, c.y); }
  const mw = (x1 - x0 + 1) * (cw + 2) + 8, mh = (y1 - y0 + 1) * (ch + 2) + 8, X = Math.round(edgeR()) - mw - 6, Y = 6; g.globalAlpha = 0.72; box(g, X, Y, mw, mh, U.bg, 3); g.globalAlpha = 1;
  for (const c of F.cells.values()) { if (!c.seen && !c.st.known) continue; const x = X + 5 + (c.x - x0) * (cw + 2), y = Y + 5 + (c.y - y0) * (ch + 2), me = c === c0; g.fillStyle = css(me ? C.white : c.seen ? (c.kind === 'combat' ? 0x7a98a0 : mix(KC[c.kind], c.done ? 0x203040 : 0xffffff, c.done ? 0.35 : 0)) : 0x32444c); g.fillRect(x, y, cw, ch); if (c.seen) for (const d of c.doors) { const [a, b] = DIRS[d]; if (a > 0) g.fillRect(x + cw, y + 3, 2, 2); if (b > 0) g.fillRect(x + 4, y + ch, 2, 2); }
    if (KC[c.kind] && c.kind !== 'combat' && c.kind !== 'start') { g.fillStyle = css(me ? C.ink : c.seen ? C.ink : KC[c.kind]); g.fillRect(x + 4, y + 2, 3, 4); if (c.kind === 'boss') { g.fillRect(x + 3, y + 2, 5, 2); } } }
}
/** Linhagens ativas: um quadradinho por mutação da mesma cor, com marcas em 2 e 4. */
function fams(g: G, p: Player) { const x = Math.round(edgeL()) + 8; let y = 72; for (const f in FAMS) { const n = p.set(f as Fam); if (!n) continue; const c = FAMS[f as Fam].c; g.globalAlpha = n >= 2 ? 1 : 0.55; for (let i = 0; i < 4; i++) { g.fillStyle = css(C.ink); g.fillRect(x + i * 6 - 1, y - 1, 7, 7); g.fillStyle = css(i < n ? c : 0x2a3444); g.fillRect(x + i * 6, y, 5, 5); if (i < n) { g.fillStyle = css(mix(c, 0xffffff, 0.6)); g.fillRect(x + i * 6, y, 5, 1); } } if (n >= 2) text(g, FAMS[f as Fam].n, x + 28, y - 1, { f: 'tiny', c, out: C.ink }); g.globalAlpha = 1; y += 9; } }
export function toastDraw(g: G, t: { ic: string; a: string; b: string; t: number }) { const tch = input.device === 'touch', k = Math.min(1, t.t * 5, (4 - t.t) * 5), q = 1 - (1 - k) ** 3, w = Math.max(tw(t.a), tw(t.b)) + 46, mod = app.modals.length > 0, x = Math.round(mod ? edgeR() - 8 - w : tch ? (W - w) / 2 : edgeR() - 8 - w * q), y = mod ? Math.round(6 - (1 - q) * 50) : tch ? Math.round(46 - (1 - q) * 90) : H - 44; box(g, x - 1, y - 1, w + 2, 37, C.ink, 3); box(g, x, y, w, 32, C.cream, 3); box(g, x + 3, y + 3, 26, 26, U.card, 2); spr(g, icon(t.ic), x + 16, y + 16); text(g, t.a, x + 36, y + 7, { c: C.ink }); text(g, t.b, x + 36, y + 19, { c: 0x6a5a54 }); }
