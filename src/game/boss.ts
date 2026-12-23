import { clamp, hyp, TAU, lerp } from '../core/math.ts';
import { S, store } from '../core/save.ts';
import { sfx, music, intensity } from '../core/audio.ts';
import { rumble } from '../core/input.ts';
import { C } from '../gfx/pal.ts';
import { BOSS_INFO, ENDING_TALK } from '../data/story.ts';
import { laser, type Enemy } from './enemy.ts';
import { bossReward } from './rooms.ts';
import { unlock } from './progress.ts';
import type { World } from './world.ts';

const HP = [480, 980, 1750, 2900, 4600], RAD = [27, 20, 20, 28, 36];
export function startBoss(w: World, n: number) {
  const k = 'B' + n, r = w.room, x = r.cx, y = r.cy - 60; S.mobs[k] ??= 0;
  const hp = HP[n] * (w.run.heat >= 1 ? 1.2 : 1) * (w.players.length > 1 ? 1.6 : 1);
  const e: Enemy = { id: w.nid++, k, x, y, z: n === 0 ? 260 : 0, r: RAD[n], hp, mhp: hp, sp: 40, t: 0, cd: 0, st: 0, a: 0, vx: 0, vy: 0, fly: n === 1, ghost: false, xp: 0, fl: 0, dir: 1, spawn: 0, champ: '', poi: 0, poiT: 0, poiK: 0, slow: 0, slowV: 1, hyp: 0, stun: 0, dx: 0, dy: 0, sq: 0, inv: false, grab: null, touch: true, mass: 14, tm: 0 };
  const b = (e.boss = { k, n: BOSS_INFO[k].n, gen: [king, queen, levi, golem, elder][n](w, e), wait: 0.7, mv: null, die: () => death(w, e), phase: 0, intro: 1, dying: 0, hide: false, alpha: 1 } as NonNullable<Enemy['boss']>);
  if (n === 2) { b.seg = Array.from({ length: 9 }, () => ({ x, y: y - 10 })); }
  w.en.push(e); w.bossE = e; w.run.bossHit = false; w.players.forEach((p) => (p.frozen = true)); const go = () => { b.intro = 0; w.players.forEach((p) => (p.frozen = false)); music(n === 4 ? 'final' : 'boss'); intensity(1); };
  if (n === 0) { let t = 0; b.mv = (dt) => { t += dt; e.z = Math.max(0, 260 - t * t * 900); if (e.z <= 0 && !e.st) { e.st = 1; e.sq = 3; w.fx.shake(1); sfx('boom'); w.fx.puff(e.x, e.y, 16, 0xa8c8a0, 90); b.mv = null; e.st = 0; w.ui.bossIntro(k, go); } }; }
  else { sfx('roar'); w.ui.bossIntro(k, go); }
}
type G = Generator<number, void, void>;
const tgt = (w: World, e: Enemy) => w.target(e.x, e.y) ?? w.players[0];
const angTo = (w: World, e: Enemy, dy = 0) => { const p = tgt(w, e); return Math.atan2(p.y - e.y - dy, p.x - e.x); };
const ring = (w: World, x: number, y: number, n: number, sp: number, off = 0, o = {}) => { for (let i = 0; i < n; i++) w.eshoot(x, y, off + (i / n) * TAU, sp, o); sfx('eshot'); };
const fan = (w: World, x: number, y: number, a: number, n: number, sp: number, v: number, o = {}) => { for (let i = 0; i < n; i++) w.eshoot(x, y, a + (i - (n - 1) / 2) * sp, v, o); sfx('eshot'); };
const bounds = (w: World, x: number, y: number, m = 60): [number, number] => { const r = w.room, iw = 40 * 8 - m, ih = 25 * 8 - m; return [clamp(x, r.cx - iw, r.cx + iw), clamp(y, r.cy - ih, r.cy + ih)]; };
const minions = (w: World, ks: string[], n: number) => { if (w.en.length > 7) return; for (let i = 0; i < n; i++) { const k = ks[i % ks.length], [x, y] = w.spawnPt(); const e = w.spawn(k, x, y, 0.8); e.hp = e.mhp *= 0.55; } sfx('warn'); };
/** Move até um ponto em T segundos. */
const glide = (e: Enemy, x: number, y: number, T: number) => { const x0 = e.x, y0 = e.y; let t = 0; e.boss!.mv = (dt) => { t = Math.min(T, t + dt); const q = t / T, u = q * q * (3 - 2 * q); e.x = lerp(x0, x, u); e.y = lerp(y0, y, u); if (t >= T) e.boss!.mv = null; }; };
/** Salto com sombra-aviso e onda de choque ao cair. */
function* leap(w: World, e: Enemy, x: number, y: number, T: number, R: number, after?: () => void): G {
  const b = e.boss!; [x, y] = bounds(w, x, y); e.a = 0; e.sq = 3; yield 0.28; const x0 = e.x, y0 = e.y; let t = 0; sfx('jump'); w.fx.puff(e.x, e.y, 9, 0xc8d8b0, 60); e.a = 2; w.warn(x, y, R, T); b.mv = (dt) => { t = Math.min(T, t + dt); const q = t / T; e.x = lerp(x0, x, q); e.y = lerp(y0, y, q); e.z = Math.sin(q * Math.PI) * 120; };
  yield T; b.mv = null; e.z = 0; e.a = 0; e.sq = 3; w.fx.shake(0.65); w.fx.ring(x, y, R + 14, 0xe4d0a0, 0.4, 6); w.fx.puff(x, y, 14, 0xc8d8b0, 100); sfx('boom'); rumble(0.5, 120); for (const p of w.players) if (hyp(p.x - x, (p.y - y) * 1.2) < R && p.grounded) p.hit(); after?.();
}

// 1. REI SAPO-BOI: pulos, cuspe em leque, súditos e barrigada
function* king(w: World, e: Enemy): G {
  const b = e.boss!; for (;;) {
    const p = tgt(w, e), ph = b.phase, o = Math.random();
    if (o < 0.45) { for (let i = 0; i < 1 + ph; i++) { const q = tgt(w, e); yield* leap(w, e, q.x, q.y, ph ? 0.72 : 0.85, 46, () => ring(w, e.x, e.y, 10 + ph * 3, 92, Math.random())); yield 0.3; } yield 0.55; }
    else if (o < 0.8) { e.a = 1; sfx('warn'); yield 0.45; for (let i = 0; i < 2 + ph; i++) { fan(w, e.x, e.y - 6, angTo(w, e), 5 + (i & 1), 0.24, 118 + ph * 12); e.sq = 1.6; yield 0.42; } e.a = 0; yield 0.6; }
    else if (o < 0.9 || w.en.length > 4) { e.a = 1; yield 0.4; for (let i = 0; i < 20 + ph * 8; i++) { const a = i * 0.42; w.eshoot(e.x, e.y - 6, a, 100, { r: 5 }); w.eshoot(e.x, e.y - 6, a + Math.PI, 100, { r: 5 }); sfx('eshot'); yield 0.07; } e.a = 0; yield 0.8; }
    else { e.a = 1; sfx('roar'); w.fx.say(e.x, e.y - 100, 'SÚDITOS!', 0xffd21c, 'big', 1.2); yield 0.6; minions(w, ['zombie', 'fly', 'fly'], 3 + ph); e.a = 0; yield 1; } void p;
  }
}
// 2. RAINHA VESPEIRO: oito no ar, mergulhos, mel e enxame
function* queen(w: World, e: Enemy): G {
  const b = e.boss!, r = w.room; let t = 0; e.z = 16; const hover = () => { b.mv = (dt) => { t += dt * (0.8 + b.phase * 0.2); const [x, y] = [r.cx + Math.cos(t) * 170, r.cy - 40 + Math.sin(t * 2) * 60]; e.x += (x - e.x) * dt * 2.4; e.y += (y - e.y) * dt * 2.4; e.z = 16 + Math.sin(e.t * 6) * 3; }; }; hover(); yield 1;
  for (;;) {
    const ph = b.phase, o = Math.random();
    if (o < 0.34) { for (let i = 0; i < 3 + ph; i++) { fan(w, e.x, e.y, angTo(w, e), 3 + (i & 1) * 2, 0.2, 150, { k: 4 }); yield 0.32; } yield 0.7; }
    else if (o < 0.66) { b.mv = null; for (let i = 0; i < 2 + ph; i++) { const a = angTo(w, e); e.a = 1; e.st = a; w.warn(e.x, e.y, 13, 0.55, undefined, C.red, [a, 560, 0]); sfx('warn'); yield 0.55; let q = 0; e.z = 6; b.mv = (dt) => { q += dt; const nx = e.x + Math.cos(a) * 640 * dt, ny = e.y + Math.sin(a) * 640 * dt, [cx, cy] = bounds(w, nx, ny, 36); e.x = cx; e.y = cy; if (Math.random() < 0.7) w.fx.p({ x: e.x, y: e.y, z: 14, l: 0.3, s: 6, c: 0xffe45c }); }; for (let j = 0; j < 9; j++) { if (ph && j % 3 === 0) { w.eshoot(e.x, e.y, a + 1.57, 80); w.eshoot(e.x, e.y, a - 1.57, 80); } yield 0.06; } b.mv = null; e.a = 0; w.fx.shake(0.25); yield 0.3; } hover(); yield 0.7; }
    else if (o < 0.86) { for (let i = 0; i < 4 + ph; i++) { const p = tgt(w, e), [x, y] = bounds(w, p.x + (Math.random() - 0.5) * 130, p.y + (Math.random() - 0.5) * 110, 20); w.warn(x, y, 24, 0.7, () => { w.pools.push({ x, y, r: 28, l: 6, m: 6, k: 'honey', t: 0, dmg: 0 }); sfx('splash'); ring(w, x, y, 6, 84, Math.random(), { k: 4 }); }, C.gold); yield 0.16; } yield 1; }
    else { sfx('roar'); minions(w, ['fly', 'mosq', 'fly'], 3 + ph); yield 1; for (let i = 0; i < 18; i++) { w.eshoot(e.x, e.y, i * 0.7, 105, { k: 4 }); yield 0.05; } yield 0.6; }
  }
}
// 3. LEVIATÃ: serpente; mergulha e emerge; cabeça mole, corpo blindado
function* levi(w: World, e: Enemy): G {
  const b = e.boss!, r = w.room; let dir = Math.PI / 2, sp = 100, turn = 1.8;
  const follow = () => { const sg = b.seg!; let px = e.x, py = e.y; for (const s of sg) { const dx = s.x - px, dy = s.y - py, l = hyp(dx, dy) || 1; if (l > 17) { s.x = px + (dx / l) * 17; s.y = py + (dy / l) * 17; } px = s.x; py = s.y; } };
  const swim = () => { b.mv = (dt) => { const p = tgt(w, e), a = Math.atan2(p.y - e.y, p.x - e.x); let d = (a - dir) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; dir += clamp(d, -turn * dt, turn * dt); const nx = e.x + Math.cos(dir) * sp * dt, ny = e.y + Math.sin(dir) * sp * dt, [cx, cy] = bounds(w, nx, ny, 30); if (cx !== nx) dir = Math.PI - dir; if (cy !== ny) dir = -dir; e.x = cx; e.y = cy; follow(); }; }; swim(); yield 1.2;
  for (;;) {
    const ph = b.phase, o = Math.random(); sp = 105 + ph * 22; turn = 1.8 + ph * 0.3;
    if (o < 0.35) { e.a = 1; yield 0.4; for (let i = 0; i < 3 + ph; i++) { fan(w, e.x, e.y, angTo(w, e), 4 + ph, 0.22, 128, { wave: 36, k: 5 }); yield 0.45; } e.a = 0; yield 1; }
    else if (o < 0.6) { for (let i = 0; i < b.seg!.length; i++) { const s = b.seg![i]; w.eshoot(s.x, s.y, dir + 1.57, 86, { k: 5 }); w.eshoot(s.x, s.y, dir - 1.57, 86, { k: 5 }); sfx('eshot'); yield 0.09; } yield 1.3; }
    else { // mergulho
      sfx('splash'); w.fx.ring(e.x, e.y, 60, 0x90f0ff, 0.5, 5); w.fx.burst(e.x, e.y, 24, [0x90f0ff, 0xffffff], 170); b.hide = true; e.inv = true; b.mv = null; yield 0.5;
      for (let i = 0; i < 1 + ph; i++) { const p = tgt(w, e), [x, y] = bounds(w, p.x, p.y, 40); w.warn(x, y, 40, 0.8, undefined, 0x50c8ff); sfx('warn'); yield 0.8; e.x = x; e.y = y; for (const s of b.seg!) { s.x = x; s.y = y; } w.fx.ring(x, y, 60, 0x90f0ff, 0.5, 6); w.fx.burst(x, y, 30, [0x90f0ff, 0xffffff], 200); w.fx.shake(0.5); sfx('boom'); for (const q of w.players) if (hyp(q.x - x, q.y - y) < 40) q.hit(); ring(w, x, y, 14 + ph * 4, 112, Math.random(), { k: 5 }); if (i < ph) yield 0.35; }
      b.hide = false; e.inv = false; dir = Math.random() * TAU; swim(); yield 1.1; void r;
    }
  }
}
// 4. GOLEM: socos, laser giratório, pedras do teto; imune enquanto houver totens
function* golem(w: World, e: Enemy): G {
  const b = e.boss!, walk = () => { b.mv = (dt) => { const p = tgt(w, e), a = Math.atan2(p.y - e.y, p.x - e.x), D = hyp(p.x - e.x, p.y - e.y); if (D > 60) { const [x, y] = bounds(w, e.x + Math.cos(a) * 36 * dt, e.y + Math.sin(a) * 36 * dt); e.x = x; e.y = y; } }; }; let shield = 0; walk(); yield 1;
  for (;;) {
    const ph = b.phase, o = Math.random();
    if (ph > shield) { shield = ph; b.mv = null; e.a = 1; sfx('roar'); w.fx.say(e.x, e.y - 100, 'HORA EXTRA!', 0x5affa0, 'big', 1.4); yield 0.7; e.inv = true; e.a = 0; for (const s of [-1, 1]) { const [x, y] = w.freeNear(e.x + s * 150, e.y + 30); const m = w.spawn('totem', x, y, 0.6); m.hp = m.mhp *= 0.7; } let g = 0; while (w.en.some((q) => q.k === 'totem') && g++ < 40) { ring(w, e.x, e.y, 8, 84, g * 0.3, { k: 1 }); yield 1.1; } e.inv = false; e.stun = 1.4; w.fx.ring(e.x, e.y, 90, 0x5affa0, 0.5, 5); sfx('brk'); walk(); yield 0.2; continue; }
    if (o < 0.4) { b.mv = null; e.a = 1; const p = tgt(w, e), n = 3 + ph; sfx('warn'); const a = angTo(w, e); for (let i = 1; i <= n; i++) { const [x, y] = [e.x + Math.cos(a) * i * 46, e.y + Math.sin(a) * i * 46]; w.warn(x, y, 27, 0.55 + i * 0.13, () => { w.explode(x, y, 28, 0, undefined, { players: true, c: 0xc8b48c }); if (ph) ring(w, x, y, 4, 80, a + 0.78); }, C.orange); } yield 0.6; e.a = 0; e.sq = 3; w.fx.shake(0.5); void p; yield 0.6 + n * 0.12; walk(); yield 0.5; }
    else if (o < 0.72) { b.mv = null; e.a = 2; const a0 = angTo(w, e) - 0.9 * (Math.random() < 0.5 ? 1 : -1), s = Math.sign(angTo(w, e) - a0), arms = ph >= 2 ? 2 : 1; w.warn(e.x, e.y - 34, 5, 0.9, undefined, C.red, [a0, 520, 1]); if (arms > 1) w.warn(e.x, e.y - 34, 5, 0.9, undefined, C.red, [a0 + Math.PI, 520, 1]); sfx('warn'); yield 0.9; for (let i = 0; i < 34; i++) { for (let q = 0; q < arms; q++) laser(w, e.x, e.y - 34, a0 + s * i * 0.062 + q * Math.PI, 520, 7, 0xff7a3c); yield 0.055; } e.a = 0; walk(); yield 0.8; }
    else { b.mv = null; e.a = 1; yield 0.4; e.a = 0; e.sq = 3; w.fx.shake(0.8); sfx('boom'); for (let i = 0; i < 9 + ph * 4; i++) { const p = tgt(w, e), t = i % 3 === 0, [x, y] = bounds(w, t ? p.x : p.x + (Math.random() - 0.5) * 300, t ? p.y : p.y + (Math.random() - 0.5) * 220, 16); w.warn(x, y, 20, 0.85, () => { w.explode(x, y, 22, 0, undefined, { players: true, c: 0xa8b4b0 }); }, C.orange); yield 0.11; } walk(); yield 0.8; }
  }
}
// 5. O GRANDE ANCIÃO: sono, fúria e escuridão
function* elder(w: World, e: Enemy): G {
  const b = e.boss!, r = w.room; let ph = 0; yield 0.6;
  for (;;) {
    if (b.phase !== ph) { ph = b.phase; w.eb = []; b.mv = null; e.a = ph === 1 ? 1 : 2; if (ph === 1) { w.fx.say(e.x, e.y - 120, 'ME DEIXA DORMIR!', 0xff5a5a, 'big', 2); } else { w.fx.say(e.x, e.y - 120, 'APAGOU?! QUEM APAGOU?!', 0x9ad4ff, 'big', 2.2); w.dark = 1; } sfx('roar'); w.fx.shake(1); glide(e, r.cx, r.cy - 40, 1); yield 1.8; }
    const o = Math.random();
    if (ph === 0) {
      if (o < 0.35) { for (let i = 0; i < 5; i++) { ring(w, e.x, e.y - 10, 15, 78, i * 0.21, { k: 1, r: 5 }); yield 0.52; } yield 0.6; }
      else if (o < 0.65) { w.fx.say(e.x + 40, e.y - 100, 'Zzz...', 0x9ad4ff, 'big', 1.4); for (let i = 0; i < 7; i++) { w.eshoot(e.x + (Math.random() - 0.5) * 60, e.y - 20, angTo(w, e) + (Math.random() - 0.5) * 1.6, 66, { r: 8, k: 6, turn: 0.8, l: 5 }); sfx('bolha'); yield 0.24; } yield 1; }
      else { const p = tgt(w, e); yield* leap(w, e, p.x, p.y, 0.95, 62, () => ring(w, e.x, e.y, 18, 96, 0.1, { k: 1 })); yield 0.7; glide(e, r.cx + (Math.random() - 0.5) * 160, r.cy - 50, 0.8); yield 0.9; }
    } else if (ph === 1) {
      if (o < 0.3) { for (let i = 0; i < 44; i++) { for (let q = 0; q < 3; q++) w.eshoot(e.x, e.y - 10, i * 0.17 + (q * TAU) / 3, 108, { k: q ? 1 : 0 }); if (i % 3 === 0) sfx('eshot'); yield 0.065; } yield 0.9; }
      else if (o < 0.65) { for (let i = 0; i < 3; i++) { const p = tgt(w, e); yield* leap(w, e, p.x, p.y, 0.72, 58, () => ring(w, e.x, e.y, 14, 118, Math.random())); yield 0.22; } yield 0.9; }
      else { e.a = 1; for (let i = 0; i < 12; i++) { const p = tgt(w, e), [x, y] = bounds(w, p.x + (i % 3 ? (Math.random() - 0.5) * 240 : p.vx * 0.4), p.y + (i % 3 ? (Math.random() - 0.5) * 180 : p.vy * 0.4), 14); w.warn(x, y, 23, 0.8, () => { w.explode(x, y, 26, 0, undefined, { players: true, c: 0xffe45c }); w.fx.zap(x + 14, y - 200, x, y, 0xffe88c); }, C.yellow); yield 0.15; } yield 0.9; }
    } else { // no escuro: só as luzes dos ataques aparecem
      if (o < 0.35) { for (let j = 0; j < 4; j++) { const g = Math.random() * TAU, gap = 0.62; for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU; let d = Math.abs(((a - g + Math.PI * 3) % TAU) - Math.PI); if (d > gap / 2) w.eshoot(e.x, e.y - 10, a, 92, { k: 6, r: 5 }); d = 0; } sfx('eshot'); yield 0.85; } yield 0.6; }
      else if (o < 0.7) { for (let i = 0; i < 26; i++) { const a = i * 0.52; w.eshoot(e.x + Math.cos(a) * 30, e.y - 10 + Math.sin(a) * 20, a, 74, { k: 5, wave: 50, r: 5, acc: 0.25 }); w.eshoot(e.x - Math.cos(a) * 30, e.y - 10 - Math.sin(a) * 20, a + Math.PI, 74, { k: 5, wave: -50, r: 5, acc: 0.25 }); if (i & 1) sfx('eshot'); yield 0.1; } yield 0.9; }
      else { const p = tgt(w, e); yield* leap(w, e, p.x, p.y, 0.8, 60, () => { ring(w, e.x, e.y, 20, 88, 0, { k: 6 }); ring(w, e.x, e.y, 20, 118, 0.15, { k: 6 }); }); yield 1; }
    }
  }
}

function death(w: World, e: Enemy) {
  const b = e.boss!, n = w.run.n; if (b.dying > 0) return; e.hp = 1; e.inv = true; b.dying = 1; e.touch = false; b.gen = (function* () {})(); w.eb = []; w.tele = []; w.pools = w.pools.filter((q) => q.k === 'acid'); w.dark = Math.min(w.dark, 0.4); music(''); w.slowmo = 1.4; w.fx.hit(0.25); w.fx.pop(0xffffff, 1); w.fx.shake(1); sfx('roar'); rumble(1, 500);
  for (const o of w.en) if (o !== e) { w.fx.puff(o.x, o.y, 6); o.hp = 0; } w.players.forEach((p) => { p.inv = 99; });
  S.st.kills++; w.run.kills++; S.mobs[b.k] = (S.mobs[b.k] ?? 0) + 1; S.st.best = Math.max(S.st.best, n + 1); let t = 0, c = 0; const sx = e.x, sy = e.y;
  const end = () => { b.dying = 0; e.hp = 0; e.inv = true; w.en = w.en.filter((q) => q !== e); w.bossE = null; for (const p of w.players) { p.inv = 1; if (p.dead) p.revive(3); } w.run.cell.done = true; w.clear = true; intensity(0); if (n < 4) unlock(w, 'boss' + n); if (!w.run.bossHit) unlock(w, 'nohit'); store(); };
  if (n === 4) { e.a = 2; b.mv = (dt) => { t += dt; e.z = 0; if (t > 1.2 && c === 0) { c = 1; w.dark = 0; music('end'); w.ui.say(ENDING_TALK, () => { e.a = 3; w.players.forEach((p) => (p.frozen = true)); w.fx.burst(e.x, e.y - 40, 50, [0xffe45c, 0xfff8c0], 200, { k: 1, s: 5 }); setTimeout(() => { end(); w.ui.over(true); }, 900); }); } }; return; }
  b.mv = (dt) => { t += dt; e.x = sx + Math.sin(t * 60) * 2.4; e.y = sy; e.z = 0; if (t > c * 0.13) { c++; const x = e.x + (Math.random() - 0.5) * 70, y = e.y - Math.random() * 40; w.fx.ring(x, y, 24, c & 1 ? 0xffd21c : 0xffffff, 0.3, 4); w.fx.burst(x, y, 7, [0xff8a1c, 0xffd21c, 0xffffff], 130); sfx('kill'); w.fx.shake(0.12); } if (t > 1.9) { end(); w.fx.pop(0xffffff, 0.9); w.fx.shake(1); sfx('boom'); w.fx.burst(sx, sy - 20, 70, [0xffd21c, 0xff5a3c, 0xffffff, 0xb8ea5a], 260, { s: 5 }); w.drop('gold', sx, sy, 14 + n * 3); w.drop('larva', sx, sy, 2 + n); w.drop('heart', sx, sy, 2); bossReward(w, sx, sy); music('b' + n); sfx('clear', 0.4); } };
}
