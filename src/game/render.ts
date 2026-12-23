import { app } from '../app.ts';
import { clamp, hyp, TAU } from '../core/math.ts';
import { S } from '../core/save.ts';
import { mouse, input, hint } from '../core/input.ts';
import { ACT_T, act } from '../gfx/acts.ts';
import { frog, frogLayers } from '../gfx/frogs.ts';
import { MAXX, rp, V } from '../core/view.ts';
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
const [LC, L] = mk(VW / 2 + MAXX, VH / 2);
/** Bolinha de pixel art com contorno, brilho e miolo. */
const orb = (r: number, c: number, core: number, out: number = C.ink): Sprite => { r = Math.max(2, Math.round(r)); return cached(`orb${r}|${c}|${core}|${out}`, () => { const n = r * 2 + 7, P = new Pix(n, n, r + 3, r + 3); P.ell(0, 0, r, r, c); if (r > 3) P.ell(0, 0, r * 0.62, r * 0.62, mix(c, core, 0.55)); P.ell(-r * 0.2, -r * 0.25, Math.max(1, r * 0.4), Math.max(1, r * 0.4), core); return P.outline(out); }); };
const blob = (r: number, c: number, d: number, hi: number): Sprite => { r = Math.round(r / 2) * 2; return cached(`blob${r}|${c}`, () => { const n = r * 2 + 6, P = new Pix(n, n, r + 3, r + 3); P.ell(0, 0, r, r * 0.66, d); P.ell(0, -1, r - 1.6, r * 0.66 - 1.6, c); for (let i = 0; i < 5; i++) { const a = i * 1.9; P.ell(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.32, 1.4, 1, hi); } return P; }); };
const shades = new Map<number, HTMLCanvasElement>();
function shadow(g: G, x: number, y: number, r: number, a = 0.34) { r = Math.max(2, Math.round(r)); let s = shades.get(r); if (!s) { const h = Math.max(2, Math.round(r * 0.42)), [c, q] = mk(r * 2 + 1, h * 2 + 1); q.fillStyle = '#04060c'; for (let i = -h; i <= h; i++) { const w = Math.round(r * Math.sqrt(1 - (i / (h + 0.4)) ** 2)); q.fillRect(r - w, h + i, w * 2 + 1, 1); } shades.set(r, (s = c)); } const o = g.globalAlpha; g.globalAlpha = a; g.drawImage(s, rp(x) - r, rp(y) - (s.height >> 1)); g.globalAlpha = o; }
function light(x: number, y: number, r: number, c: number, a = 1) { if (x < -r - V.x || y < -r || x > VW + r + V.x || y > VH + r || a <= 0) return; L.globalAlpha = Math.min(1, a); L.drawImage(lightSprite(c), (x + V.x - r) / 2, (y - r) / 2, r, r); }
const spikes = new WeakMap<RoomData, [number, number][]>();
const EC = [[0xff4a6a, 0xffffff], [0xc060ff, 0xfff0ff], [0xb8804c, 0xffe0a8], [0xff4a6a, 0xffffff], [0xffb81c, 0xfffce0], [0x30a8ff, 0xf0ffff], [0xf4f0b0, 0xffffff]];
const KC: Record<string, number> = { boss: 0xff5a5a, elite: 0xff8a3c, shop: 0xffd21c, chest: 0xc07af0, event: 0x4cd8ff, shrine: 0xe05af0 };

export function drawWorld(g: G, w: World) {
  const f = w.fx, tr = f.trauma * f.trauma, x0 = rp(w.cx + f.kx + (tr ? Math.sin(w.t * 83) * tr * 9 : 0)), y0 = rp(w.cy + f.ky + (tr ? Math.cos(w.t * 71) * tr * 9 : 0)), t = w.t, R = w.room, b = R.b, on = (x: number, y: number, m = 60) => x > x0 - m - V.x && x < x0 + VW + m + V.x && y > y0 - m && y < y0 + VH + m + 40;
  g.fillStyle = css(b.top[0]); g.fillRect(-V.x, 0, VW + V.x * 2, VH); g.drawImage(w.art.c, -x0, -y0);
  g.fillStyle = css(b.liq[3]); for (const q of w.art.glints) { if (!on(q.x, q.y, 8)) continue; const s = Math.sin(t * 1.6 + q.k * 6.28); if (s > 0.1) { const n = Math.round(s * 5); g.globalAlpha = s * 0.6; g.fillRect(q.x - x0 - (n >> 1), q.y - y0, n, 1); } } g.globalAlpha = 1;
  let sp = spikes.get(R); if (!sp) { sp = []; for (let i = 0; i < R.g.length; i++) if (R.g[i] === Tile.Spike) sp.push([(i % R.gw) * 16 + 8, Math.floor(i / R.gw) * 16 + 11]); spikes.set(R, sp); }
  const sv = w.spikeT > 0.62 ? 2 : w.spikeT > 0.48 ? 1 : 0; for (const [x, y] of sp) if (on(x, y)) spr(g, prop('spike', 0, sv), x - x0, y - y0);
  // poças
  for (const q of w.pools) { if (!on(q.x, q.y)) continue; const k = Math.min(1, q.l * 2, (q.m - q.l) * 6 + 0.3), x = q.x - x0, y = q.y - y0; if (q.k === 'fire') { const s = q.r * k; for (let i = 0; i < 4; i++) { const a = i * 1.7 + q.x, h = 3 + ((t * 9 + i * 1.3) % 1) * 5; g.fillStyle = css(i & 1 ? 0xffd21c : 0xff7a1c); g.fillRect(Math.round(x + Math.cos(a) * s * 0.6) - 1, Math.round(y + Math.sin(a) * s * 0.4 - h), 3, Math.round(h)); } } else if (q.k === 'web') spr(g, prop('web'), x, y, { a: k * 0.9 }); else { const h = q.k === 'honey'; const lv = q.k === 'lava'; spr(g, lv ? blob(q.r * k, Math.sin(t * 8 + q.x) > 0 ? 0xff7a1c : 0xff8e24, 0x8a2418, 0xffe45c) : blob(q.r * k, h ? 0xf0a01c : 0x84c82c, h ? 0xa8601c : 0x2e6e34, h ? 0xffe88c : 0xe4ff8c), x, y, { a: 0.85 }); if (!h && !lv && Math.random() < 0.05) f.p({ x: q.x + (Math.random() - 0.5) * q.r, y: q.y, vz: 14, l: 0.4, s: 2, c: 0xd4f860 }); } }
  for (const q of w.tele) if (!q.line) drawTele(g, q.x - x0, q.y - y0, q);
  // tudo que tem altura, ordenado pela base
  const Q: [number, () => void][] = [], add = (y: number, fn: () => void) => Q.push([y, fn]);
  for (const q of R.torches) if (on(q.x, q.y)) add(q.y, () => spr(g, prop('torch', (t * 8 + q.x) | 0), q.x - x0, q.y - y0));
  for (const q of R.props) if (on(q.x, q.y)) add(q.y, () => { shadow(g, q.x - x0, q.y - y0, 11); spr(g, prop(q.k, (t * 4) | 0, q.v), q.x - x0 + (q.sh > 0 ? Math.sin(t * 60) * q.sh * 2 : 0), q.y - y0); });
  for (const d of R.doors) { const open = w.clear && d.to; if (!d.to && w.camp) continue; if (!open) { if (d.d === 'N' || d.d === 'S') add(d.y + (d.d === 'N' ? 0 : 6), () => spr(g, prop('gate', 0, b.id === 9 ? 0 : b.id), d.x - x0, d.y - y0)); else add(d.y + 20, () => { for (let i = -1; i <= 1; i++) spr(g, prop('gate', 0, b.id), d.x - x0, d.y - y0 + i * 14, { sx: 0.36 }); }); } }
  for (const i of w.items) if (on(i.x, i.y)) add(i.y, () => { const h = i.z + (i.t > 0.6 ? 1 + Math.sin(i.t * 5) * 1.5 : 0); shadow(g, i.x - x0, i.y - y0, 4); spr(g, prop(i.k, (t * 10 + i.x) | 0), i.x - x0, i.y - h - y0); });
  for (const a of w.acts) { if (a.hidden || !on(a.x, a.y, 90)) continue; add(a.y, () => drawActor(g, w, a, x0, y0)); }
  for (const a of w.allies) if (on(a.x, a.y)) add(a.y, () => { const x = a.x - x0, y = a.y - y0; shadow(g, x, y, 5); if (a.k === 'clone') { const p = a.p, P = p.pose(), F = frogLayers(p.frog, { ...P, eyes: 0, arm: 0 }, P.h.dir), bob = p.hop > 0 ? Math.sin(p.hop * Math.PI) * 3 : 0; for (const [s, q, fl] of [[F.body, 0, P.b.flip], [F.head, 1, P.h.flip]] as const) spr(g, s, x + p.hx * q, y - bob + p.hy * q, { flip: fl, a: 0.8, tint: '#3cbc94', tintA: 0.62 }); } else spr(g, mob(a.k === 'tad' ? 'tad' : 'mush', (a.t * 8) | 0, a.fl > 0 ? 1 : 0), x, y - (a.k === 'tad' ? 6 + Math.sin(a.t * 5) * 2 : 0), { a: a.tmp && a.l < 1.5 && Math.sin(a.t * 30) > 0 ? 0.4 : 1 }); });
  for (const e of w.en) { if (e.boss) { bossQ(g, w, e, x0, y0, add); continue; } if (on(e.x, e.y)) add(e.y, () => drawEnemy(g, w, e, x0, y0)); }
  for (const p of w.players) { add(p.y, () => drawPlayer(g, w, p, x0, y0)); const m = p.lv('n_mobile'); for (let i = 0; i < m; i++) { const a = w.t * 3.4 + (i / m) * TAU, x = p.x + Math.cos(a) * 34, y = p.y + Math.sin(a) * 25; if (!p.dead) add(y, () => { shadow(g, x - x0, y - y0, 4); spr(g, icon('star', 0.62), x - x0, y - y0 - 10 + Math.sin(w.t * 6 + i) * 1.5); }); } if (p.meteor) { const k = p.meteor.t / 0.42, q = p.meteor; add(q.y + 40, () => spr(g, prop('moon'), q.x - x0 + k * 60, q.y - y0 - k * 260)); } }
  for (const s of w.shots) if (on(s.x, s.y)) add(s.y + 2, () => { const x = s.x - x0, y = s.y - y0; shadow(g, x, y, s.r * 0.8, 0.25);
    const T = s.p.tint, tn = (c: number, k = 0.62) => (T && !s.ally ? mix(c, T, k) : c), v0 = hyp(s.vx, s.vy) || 1, ux = s.vx / v0, uy = s.vy / v0;
    if (s.k === 'bomba') { const q = 1 + Math.max(-0.2, Math.min(0.25, s.vz / 900)); spr(g, orb(s.r, tn(0x84b83c), 0xecffa8), x, y - s.z, { sx: 2 - q, sy: q }); g.fillStyle = Math.sin(s.t * 40) > 0 ? '#fff4a0' : '#ff7a1c'; g.fillRect(x - 1, y - s.z - s.r - 3, 2, 3); }
    else if (s.k === 'bolhao') { spr(g, orb(s.r, 0xf49ab8, 0xffffff, 0x8a3c68), x, y - s.z + Math.sin(s.t * 5) * 2, { a: 0.75, sx: 1 + Math.sin(s.t * 9) * 0.06, sy: 1 - Math.sin(s.t * 9) * 0.06 }); }
    else if (s.k === 'estrela') spr(g, STAR(), x, y - s.z, { rot: s.t * 26, sx: s.r / 5, sy: s.r / 5 });
    else if (s.k === 'onda' && s.big) { spr(g, orb(s.r * 0.8, 0x140830, 0x000000, tn(0xb060ff)), x, y - s.z); for (let i = 0; i < 3; i++) pxRing(g, x, y - s.z, s.r * (1 + ((1 - ((t * 1.6 + i / 3) % 1)) * 1.1)), 0.8, i ? 0x8a4cff : 0xffd8ff, 1, 14); }
    else if (s.k === 'girino') spr(g, mob('tad', (s.t * 14) | 0), x, y - s.z + 5, { flip: s.vx < 0 });
    else if (s.k === 'onda') { pxRing(g, x, y - s.z, s.r, 0.9, tn(0xd878f8), 3); pxRing(g, x, y - s.z, s.r * 0.55, 0.9, 0xffe0ff, 2); } else if (s.k === 'bolha') { const q = Math.sin(s.t * 22) * 0.1; spr(g, orb(s.r, tn(0x4cb4ee), 0xf0ffff, tn(0x24488e, 0.35)), x, y - s.z, { a: 0.9, sx: 1 + q, sy: 1 - q }); }
    else if (s.k === 'lua') MOON(g, s.r, tn(0xf6bc28, 0.45), x, y - s.z, s.t * 14); else if (s.k === 'cuspe') { const q = 1 + Math.sin(s.t * 34) * 0.12, dk = tn(0x68a02c); for (let i = 2; i > 0; i--) spr(g, orb(s.r * (1 - i * 0.26), dk, tn(0xb8ea5a)), x - ux * i * s.r * 1.15, y - s.z - uy * i * s.r * 1.15 + Math.sin(s.t * 30 - i) * 0.8); spr(g, orb(s.r, tn(0x9ae03c), 0xfcffc8), x, y - s.z, { sx: q, sy: 2 - q }); } else spr(g, orb(s.r, s.c, 0xffffff), x, y - s.z); });
  Q.sort((a, c) => a[0] - c[0]); for (const q of Q) q[1]();
  f.drawLow(g, x0, y0);
  lighting(g, w, x0, y0);
  // por cima da luz: tudo que o jogador precisa enxergar
  for (const q of w.tele) if (q.line) drawTele(g, q.x - x0, q.y - y0, q);
  for (const q of w.eb) { if (!on(q.x, q.y, 12)) continue; const [c, k] = EC[q.k] ?? EC[0]; spr(g, orb(q.r + 0.6 + (Math.sin(q.t * 18) > 0 ? 0.5 : 0), c, k, 0x3a0c28), q.x - x0, q.y - q.z - y0); }
  f.drawHigh(g, x0, y0);
  for (const d of R.doors) if (d.to && w.clear) { const k = d.to.kind, x = d.x - x0, y = d.y - y0; if (KC[k] && !d.to.done) { const by = Math.sin(t * 3) * 2; spr(g, icon(k), clamp(x + (d.d === 'E' ? -22 : d.d === 'W' ? 22 : 0), 14 - V.x, VW - 14 + V.x), clamp(y + (d.d === 'N' ? 22 : d.d === 'S' ? -34 : -22) + by, 14, VH - 14)); } else { const q = (t * 2) % 1, [dx, dy] = d.d === 'N' ? [0, -1] : d.d === 'S' ? [0, 1] : d.d === 'W' ? [-1, 0] : [1, 0]; if (!d.to.done) { g.globalAlpha = 1 - q; g.fillStyle = css(C.cream); for (let i = -3; i <= 3; i++) g.fillRect(Math.round(x - dx * (16 - q * 8 + Math.abs(i)) + dy * i), Math.round(y - dy * (16 - q * 8 + Math.abs(i)) + dx * i), 2, 2); g.globalAlpha = 1; } } }
  // sobrou pouco inimigo e ele está fora da tela? setinha na beirada
  if (!w.clear && !w.bossE && w.en.length < 4) for (const e of w.en) { const x = e.x - x0, y = e.y - 8 - y0, X = clamp(x, 12 - V.x, VW - 12 + V.x), Y = clamp(y, 40, VH - 14); if (e.spawn > 0 || (Math.abs(X - x) < 14 && Math.abs(Y - y) < 14)) continue; const a = Math.atan2(y - Y, x - X), k = 3 + Math.sin(t * 7) * 2; for (const [m, c] of [[1, C.ink], [0, 0xff6a5a]] as const) { g.fillStyle = css(c); for (let i = 0; i < 9; i++) for (let j = -i; j <= i; j++) g.fillRect(Math.round(X + Math.cos(a) * (k - i) - Math.sin(a) * j * 0.7) - m, Math.round(Y + Math.sin(a) * (k - i) + Math.cos(a) * j * 0.7) - m, 1 + m * 2, 1 + m * 2); } }
  f.drawText(g, x0, y0);
  if (!app.modals.length) w.near.forEach((a, i) => { if (!a || !w.players[i]) return; const s = a.label(); if (!s) return; const x = clamp(a.x - x0, 60, VW - 60), y = Math.max(16, a.y - y0 - (a.k === 'ware' ? 34 : a.k === 'well' ? 70 : a.k === 'chest' ? 38 : 58)), wd = tw(s) + 26; g.fillStyle = rgba(C.night, 0.86); g.fillRect(Math.round(x - wd / 2), Math.round(y - 4), wd, 16); if (!i && input.device === 'touch') { const X = Math.round(x - wd / 2) + 10; spr(g, orb(6, 0xffd21c, 0xffd21c), X, y + 4); text(g, '?', X + 0.5, y, { al: 'c', c: C.ink }); } else keycap(g, i || input.device === 'pad' ? 'X' : hint('interact'), Math.round(x - wd / 2) + 10, y + 4); text(g, s, x + 10, y, { al: 'c', c: C.cream }); });
  if (f.vig > 0 || w.players.some((p) => !p.dead && p.hp <= 1 && !w.camp)) vignette(g, 0xe02030, Math.max(f.vig * 0.7, 0.22 + Math.sin(t * 5) * 0.1));
  if (f.flash > 0) { g.globalAlpha = f.flash * 0.6; g.fillStyle = css(f.flashC); g.fillRect(-V.x, 0, VW + V.x * 2, VH); g.globalAlpha = 1; }
}
function drawTele(g: G, x: number, y: number, q: World['tele'][number]) {
  const k = 1 - q.l / q.m;
  if (q.line) { const [a, len, st] = q.line, X = x + Math.cos(a) * len, Y = y + Math.sin(a) * len; if (st === 2) { const u = q.l / q.m; pxLine(g, x, y, X, Y, Math.max(2, Math.round(q.r * 2 * u)), css(q.c)); pxLine(g, x, y, X, Y, Math.max(1, Math.round(q.r * u)), '#ffffff'); } else if (st === 1) { g.globalAlpha = 0.35 + k * 0.5; if (Math.sin(q.l * 40) > -0.3) pxLine(g, x, y, X, Y, k > 0.7 ? 2 : 1, css(q.c)); g.globalAlpha = 1; } else { g.globalAlpha = 0.16 + k * 0.16; pxLine(g, x, y, X, Y, q.r * 2, css(q.c)); g.globalAlpha = 1; } return; }
  g.globalAlpha = 0.16 + k * 0.2; const r = q.r * k; g.fillStyle = css(q.c); for (let i = -Math.round(r * 0.85); i <= r * 0.85; i++) { const h = Math.round(r * Math.sqrt(Math.max(0, 1 - (i / (r * 0.85 + 0.5)) ** 2))); g.fillRect(Math.round(x) - h, Math.round(y) + i, h * 2, 1); } g.globalAlpha = 1; pxRing(g, x, y, q.r, 0.85, Math.sin(q.l * 34) > 0 ? 0xffffff : q.c, 2, 16);
}
export function drawActor(g: G, w: World, a: World['acts'][number], x0: number, y0: number) {
  const x = a.x - x0, y = a.y - y0, t = w.t, f = (a.t * 5) | 0, near = w.near.includes(a);
  if (a.k === 'npc' || a.k === 'frog') { shadow(g, x, y, 11); const i = a.npc!, lock = a.v === 1, bl = (a.t * 0.4 + i * 0.37) % 1 < 0.05; const cyc = (a.t + i * 2.7) % 11, ac = !lock && i < 7 && cyc < ACT_T ? act(i, cyc) : null, f = { dir: 0, flip: false }, br = Math.sin(a.t * 2.6 + i) * 0.022, so = { sx: 1 - br, sy: 1 + br, flip: f.flip }, s = frog(i, { throat: i < 7 && Math.sin(a.t * 2 + i * 2) > 0.7 ? 2 : 0, blink: bl ? 1 : 0, flap: (a.t * 3) & 1, ...ac?.p, dir: f.dir }); const Y = y + (ac ? ac.hy * 0.5 + ac.by : 0); if (near && !lock) outlineSpr(g, s, x, Y, 0xffffff, f.flip, so); spr(g, s, x, Y, { ...so, tint: lock ? '#141c30' : undefined, tintA: 0.88 }); ac?.fx?.(g, x, y, 1); if (lock) text(g, '?', x, y - 24, { al: 'c', f: 'big', c: C.gray, out: C.ink }); return; }
  if (a.k === 'ware') { const by = Math.sin(a.t * 3 + a.x) * 2; shadow(g, x, y + 8, 8); if (near) pxRing(g, x, y - 4 + by, 16, 1, 0xffffff, 1, 12); spr(g, icon(a.item!), x, y - 6 + by); const ok = w.run.gold >= a.price!; text(g, String(a.price), x + 5, y + 13, { al: 'c', c: ok ? C.yellow : 0xff7a7a, out: C.ink }); spr(g, prop('gold', 0), x - 7, y + 19); return; }
  if (a.k === 'moon') { spr(g, prop('moon'), x, y + Math.sin(t) * 2, { a: 0.75 + Math.sin(t * 1.3) * 0.1 }); return; }
  shadow(g, x, y, a.k === 'well' || a.k === 'hole' ? 0 : 14); const s = prop(a.k, f, a.v); if (near && a.r) outlineSpr(g, s, x, y, 0xffffff); spr(g, s, x, y);
}
function outlineSpr(g: G, s: Sprite, x: number, y: number, c: number, flip = false, o: { sx?: number; sy?: number } = {}) { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) spr(g, s, x + a, y + b, { tint: css(c), flip, ...o }); }
function drawEnemy(g: G, w: World, e: Enemy, x0: number, y0: number) {
  const x = e.x - x0, y = e.y - y0; if (e.spawn > 0) { const k = clamp(1 - e.spawn / 0.75, 0, 1); shadow(g, x, y, e.r * k + 2, 0.5); if (Math.sin(e.spawn * 30) > 0) pxRing(g, x, y, e.r + 3, 0.5, C.red, 1, 10); return; }
  const tr = e.trap ? 6 + Math.sin(w.t * 6) * 2 : 0; shadow(g, x, y, e.r * (1 - Math.min(0.4, e.z / 60))); const q = e.sq * 0.06 + (e.k === 'dummy' ? 0 : Math.sin(e.t * 7) * 0.035), sx = (1 + q) * (e.champ ? 1.15 : 1), sy = (1 - q) * (e.champ ? 1.15 : 1), s = e.k === 'dummy' ? prop('dummy') : mob(e.k, (e.t * 8) | 0, e.a), o = { flip: e.dir < 0, sx, sy }, Y = y - e.z - tr; let shX = 0; if (e.stun > 0) shX = Math.sin(e.t * 50); const p = w.players[0];
  const eat = e.k !== 'dummy' && !e.inv && p && !p.dead && (e.hp / e.mhp <= p.st.swallow) && !e.grab && e.hp < e.mhp; if (e.champ) outlineSpr(g, s, x, Y, parseInt(CHAMP[e.champ].c.slice(1), 16), o.flip, o); else if (eat && Math.sin(w.t * 14) > -0.2) outlineSpr(g, s, x, Y, 0xff7ab0, o.flip, o);
  spr(g, s, x + shX, Y, o); if (e.fl > 0) spr(g, s, x + shX, Y, { ...o, tint: '#ffffff', a: 0.85 }); else if (e.hyp > 0) spr(g, s, x, Y, { ...o, tint: '#d070ff', a: 0.4 }); else if (e.poi > 0) spr(g, s, x, Y, { ...o, tint: '#a8f040', a: 0.32 }); else if (e.slow > 0) spr(g, s, x, Y, { ...o, tint: '#40b0ff', a: 0.3 });
  if (e.trap) { const r = e.r + 7; g.globalAlpha = 0.28; spr(g, orb(r, 0x7ad4fa, 0xb8f0ff, 0x7ad4fa), x, Y - e.r); g.globalAlpha = 1; pxRing(g, x, Y - e.r, r, 1, 0xdcfaff, 1); g.fillStyle = '#fff'; g.fillRect(rp(x - r * 0.5), rp(Y - e.r - r * 0.6), 4, 2); }
  if (e.hp < e.mhp && e.k !== 'dummy') { const W = e.champ ? 24 : 16, h = Math.round(Y - s.oy - 3); g.fillStyle = css(C.ink); g.fillRect(Math.round(x - W / 2) - 1, h - 1, W + 2, 4); g.fillStyle = css(eat ? 0xff7ab0 : 0xff5a4a); g.fillRect(Math.round(x - W / 2), h, Math.max(1, Math.round((W * e.hp) / e.mhp)), 2); }
  if (e.champ) text(g, CHAMP[e.champ].n, x, Y - s.oy - 14, { al: 'c', f: 'tiny', c: parseInt(CHAMP[e.champ].c.slice(1), 16), out: C.ink });
  if (eat && S.st.swallows < 4 && hyp(e.x - p.x, e.y - p.y) < 170) { const Z = Y - 26 + Math.sin(w.t * 6) * 1.5; if (input.device === 'touch') text(g, 'língua!', x, Z - 4, { al: 'c', f: 'tiny', c: 0xffb0c4, out: C.ink }); else { const kw = keycap(g, hint('tongue'), x - 15, Z); text(g, 'engole!', x - 12 + kw / 2, Z - 4, { f: 'tiny', c: 0xffb0c4, out: C.ink }); } }
}
function bossQ(g: G, w: World, e: Enemy, x0: number, y0: number, add: (y: number, f: () => void) => void) {
  const b = e.boss!; if (b.hide) return; const fl = e.fl > 0 || (b.dying > 0 && Math.sin(w.t * 50) > 0.3), f = (e.t * (b.k === 'B1' ? 14 : 5)) | 0;
  if (b.seg) for (let i = b.seg.length - 1; i >= 0; i--) { const s = b.seg[i], q = 1 - i * 0.055; add(s.y - 2, () => { shadow(g, s.x - x0, s.y - y0, 14 * q); const S2 = boss('B2s', (i + f) & 3, i % 3); spr(g, S2, s.x - x0, s.y - y0, { sx: q, sy: q }); if (fl) spr(g, S2, s.x - x0, s.y - y0, { sx: q, sy: q, tint: '#ffffff', a: b.dying > 0 ? 0.6 : 0.2 }); }); }
  add(e.y + 1, () => { const x = e.x - x0, y = e.y - y0; shadow(g, x, y, e.r * 1.2 * (1 - Math.min(0.6, e.z / 200))); const s = boss(b.k, f, e.a), q = clamp(e.sq, -4, 4) * 0.045 + Math.sin(e.t * 2.4) * 0.018, p = w.target(e.x, e.y), o = { flip: !!p && p.x < e.x, sx: 1 + q, sy: 1 - q }; if (e.inv && b.dying <= 0) outlineSpr(g, s, x, y - e.z, 0x5affa0, o.flip, o); spr(g, s, x, y - e.z, o); if (fl) spr(g, s, x, y - e.z, { ...o, tint: '#ffffff', a: b.dying > 0 ? 0.7 : 0.22 }); else if (e.poi > 0) spr(g, s, x, y - e.z, { ...o, tint: '#a8f040', a: 0.22 }); if (e.stun > 0) for (let i = 0; i < 3; i++) spr(g, icon('star', 0.5), x + Math.cos(w.t * 5 + i * 2.1) * 22, y - s.oy - 2 + Math.sin(w.t * 5 + i * 2.1) * 6); });
}
const STAR = () => cached('estrela', () => { const P = new Pix(17, 17, 8, 8); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2, b = a + 0.6; P.poly([[Math.cos(a) * 7, Math.sin(a) * 7], [Math.cos(b) * 2.4, Math.sin(b) * 2.4], [0, 0], [Math.cos(a - 0.9) * 2.4, Math.sin(a - 0.9) * 2.4]], i & 1 ? 0xb8ccd8 : 0xe8f4ff); } P.ell(0, 0, 1.4, 1.4, C.ink); return P.outline(C.ink); });
function MOON(g: G, r: number, c: number, x: number, y: number, rot: number) { r = Math.max(4, Math.round(r)); spr(g, cached(`lua${r}|${c}`, () => { const n = r * 2 + 5, P = new Pix(n, n, r + 2, r + 2); P.ell(0, 0, r, r, c); P.ell(-r * 0.12, -r * 0.12, r * 0.74, r * 0.74, mix(c, 0xffffff, 0.5)); P.ell(r * 0.5, -r * 0.35, r * 0.72, r * 0.72, -1); return P.outline(C.ink); }), x, y, { rot }); }
/** O sapo é um boneco de três peças presas por molas: costas, corpinho e cabeção. */
export function drawPlayer(g: G, w: World, p: Player, x0: number, y0: number) {
  const x = p.x - x0, y = p.y - y0, z = p.z, P = p.pose(), hat = p.idx === 0 ? S.hat : ''; if (p.dead) { const s = frog(p.frog, { eyes: 3 }, { hat, parts: p.parts }), k = Math.min(1, p.deadT * 2); shadow(g, x, y, 11); spr(g, s, x, y - Math.sin(k * Math.PI) * 30 - k * 12, { rot: k * Math.PI }); return; }
  const walk = p.hop > 0 && p.jt <= 0 ? Math.sin(p.hop * Math.PI) : 0, bob = p.swim ? 0 : walk * 3.4, idle = walk || p.jt > 0 ? 0 : Math.sin(w.t * 3.2 + p.idx), Y = y - z - bob, sq = p.sq, sx = 1 + sq * 0.036 + idle * 0.012, sy = 1 - sq * 0.044 - idle * 0.016;
  shadow(g, x, y, 11 - Math.min(5, (z + bob) / 7)); if (w.players.length > 1) pxRing(g, x, y, 14, 0.5, p.idx ? 0x4cd8ff : 0xffd21c, 1);
  const F = frogLayers(p.frog, P, P.h.dir, { hat, parts: p.parts }), back = P.h.dir > 2, ac = p.act; for (const q of p.ghosts) for (const [s, f] of [[F.body, P.b.flip], [F.head, P.h.flip]] as const) spr(g, s, q.x - x0, q.y - y0, { flip: f, tint: '#d8ff9a', a: q.l * 1.2 }); if (back) drawTongue(g, p, x, Y - 4);
  const blink = p.inv > 0 && p.inv < 50 && p.fl <= 0 && !p.frozen && Math.sin(w.t * 40) > 0.2 && p.dmgN > 0, tilt = p.lean + (walk ? (p.walk ? 1 : -1) * walk * 0.05 : 0), hs = 1 + p.hs * 0.35;
  if (!blink) {
    const roll = p.frog === 3 && p.jt > 0 ? (1 - p.jt / 0.4) * TAU * (p.jx < 0 ? -1 : 1) : 0, hy = p.hy + (ac?.hy ?? 0) + idle * 0.8 + (1 - sy) * 8 + walk * 0.8, sw = p.swim && z < 4;
    const all = (o: { tint?: string; a?: number }) => { // corpo, depois a cabeça com o atraso das molas
      g.save(); if (sw) { g.beginPath(); g.rect(x - 60, y - 110, 120, 107); g.clip(); } g.translate(rp(x), rp(Y + (sw ? 3 : 0) + (ac?.by ?? 0))); if (roll) { g.translate(0, -13); g.rotate(roll); g.translate(0, 13); } if (Math.abs(tilt) > 0.02) g.rotate(tilt);
      spr(g, F.back, p.hx * -0.35, 0, { sx, sy, flip: P.b.flip, ...o }); spr(g, F.body, 0, 0, { sx, sy, flip: P.b.flip, ...o }); if (Math.abs(tilt) > 0.02 || ac?.rot) g.rotate(tilt * 0.35 + (ac?.rot ?? 0)); spr(g, F.head, p.hx, hy, { flip: P.h.flip, sx: sx * hs, sy: sy * (2 - hs), ...o }); g.restore();
    };
    all({}); if (p.fl > 0) all({ tint: '#ffffff' }); else if (p.shadowT > 0) all({ tint: '#5a3ca8', a: 0.5 }); else if (p.buff > 0 || p.supT > 0) all({ tint: '#ffd21c', a: 0.2 + Math.sin(w.t * 20) * 0.12 }); if (sw) pxRing(g, x, y - 2, 12 + Math.sin(w.t * 6), 0.4, w.room.b.liq[3], 1);
  }
  if (!back) drawTongue(g, p, x, Y - 4); ac?.fx?.(g, x, Y, 1);
  if (p.sh > 0) { pxRing(g, x, y - 15 - z, 23 + Math.sin(w.t * 4), 0.95, 0x9ad4e8, 1); if (p.sh > 1) pxRing(g, x, y - 15 - z, 26, 0.95, 0x6cb0ff, 1, 14); g.fillStyle = '#ffffff'; g.fillRect(rp(x - 14), rp(y - 29 - z), 3, 2); }
  if (p.foam > 0) { const r = 46 + Math.sin(w.t * 8) * 2; g.globalAlpha = 0.24; g.fillStyle = '#7ad4fa'; for (let i = -r; i <= r; i++) { const h = Math.round(Math.sqrt(Math.max(0, r * r - i * i))); g.fillRect(x - h, Math.round(y - 8 + i), h * 2, 1); } g.globalAlpha = 1; pxRing(g, x, y - 8, r, 1, 0xdcfaff, 2); g.fillStyle = '#fff'; g.fillRect(x - 26, y - 36, 9, 4); }
  if (p.supT > 0 && p.frog === 6) spr(g, prop('moon'), x + Math.cos(p.sup * 5) * 58, y - 8 + Math.sin(p.sup * 5) * 46);
  if (p.fly && p.lv('asas') === 0) for (let i = 0; i < 3; i++) { const a = w.t * 2 + i * 2.1; g.fillStyle = css(0xd878f8); g.fillRect(Math.round(x + Math.cos(a) * 12), Math.round(y + Math.sin(a) * 5), 2, 1); }
  if (p.jch > 1) for (let i = 0; i < p.jch; i++) { g.fillStyle = css(C.ink); g.fillRect(rp(x - p.jch * 2.5) + i * 5 - 1, rp(y) + 5, 5, 4); g.fillStyle = css(C.lime); g.fillRect(rp(x - p.jch * 2.5) + i * 5, rp(y) + 6, 3, 2); }
}
function drawTongue(g: G, p: Player, x: number, y: number) { const t = p.tg; if (!t.on) return; const bx = x + Math.cos(t.a) * 8, by = y - 5 + Math.sin(t.a) * 3, X = x + Math.cos(t.a) * t.len, Y = y - 8 + Math.sin(t.a) * t.len; pxLine(g, bx, by, X, Y, 6, css(0x5a1838)); pxLine(g, bx, by, X, Y, 4, css(0xf4607c)); pxLine(g, bx, by - 1, X, Y - 1, 1, css(0xffb0c4)); spr(g, orb(5, 0xf4607c, 0xffc8d4, 0x5a1838), X, Y); }
function lighting(g: G, w: World, x0: number, y0: number) {
  const b = w.room.b, t = w.t, d = w.dark, amb = mix(mix(b.amb, 0xffffff, 0.16), 0x0c0e1c, d); L.globalCompositeOperation = 'source-over'; L.globalAlpha = 1; L.fillStyle = css(amb); L.fillRect(0, 0, VW / 2 + MAXX, VH / 2); L.globalCompositeOperation = 'lighter';
  const fl = (s: number) => 1 + Math.sin(t * 9 + s) * 0.05 + Math.sin(t * 23 + s * 3) * 0.04, dm = 1 - d * 0.75;
  for (const q of w.art.lights) light(q.x - x0, q.y - y0, q.r * 1.6 * fl(q.x), q.c, 0.55 * dm); for (const q of w.room.torches) light(q.x - x0, q.y - 14 - y0, 92 * fl(q.x), b.light, 0.75 * dm);
  for (const p of w.players) light(p.x - x0, p.y - 8 - y0, p.dead ? 40 : d > 0.5 ? 92 : 124, d > 0.5 ? 0xfff0c0 : b.light, d > 0.5 ? 0.9 : 0.62);
  for (const a of w.acts) if (!a.hidden) { if (a.k === 'fire') light(a.x - x0, a.y - 12 - y0, 190 * fl(1), 0xffa850, 0.95); else if (a.glow) light(a.x - x0, a.y - 8 - y0, 62, a.glow, 0.5); }
  for (const s of w.shots) if (s.k !== 'gota') light(s.x - x0, s.y - 8 - y0, 22 + s.r * 2.4, s.c, 0.45); for (let i = 0; i < w.eb.length; i += w.eb.length > 120 ? 3 : 1) { const q = w.eb[i]; light(q.x - x0, q.y - 9 - y0, d > 0.5 ? 54 : 26, EC[q.k]?.[0] ?? C.red, d > 0.5 ? 0.75 : 0.4); }
  for (const p of w.pools) if (p.k !== 'web') light(p.x - x0, p.y - y0, p.r * 2, p.k === 'acid' ? 0x9ae03c : p.k === 'lava' ? 0xff6a1c : 0xff9a30, 0.4); for (const i of w.items) if (i.k !== 'dna') light(i.x - x0, i.y - 4 - y0, 24, i.k === 'heart' ? 0xff5a6a : i.k === 'larva' ? 0x8fe0fa : 0xffd21c, 0.45);
  for (const r of w.fx.rings) light(r.x - x0, r.y - y0, r.r1 * 1.8, r.c, (r.l / r.m) * 0.5); for (const e of w.en) if (e.k === 'skull') light(e.x - x0, e.y - 12 - y0, 46, 0xff8a1c, 0.6); else if (e.boss && !e.boss.hide) light(e.x - x0, e.y - 20 - y0, 120, d > 0.5 ? 0xffe45c : 0xffe0d0, d > 0.5 ? 0.35 : 0.4); else if (e.champ) light(e.x - x0, e.y - 8 - y0, 40, parseInt(CHAMP[e.champ].c.slice(1), 16), 0.5);
  L.globalAlpha = 1; g.globalCompositeOperation = 'multiply'; g.drawImage(LC, -V.x, 0, VW + MAXX * 2, VH); g.globalCompositeOperation = 'source-over';
  // halo quente das luzes
  g.globalCompositeOperation = 'lighter'; const glow = (x: number, y: number, r: number, c: number, a: number) => { if (x < -r - V.x || y < -r || x > VW + r + V.x || y > VH + r) return; g.globalAlpha = a; g.drawImage(lightSprite(c), Math.round(x - r), Math.round(y - r), r * 2, r * 2); };
  for (const q of w.room.torches) glow(q.x - x0, q.y - 18 - y0, 32, 0xff9a40, 0.2 * fl(q.x)); for (const a of w.acts) if (a.k === 'fire') glow(a.x - x0, a.y - 14 - y0, 64, 0xff8a30, 0.22 * fl(2)); for (const q of w.art.lights) glow(q.x - x0, q.y - y0, q.r * 0.7, q.c, 0.12);
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; vignette(g, 0x04060e, 0.5);
}
const vigs = new Map<number, HTMLCanvasElement>();
export function vignette(g: G, c: number, a: number) { let s = vigs.get(c); if (!s) { const W = VW / 4, H = VH / 4, [cv, q] = mk(W, H), im = q.createImageData(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = Math.hypot((x / W - 0.5) * 1.75, (y / H - 0.5) * 1.75), v = clamp((u - 0.62) * 1.5, 0, 1), i = (y * W + x) * 4, dth = ((x + y) & 1) * 0.06; im.data[i] = c >> 16; im.data[i + 1] = (c >> 8) & 255; im.data[i + 2] = c & 255; im.data[i + 3] = Math.round(clamp(Math.round((v + dth) * 8) / 8, 0, 1) * 255); } q.putImageData(im, 0, 0); vigs.set(c, (s = cv)); } g.globalAlpha = a; g.drawImage(s, -V.x, 0, VW + V.x * 2, VH); g.globalAlpha = 1; }
export function crosshair(g: G, w: World) { if (input.device !== 'kb' || input.arrows) { const p = w.players[0]; if (p && !p.dead && input.device !== 'touch') for (let i = 3; i < 8; i++) { g.globalAlpha = 0.8 - i * 0.07; g.fillStyle = css(C.cream); g.fillRect(Math.round(p.x - w.cx + Math.cos(p.aim) * i * 10), Math.round(p.y - 8 - w.cy + Math.sin(p.aim) * i * 10), 2, 2); } g.globalAlpha = 1; return; } const x = Math.round(mouse.x), y = Math.round(mouse.y), k = mouse.down ? 1 : 0; for (const [c, o] of [[C.ink, 1], [C.lime, 0]] as const) { g.fillStyle = css(c); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const d = 4 + k; g.fillRect(x + a * d + (a < 0 ? -3 : a > 0 ? 0 : -1) - o, y + b * d + (b < 0 ? -3 : b > 0 ? 0 : -1) - o, (a ? 4 : 2) + o * 2, (b ? 4 : 2) + o * 2); } g.fillRect(x - 1 - o, y - 1 - o, 2 + o * 2, 2 + o * 2); } }
void TAU;
