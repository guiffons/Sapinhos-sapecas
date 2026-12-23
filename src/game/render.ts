import { clamp, hyp, TAU } from '../core/math.ts';
import { S } from '../core/save.ts';
import { mouse, input, hint } from '../core/input.ts';
import { frog } from '../gfx/frogs.ts';
import { mob, boss } from '../gfx/mobs.ts';
import { prop } from '../gfx/props.ts';
import { icon } from '../gfx/icons.ts';
import { C, css, mix, rgba } from '../gfx/pal.ts';
import { mk, spr, cached, Pix, type Sprite } from '../gfx/pix.ts';
import { text, tw } from '../gfx/text.ts';
import { Tile } from '../gfx/tiles.ts';
import { keycap } from '../ui/kit.ts';
import { CHAMP, type Enemy } from './enemy.ts';
import { lightSprite, pxLine, pxRing } from './fx.ts';
import { VH, VW, type World } from './world.ts';
import type { RoomData } from './dungeon.ts';
import type { Player } from './player.ts';

type G = CanvasRenderingContext2D;
const [LC, L] = mk(VW / 2, VH / 2);
/** Bolinha de pixel art com contorno, brilho e miolo. */
const orb = (r: number, c: number, core: number, out: number = C.ink): Sprite => { r = Math.max(2, Math.round(r)); return cached(`orb${r}|${c}|${core}|${out}`, () => { const n = r * 2 + 7, P = new Pix(n, n, r + 3, r + 3); P.ell(0, 0, r, r, c); if (r > 3) P.ell(0, 0, r * 0.62, r * 0.62, mix(c, core, 0.55)); P.ell(-r * 0.2, -r * 0.25, Math.max(1, r * 0.4), Math.max(1, r * 0.4), core); return P.outline(out); }); };
const blob = (r: number, c: number, d: number, hi: number): Sprite => { r = Math.round(r / 2) * 2; return cached(`blob${r}|${c}`, () => { const n = r * 2 + 6, P = new Pix(n, n, r + 3, r + 3); P.ell(0, 0, r, r * 0.66, d); P.ell(0, -1, r - 1.6, r * 0.66 - 1.6, c); for (let i = 0; i < 5; i++) { const a = i * 1.9; P.ell(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.32, 1.4, 1, hi); } return P; }); };
const shades = new Map<number, HTMLCanvasElement>();
function shadow(g: G, x: number, y: number, r: number, a = 0.34) { r = Math.max(2, Math.round(r)); let s = shades.get(r); if (!s) { const h = Math.max(2, Math.round(r * 0.42)), [c, q] = mk(r * 2 + 1, h * 2 + 1); q.fillStyle = '#04060c'; for (let i = -h; i <= h; i++) { const w = Math.round(r * Math.sqrt(1 - (i / (h + 0.4)) ** 2)); q.fillRect(r - w, h + i, w * 2 + 1, 1); } shades.set(r, (s = c)); } const o = g.globalAlpha; g.globalAlpha = a; g.drawImage(s, Math.round(x) - r, Math.round(y) - (s.height >> 1)); g.globalAlpha = o; }
function light(x: number, y: number, r: number, c: number, a = 1) { if (x < -r || y < -r || x > VW + r || y > VH + r || a <= 0) return; L.globalAlpha = Math.min(1, a); L.drawImage(lightSprite(c), (x - r) / 2, (y - r) / 2, r, r); }
const spikes = new WeakMap<RoomData, [number, number][]>();
const EC = [[0xff4a6a, 0xffffff], [0xc060ff, 0xfff0ff], [0xb8804c, 0xffe0a8], [0xff4a6a, 0xffffff], [0xffb81c, 0xfffce0], [0x30a8ff, 0xf0ffff], [0xf4f0b0, 0xffffff]];
const KC: Record<string, number> = { boss: 0xff5a5a, elite: 0xff8a3c, shop: 0xffd21c, chest: 0xc07af0, event: 0x4cd8ff, shrine: 0xe05af0 };

export function drawWorld(g: G, w: World) {
  const f = w.fx, tr = f.trauma * f.trauma, x0 = Math.round(w.cx + f.kx + (tr ? Math.sin(w.t * 83) * tr * 9 : 0)), y0 = Math.round(w.cy + f.ky + (tr ? Math.cos(w.t * 71) * tr * 9 : 0)), t = w.t, R = w.room, b = R.b, on = (x: number, y: number, m = 60) => x > x0 - m && x < x0 + VW + m && y > y0 - m && y < y0 + VH + m + 40;
  g.fillStyle = css(b.top[0]); g.fillRect(0, 0, VW, VH); g.drawImage(w.art.c, -x0, -y0);
  g.fillStyle = css(b.liq[3]); for (const q of w.art.glints) { if (!on(q.x, q.y, 8)) continue; const s = Math.sin(t * 1.6 + q.k * 6.28); if (s > 0.1) { const n = Math.round(s * 5); g.globalAlpha = s * 0.6; g.fillRect(q.x - x0 - (n >> 1), q.y - y0, n, 1); } } g.globalAlpha = 1;
  let sp = spikes.get(R); if (!sp) { sp = []; for (let i = 0; i < R.g.length; i++) if (R.g[i] === Tile.Spike) sp.push([(i % R.gw) * 16 + 8, Math.floor(i / R.gw) * 16 + 11]); spikes.set(R, sp); }
  const sv = w.spikeT > 0.62 ? 2 : w.spikeT > 0.48 ? 1 : 0; for (const [x, y] of sp) if (on(x, y)) spr(g, prop('spike', 0, sv), x - x0, y - y0);
  // poças
  for (const q of w.pools) { if (!on(q.x, q.y)) continue; const k = Math.min(1, q.l * 2, (q.m - q.l) * 6 + 0.3), x = q.x - x0, y = q.y - y0; if (q.k === 'fire') { const s = q.r * k; for (let i = 0; i < 4; i++) { const a = i * 1.7 + q.x, h = 3 + ((t * 9 + i * 1.3) % 1) * 5; g.fillStyle = css(i & 1 ? 0xffd21c : 0xff7a1c); g.fillRect(Math.round(x + Math.cos(a) * s * 0.6) - 1, Math.round(y + Math.sin(a) * s * 0.4 - h), 3, Math.round(h)); } } else if (q.k === 'web') spr(g, prop('web'), x, y, { a: k * 0.9 }); else { const h = q.k === 'honey'; spr(g, blob(q.r * k, h ? 0xf0a01c : 0x84c82c, h ? 0xa8601c : 0x2e6e34, h ? 0xffe88c : 0xe4ff8c), x, y, { a: 0.85 }); if (!h && Math.random() < 0.05) f.p({ x: q.x + (Math.random() - 0.5) * q.r, y: q.y, vz: 14, l: 0.4, s: 2, c: 0xd4f860 }); } }
  for (const q of w.tele) if (!q.line) drawTele(g, q.x - x0, q.y - y0, q);
  // tudo que tem altura, ordenado pela base
  const Q: [number, () => void][] = [], add = (y: number, fn: () => void) => Q.push([y, fn]);
  for (const q of R.torches) if (on(q.x, q.y)) add(q.y, () => spr(g, prop('torch', (t * 8 + q.x) | 0), q.x - x0, q.y - y0));
  for (const q of R.props) if (on(q.x, q.y)) add(q.y, () => { shadow(g, q.x - x0, q.y - y0, 11); spr(g, prop(q.k, (t * 4) | 0, q.v), q.x - x0 + (q.sh > 0 ? Math.sin(t * 60) * q.sh * 2 : 0), q.y - y0); });
  for (const d of R.doors) { const open = w.clear && d.to; if (!d.to && w.camp) continue; if (!open) { if (d.d === 'N' || d.d === 'S') add(d.y + (d.d === 'N' ? 0 : 6), () => spr(g, prop('gate', 0, b.id === 9 ? 0 : b.id), d.x - x0, d.y - y0)); else add(d.y + 20, () => { for (let i = -1; i <= 1; i++) spr(g, prop('gate', 0, b.id), d.x - x0, d.y - y0 + i * 14, { sx: 0.36 }); }); } }
  for (const i of w.items) if (on(i.x, i.y)) add(i.y, () => { const h = i.z + (i.t > 0.6 ? 1 + Math.sin(i.t * 5) * 1.5 : 0); shadow(g, i.x - x0, i.y - y0, 4); spr(g, prop(i.k, (t * 10 + i.x) | 0), i.x - x0, i.y - h - y0); });
  for (const a of w.acts) { if (a.hidden || !on(a.x, a.y, 90)) continue; add(a.y, () => drawActor(g, w, a, x0, y0)); }
  for (const a of w.allies) if (on(a.x, a.y)) add(a.y, () => { const x = a.x - x0, y = a.y - y0; shadow(g, x, y, 5); if (a.k === 'clone') { const p = a.p; spr(g, frog(p.frog, { ...p.pose(), eyes: 0 }), x, y, { flip: p.dir < 0, a: 0.8, tint: '#4ca85a', tintA: 0.6 }); } else spr(g, mob(a.k === 'tad' ? 'tad' : 'mush', (a.t * 8) | 0, a.fl > 0 ? 1 : 0), x, y - (a.k === 'tad' ? 6 + Math.sin(a.t * 5) * 2 : 0), { a: a.tmp && a.l < 1.5 && Math.sin(a.t * 30) > 0 ? 0.4 : 1 }); });
  for (const e of w.en) { if (e.boss) { bossQ(g, w, e, x0, y0, add); continue; } if (on(e.x, e.y)) add(e.y, () => drawEnemy(g, w, e, x0, y0)); }
  for (const p of w.players) add(p.y, () => drawPlayer(g, w, p, x0, y0));
  for (const s of w.shots) if (on(s.x, s.y)) add(s.y + 2, () => { const x = s.x - x0, y = s.y - y0; shadow(g, x, y, s.r * 0.8, 0.25);
    if (s.k === 'bomba') spr(g, orb(s.r, 0x84b83c, 0xecffa8), x, y - s.z); else if (s.k === 'girino') spr(g, mob('tad', (s.t * 14) | 0), x, y - s.z + 5, { flip: s.vx < 0 });
    else if (s.k === 'onda') { pxRing(g, x, y - s.z, s.r, 0.9, 0xd878f8, 3); pxRing(g, x, y - s.z, s.r * 0.55, 0.9, 0xffe0ff, 2); } else if (s.k === 'bolha') { spr(g, orb(s.r, 0x4cb4ee, 0xf0ffff, 0x24488e), x, y - s.z, { a: 0.9 }); }
    else if (s.k === 'lua') spr(g, orb(s.r, 0xf6bc28, 0xffffd0), x, y - s.z); else if (s.k === 'cuspe') { const v = hyp(s.vx, s.vy) || 1; for (let i = 2; i > 0; i--) spr(g, orb(s.r * (1 - i * 0.26), 0x68a02c, 0xb8ea5a), x - (s.vx / v) * i * s.r * 1.1, y - s.z - (s.vy / v) * i * s.r * 1.1); spr(g, orb(s.r, 0x9ae03c, 0xfcffc8), x, y - s.z); } else spr(g, orb(s.r, s.c, 0xffffff), x, y - s.z); });
  Q.sort((a, c) => a[0] - c[0]); for (const q of Q) q[1]();
  f.drawLow(g, x0, y0);
  lighting(g, w, x0, y0);
  // por cima da luz: tudo que o jogador precisa enxergar
  for (const q of w.tele) if (q.line) drawTele(g, q.x - x0, q.y - y0, q);
  for (const q of w.eb) { if (!on(q.x, q.y, 12)) continue; const [c, k] = EC[q.k] ?? EC[0]; spr(g, orb(q.r + 0.6 + (Math.sin(q.t * 18) > 0 ? 0.5 : 0), c, k, 0x3a0c28), q.x - x0, q.y - q.z - y0); }
  f.drawHigh(g, x0, y0);
  for (const d of R.doors) if (d.to && w.clear) { const k = d.to.kind, x = d.x - x0, y = d.y - y0; if (KC[k] && !d.to.done) { const by = Math.sin(t * 3) * 2; spr(g, icon(k), clamp(x + (d.d === 'E' ? -22 : d.d === 'W' ? 22 : 0), 14, VW - 14), clamp(y + (d.d === 'N' ? 22 : d.d === 'S' ? -34 : -22) + by, 14, VH - 14)); } else { const q = (t * 2) % 1, [dx, dy] = d.d === 'N' ? [0, -1] : d.d === 'S' ? [0, 1] : d.d === 'W' ? [-1, 0] : [1, 0]; if (!d.to.done) { g.globalAlpha = 1 - q; g.fillStyle = css(C.cream); for (let i = -3; i <= 3; i++) g.fillRect(Math.round(x - dx * (16 - q * 8 + Math.abs(i)) + dy * i), Math.round(y - dy * (16 - q * 8 + Math.abs(i)) + dx * i), 2, 2); g.globalAlpha = 1; } } }
  f.drawText(g, x0, y0);
  w.near.forEach((a, i) => { if (!a || !w.players[i]) return; const s = a.label(); if (!s) return; const x = clamp(a.x - x0, 60, VW - 60), y = Math.max(16, a.y - y0 - (a.k === 'ware' ? 34 : a.k === 'well' ? 70 : a.k === 'chest' ? 38 : 58)), wd = tw(s) + 26; g.fillStyle = rgba(C.night, 0.86); g.fillRect(Math.round(x - wd / 2), Math.round(y - 4), wd, 16); keycap(g, i || input.device === 'pad' ? 'X' : hint('interact'), Math.round(x - wd / 2) + 10, y + 4); text(g, s, x + 10, y, { al: 'c', c: C.cream }); });
  if (f.vig > 0 || w.players.some((p) => !p.dead && p.hp <= 1 && !w.camp)) vignette(g, 0xe02030, Math.max(f.vig * 0.7, 0.22 + Math.sin(t * 5) * 0.1));
  if (f.flash > 0) { g.globalAlpha = f.flash * 0.6; g.fillStyle = css(f.flashC); g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; }
}
function drawTele(g: G, x: number, y: number, q: World['tele'][number]) {
  const k = 1 - q.l / q.m;
  if (q.line) { const [a, len, st] = q.line, X = x + Math.cos(a) * len, Y = y + Math.sin(a) * len; if (st === 2) { const u = q.l / q.m; pxLine(g, x, y, X, Y, Math.max(2, Math.round(q.r * 2 * u)), css(q.c)); pxLine(g, x, y, X, Y, Math.max(1, Math.round(q.r * u)), '#ffffff'); } else if (st === 1) { g.globalAlpha = 0.35 + k * 0.5; if (Math.sin(q.l * 40) > -0.3) pxLine(g, x, y, X, Y, k > 0.7 ? 2 : 1, css(q.c)); g.globalAlpha = 1; } else { g.globalAlpha = 0.16 + k * 0.16; pxLine(g, x, y, X, Y, q.r * 2, css(q.c)); g.globalAlpha = 1; } return; }
  g.globalAlpha = 0.16 + k * 0.2; const r = q.r * k; g.fillStyle = css(q.c); for (let i = -Math.round(r * 0.85); i <= r * 0.85; i++) { const h = Math.round(r * Math.sqrt(Math.max(0, 1 - (i / (r * 0.85 + 0.5)) ** 2))); g.fillRect(Math.round(x) - h, Math.round(y) + i, h * 2, 1); } g.globalAlpha = 1; pxRing(g, x, y, q.r, 0.85, Math.sin(q.l * 34) > 0 ? 0xffffff : q.c, 2, 16);
}
export function drawActor(g: G, w: World, a: World['acts'][number], x0: number, y0: number) {
  const x = a.x - x0, y = a.y - y0, t = w.t, f = (a.t * 5) | 0, near = w.near.includes(a);
  if (a.k === 'npc' || a.k === 'frog') { shadow(g, x, y, 11); const i = a.npc!, lock = a.v === 1, bl = (a.t * 0.4 + i * 0.37) % 1 < 0.05; const s = frog(i, { throat: Math.sin(a.t * 2 + i * 2) > 0.7 ? 2 : 0, blink: bl ? 1 : 0, sq: Math.sin(a.t * 3 + i) > 0.4 ? 1 : 0 }); if (near && !lock) outlineSpr(g, s, x, y, 0xffffff, w.players[0].x < a.x); spr(g, s, x, y, { flip: w.players[0] && w.players[0].x < a.x, tint: lock ? '#141c30' : undefined, tintA: 0.88 }); if (lock) text(g, '?', x, y - 22, { al: 'c', f: 'big', c: C.gray, out: C.ink }); return; }
  if (a.k === 'ware') { const by = Math.sin(a.t * 3 + a.x) * 2; shadow(g, x, y + 8, 8); if (near) pxRing(g, x, y - 4 + by, 16, 1, 0xffffff, 1, 12); spr(g, icon(a.item!), x, y - 6 + by); const ok = w.run.gold >= a.price!; text(g, String(a.price), x + 5, y + 13, { al: 'c', c: ok ? C.yellow : 0xff7a7a, out: C.ink }); spr(g, prop('gold', 0), x - 7, y + 19); return; }
  if (a.k === 'moon') { spr(g, prop('moon'), x, y + Math.sin(t) * 2, { a: 0.75 + Math.sin(t * 1.3) * 0.1 }); return; }
  shadow(g, x, y, a.k === 'well' || a.k === 'hole' ? 0 : 14); const s = prop(a.k, f, a.v); if (near && a.r) outlineSpr(g, s, x, y, 0xffffff); spr(g, s, x, y);
}
function outlineSpr(g: G, s: Sprite, x: number, y: number, c: number, flip = false, o: { sx?: number; sy?: number } = {}) { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) spr(g, s, x + a, y + b, { tint: css(c), flip, ...o }); }
function drawEnemy(g: G, w: World, e: Enemy, x0: number, y0: number) {
  const x = e.x - x0, y = e.y - y0; if (e.spawn > 0) { const k = clamp(1 - e.spawn / 0.75, 0, 1); shadow(g, x, y, e.r * k + 2, 0.5); if (Math.sin(e.spawn * 30) > 0) pxRing(g, x, y, e.r + 3, 0.5, C.red, 1, 10); return; }
  shadow(g, x, y, e.r * (1 - Math.min(0.4, e.z / 60))); const q = e.sq * 0.055, sx = (1 + q) * (e.champ ? 1.15 : 1), sy = (1 - q) * (e.champ ? 1.15 : 1), s = e.k === 'dummy' ? prop('dummy') : mob(e.k, (e.t * 8) | 0, e.a), o = { flip: e.dir < 0, sx: Math.round(sx * 16) / 16, sy: Math.round(sy * 16) / 16 }, Y = y - e.z; let shX = 0; if (e.stun > 0) shX = Math.sin(e.t * 50); const p = w.players[0];
  const eat = e.k !== 'dummy' && !e.inv && p && !p.dead && (e.hp / e.mhp <= p.st.swallow) && !e.grab && e.hp < e.mhp; if (e.champ) outlineSpr(g, s, x, Y, parseInt(CHAMP[e.champ].c.slice(1), 16), o.flip, o); else if (eat && Math.sin(w.t * 14) > -0.2) outlineSpr(g, s, x, Y, 0xff7ab0, o.flip, o);
  spr(g, s, x + shX, Y, o); if (e.fl > 0) spr(g, s, x + shX, Y, { ...o, tint: '#ffffff', a: 0.85 }); else if (e.hyp > 0) spr(g, s, x, Y, { ...o, tint: '#d070ff', a: 0.4 }); else if (e.poi > 0) spr(g, s, x, Y, { ...o, tint: '#a8f040', a: 0.32 }); else if (e.slow > 0) spr(g, s, x, Y, { ...o, tint: '#40b0ff', a: 0.3 });
  if (e.hp < e.mhp && e.k !== 'dummy') { const W = e.champ ? 24 : 16, h = Math.round(Y - s.oy - 3); g.fillStyle = css(C.ink); g.fillRect(Math.round(x - W / 2) - 1, h - 1, W + 2, 4); g.fillStyle = css(eat ? 0xff7ab0 : 0xff5a4a); g.fillRect(Math.round(x - W / 2), h, Math.max(1, Math.round((W * e.hp) / e.mhp)), 2); }
  if (e.champ) text(g, CHAMP[e.champ].n, x, Y - s.oy - 14, { al: 'c', f: 'tiny', c: parseInt(CHAMP[e.champ].c.slice(1), 16), out: C.ink });
}
function bossQ(g: G, w: World, e: Enemy, x0: number, y0: number, add: (y: number, f: () => void) => void) {
  const b = e.boss!; if (b.hide) return; const fl = e.fl > 0 || (b.dying > 0 && Math.sin(w.t * 50) > 0.3), f = (e.t * (b.k === 'B1' ? 14 : 5)) | 0;
  if (b.seg) for (let i = b.seg.length - 1; i >= 0; i--) { const s = b.seg[i], q = 1 - i * 0.055; add(s.y - 2, () => { shadow(g, s.x - x0, s.y - y0, 14 * q); const S2 = boss('B2s', (i + f) & 3, i % 3); spr(g, S2, s.x - x0, s.y - y0, { sx: q, sy: q }); if (fl) spr(g, S2, s.x - x0, s.y - y0, { sx: q, sy: q, tint: '#ffffff', a: b.dying > 0 ? 0.6 : 0.2 }); }); }
  add(e.y + 1, () => { const x = e.x - x0, y = e.y - y0; shadow(g, x, y, e.r * 1.2 * (1 - Math.min(0.6, e.z / 200))); const s = boss(b.k, f, e.a), q = clamp(e.sq, -4, 4) * 0.045 + Math.sin(e.t * 2.4) * 0.018, p = w.target(e.x, e.y), o = { flip: !!p && p.x < e.x, sx: Math.round((1 + q) * 32) / 32, sy: Math.round((1 - q) * 32) / 32 }; if (e.inv && b.dying <= 0) outlineSpr(g, s, x, y - e.z, 0x5affa0, o.flip, o); spr(g, s, x, y - e.z, o); if (fl) spr(g, s, x, y - e.z, { ...o, tint: '#ffffff', a: b.dying > 0 ? 0.7 : 0.22 }); else if (e.poi > 0) spr(g, s, x, y - e.z, { ...o, tint: '#a8f040', a: 0.22 }); if (e.stun > 0) for (let i = 0; i < 3; i++) spr(g, icon('star', 0.5), x + Math.cos(w.t * 5 + i * 2.1) * 22, y - s.oy - 2 + Math.sin(w.t * 5 + i * 2.1) * 6); });
}
export function drawPlayer(g: G, w: World, p: Player, x0: number, y0: number) {
  const x = Math.round(p.x) - x0, y = Math.round(p.y) - y0, z = Math.round(p.z), P = p.pose(), hat = p.idx === 0 ? S.hat : ''; if (p.dead) { const s = frog(p.frog, { eyes: 3, sq: 3 }, { hat }); shadow(g, x, y, 10); spr(g, s, x, y - Math.max(0, Math.sin(Math.min(1, p.deadT * 2) * Math.PI) * 26), { rot: Math.min(1, p.deadT * 2) * Math.PI }); return; }
  shadow(g, x, y, 10 - Math.min(4, z / 14)); if (w.players.length > 1) pxRing(g, x, y, 13, 0.5, p.idx ? 0x4cd8ff : 0xffd21c, 1);
  const s = frog(p.frog, P, { hat, parts: p.parts }), o = { flip: p.dir < 0 }, back = Math.sin(p.aim) < -0.62; if (back) drawTongue(g, p, x, y - z);
  const blink = p.inv > 0 && p.inv < 50 && p.fl <= 0 && !p.frozen && Math.sin(w.t * 40) > 0.2 && p.dmgN > 0;
  if (!blink) { if (p.swim && z < 4) { const cut = s.oy - 5, X = x - (o.flip ? s.c.width - s.ox : s.ox); g.save(); if (o.flip) { g.translate(x, 0); g.scale(-1, 1); g.drawImage(s.c, 0, 0, s.c.width, cut, -s.ox, y - cut + 2, s.c.width, cut); } else g.drawImage(s.c, 0, 0, s.c.width, cut, X, y - cut + 2, s.c.width, cut); g.restore(); pxRing(g, x, y + 2, 11 + Math.sin(w.t * 6), 0.4, w.room.b.liq[3], 1); } else { spr(g, s, x, y - z, o); if (p.fl > 0) spr(g, s, x, y - z, { ...o, tint: '#ffffff' }); else if (p.buff > 0 || p.supT > 0) spr(g, s, x, y - z, { ...o, tint: '#ffd21c', a: 0.2 + Math.sin(w.t * 20) * 0.12 }); } }
  if (!back) drawTongue(g, p, x, y - z);
  if (p.sh > 0) { pxRing(g, x, y - 10 - z, 19 + Math.sin(w.t * 4), 0.95, 0x9ad4e8, 1); if (p.sh > 1) pxRing(g, x, y - 10 - z, 22, 0.95, 0x6cb0ff, 1, 14); g.fillStyle = '#ffffff'; g.fillRect(x - 11, y - 22 - z, 3, 2); }
  if (p.foam > 0) { const r = 46 + Math.sin(w.t * 8) * 2; g.globalAlpha = 0.24; g.fillStyle = '#7ad4fa'; for (let i = -r; i <= r; i++) { const h = Math.round(Math.sqrt(Math.max(0, r * r - i * i))); g.fillRect(x - h, Math.round(y - 8 + i), h * 2, 1); } g.globalAlpha = 1; pxRing(g, x, y - 8, r, 1, 0xdcfaff, 2); g.fillStyle = '#fff'; g.fillRect(x - 26, y - 36, 9, 4); }
  if (p.supT > 0 && p.frog === 6) spr(g, prop('moon'), x + Math.cos(p.sup * 5) * 58, y - 8 + Math.sin(p.sup * 5) * 46);
  if (p.fly && p.lv('asas') === 0) for (let i = 0; i < 3; i++) { const a = w.t * 2 + i * 2.1; g.fillStyle = css(0xd878f8); g.fillRect(Math.round(x + Math.cos(a) * 12), Math.round(y + Math.sin(a) * 5), 2, 1); }
  if (p.jch > 1) for (let i = 0; i < p.jch; i++) { g.fillStyle = css(C.ink); g.fillRect(x - p.jch * 2.5 + i * 5 - 1, y + 5, 5, 4); g.fillStyle = css(C.lime); g.fillRect(x - p.jch * 2.5 + i * 5, y + 6, 3, 2); }
}
function drawTongue(g: G, p: Player, x: number, y: number) { const t = p.tg; if (!t.on) return; const bx = x + Math.cos(t.a) * 6, by = y - 8 + Math.sin(t.a) * 4, X = x + Math.cos(t.a) * t.len, Y = y - 8 + Math.sin(t.a) * t.len; pxLine(g, bx, by, X, Y, 6, css(0x5a1838)); pxLine(g, bx, by, X, Y, 4, css(0xf4607c)); pxLine(g, bx, by - 1, X, Y - 1, 1, css(0xffb0c4)); spr(g, orb(5, 0xf4607c, 0xffc8d4, 0x5a1838), X, Y); }
function lighting(g: G, w: World, x0: number, y0: number) {
  const b = w.room.b, t = w.t, d = w.dark, amb = mix(mix(b.amb, 0xffffff, 0.16), 0x0c0e1c, d); L.globalCompositeOperation = 'source-over'; L.globalAlpha = 1; L.fillStyle = css(amb); L.fillRect(0, 0, VW / 2, VH / 2); L.globalCompositeOperation = 'lighter';
  const fl = (s: number) => 1 + Math.sin(t * 9 + s) * 0.05 + Math.sin(t * 23 + s * 3) * 0.04, dm = 1 - d * 0.75;
  for (const q of w.art.lights) light(q.x - x0, q.y - y0, q.r * 1.6 * fl(q.x), q.c, 0.55 * dm); for (const q of w.room.torches) light(q.x - x0, q.y - 14 - y0, 92 * fl(q.x), b.light, 0.75 * dm);
  for (const p of w.players) light(p.x - x0, p.y - 8 - y0, p.dead ? 40 : d > 0.5 ? 92 : 124, d > 0.5 ? 0xfff0c0 : b.light, d > 0.5 ? 0.9 : 0.62);
  for (const a of w.acts) if (!a.hidden) { if (a.k === 'fire') light(a.x - x0, a.y - 12 - y0, 190 * fl(1), 0xffa850, 0.95); else if (a.glow) light(a.x - x0, a.y - 8 - y0, 62, a.glow, 0.5); }
  for (const s of w.shots) if (s.k !== 'gota') light(s.x - x0, s.y - 8 - y0, 22 + s.r * 2.4, s.c, 0.45); for (let i = 0; i < w.eb.length; i += w.eb.length > 120 ? 3 : 1) { const q = w.eb[i]; light(q.x - x0, q.y - 9 - y0, d > 0.5 ? 54 : 26, EC[q.k]?.[0] ?? C.red, d > 0.5 ? 0.75 : 0.4); }
  for (const p of w.pools) if (p.k !== 'web') light(p.x - x0, p.y - y0, p.r * 2, p.k === 'acid' ? 0x9ae03c : 0xff9a30, 0.4); for (const i of w.items) if (i.k !== 'dna') light(i.x - x0, i.y - 4 - y0, 24, i.k === 'heart' ? 0xff5a6a : i.k === 'larva' ? 0x8fe0fa : 0xffd21c, 0.45);
  for (const r of w.fx.rings) light(r.x - x0, r.y - y0, r.r1 * 1.8, r.c, (r.l / r.m) * 0.5); for (const e of w.en) if (e.k === 'skull') light(e.x - x0, e.y - 12 - y0, 46, 0xff8a1c, 0.6); else if (e.boss && !e.boss.hide) light(e.x - x0, e.y - 20 - y0, 120, d > 0.5 ? 0xffe45c : 0xffe0d0, d > 0.5 ? 0.35 : 0.4); else if (e.champ) light(e.x - x0, e.y - 8 - y0, 40, parseInt(CHAMP[e.champ].c.slice(1), 16), 0.5);
  L.globalAlpha = 1; g.globalCompositeOperation = 'multiply'; g.drawImage(LC, 0, 0, VW, VH); g.globalCompositeOperation = 'source-over';
  // halo quente das luzes
  g.globalCompositeOperation = 'lighter'; const glow = (x: number, y: number, r: number, c: number, a: number) => { if (x < -r || y < -r || x > VW + r || y > VH + r) return; g.globalAlpha = a; g.drawImage(lightSprite(c), Math.round(x - r), Math.round(y - r), r * 2, r * 2); };
  for (const q of w.room.torches) glow(q.x - x0, q.y - 18 - y0, 32, 0xff9a40, 0.2 * fl(q.x)); for (const a of w.acts) if (a.k === 'fire') glow(a.x - x0, a.y - 14 - y0, 64, 0xff8a30, 0.22 * fl(2)); for (const q of w.art.lights) glow(q.x - x0, q.y - y0, q.r * 0.7, q.c, 0.12);
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; vignette(g, 0x04060e, 0.5);
}
const vigs = new Map<number, HTMLCanvasElement>();
export function vignette(g: G, c: number, a: number) { let s = vigs.get(c); if (!s) { const W = VW / 4, H = VH / 4, [cv, q] = mk(W, H), im = q.createImageData(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = Math.hypot((x / W - 0.5) * 1.75, (y / H - 0.5) * 1.75), v = clamp((u - 0.62) * 1.5, 0, 1), i = (y * W + x) * 4, dth = ((x + y) & 1) * 0.06; im.data[i] = c >> 16; im.data[i + 1] = (c >> 8) & 255; im.data[i + 2] = c & 255; im.data[i + 3] = Math.round(clamp(Math.round((v + dth) * 8) / 8, 0, 1) * 255); } q.putImageData(im, 0, 0); vigs.set(c, (s = cv)); } g.globalAlpha = a; g.drawImage(s, 0, 0, VW, VH); g.globalAlpha = 1; }
export function crosshair(g: G, w: World) { if (input.device !== 'kb') { const p = w.players[0]; if (p && !p.dead && input.device === 'pad') for (let i = 3; i < 8; i++) { g.globalAlpha = 0.8 - i * 0.07; g.fillStyle = css(C.cream); g.fillRect(Math.round(p.x - w.cx + Math.cos(p.aim) * i * 10), Math.round(p.y - 8 - w.cy + Math.sin(p.aim) * i * 10), 2, 2); } g.globalAlpha = 1; return; } const x = Math.round(mouse.x), y = Math.round(mouse.y), k = mouse.down ? 1 : 0; for (const [c, o] of [[C.ink, 1], [C.lime, 0]] as const) { g.fillStyle = css(c); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const d = 4 + k; g.fillRect(x + a * d + (a < 0 ? -3 : a > 0 ? 0 : -1) - o, y + b * d + (b < 0 ? -3 : b > 0 ? 0 : -1) - o, (a ? 4 : 2) + o * 2, (b ? 4 : 2) + o * 2); } g.fillRect(x - 1 - o, y - 1 - o, 2 + o * 2, 2 + o * 2); } }
void TAU;
