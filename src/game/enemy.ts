import { clamp, hyp, TAU } from '../core/math.ts';
import { sfx } from '../core/audio.ts';
import { C } from '../gfx/pal.ts';
import type { Player } from './player.ts';
import type { World } from './world.ts';

export type Champ = '' | 'veloz' | 'casca' | 'bomba' | 'raiva';
export const CHAMP: Record<Champ, { n: string; c: string }> = { '': { n: '', c: '' }, veloz: { n: 'Apressadinho', c: '#4cd8ff' }, casca: { n: 'Casca-Grossa', c: '#ffd21c' }, bomba: { n: 'Estourado', c: '#ff8a1c' }, raiva: { n: 'Raivoso', c: '#ff4a6a' } };
export interface BossCtl { k: string; n: string; gen: Generator<number, void, void>; wait: number; mv: ((dt: number) => void) | null; die: () => void; seg?: { x: number; y: number }[]; phase: number; intro: number; dying: number; hide: boolean; alpha: number }
export interface Enemy { id: number; k: string; x: number; y: number; z: number; r: number; hp: number; mhp: number; sp: number; t: number; cd: number; st: number; a: number; vx: number; vy: number; fly: boolean; ghost: boolean; xp: number; fl: number; dir: number; spawn: number; champ: Champ; poi: number; poiT: number; poiK: number; slow: number; slowV: number; hyp: number; stun: number; dx: number; dy: number; sq: number; inv: boolean; grab: Player | null; touch: boolean; mass: number; last?: Player; armor?: number; boss?: BossCtl; tm: number; /** mola do amassado */ sqv?: number; /** preso numa bolha */ trap?: number }
interface EDef { hp: number; sp: number; r: number; xp: number; fly: boolean; ghost?: boolean; mass?: number; c: number }
const d = (hp: number, sp: number, r: number, xp: number, c: number, o: Partial<EDef> = {}): EDef => ({ hp, sp, r, xp, fly: false, c, ...o });
export const ENEMY: Record<string, EDef> = {
  fly: d(9, 66, 7, 1, 0x6c7c9c, { fly: true, mass: 0.6 }), zombie: d(20, 46, 9, 1, 0x44b878), spit: d(15, 34, 9, 1.4, 0xf878a4), bull: d(34, 40, 12, 2, 0xe84a34, { mass: 1.8 }), slime: d(24, 36, 12, 1.4, 0xb8ea5a), mini: d(8, 62, 7, 0.6, 0xb8ea5a, { mass: 0.6 }),
  bomb: d(14, 58, 9, 1.4, 0xff7a0c), plant: d(24, 0, 10, 1.6, 0xe84a34, { mass: 9 }), snake: d(14, 84, 8, 1.2, 0x3cbc94, { mass: 0.8 }), mosq: d(11, 70, 7, 1.4, 0xf47c80, { fly: true, mass: 0.6 }), rat: d(18, 60, 9, 1.4, 0x9cb0c4), ghost: d(17, 40, 9, 1.6, 0xb0e4e4, { fly: true, ghost: true }),
  spider: d(18, 54, 10, 1.6, 0xb45ad4), bat: d(13, 92, 8, 1.3, 0x4cb4ee, { fly: true, mass: 0.6 }), snail: d(32, 26, 11, 2.2, 0xffc040, { mass: 2 }), totem: d(38, 0, 11, 2.4, 0xa8b4b0, { mass: 9 }), skull: d(20, 62, 9, 1.8, 0xff8a1c, { fly: true }), dummy: d(1e9, 0, 10, 0, 0xf6bc28, { mass: 99 }),
};
/** Quem aparece em cada andar, com peso. */
export const POOLS: [string, number][][] = [
  [['fly', 10], ['zombie', 10], ['spit', 7], ['slime', 5], ['snake', 4], ['plant', 3]],
  [['rat', 9], ['mosq', 8], ['slime', 6], ['bomb', 6], ['spit', 6], ['spider', 5], ['zombie', 3]],
  [['bat', 9], ['spider', 7], ['snail', 5], ['ghost', 6], ['snake', 6], ['plant', 4]],
  [['totem', 4], ['bull', 7], ['bomb', 6], ['ghost', 6], ['snail', 5], ['zombie', 6], ['mosq', 5]],
  [['skull', 9], ['bull', 6], ['mosq', 6], ['bat', 6], ['bomb', 5], ['totem', 4], ['ghost', 5]],
];

/** Direção até o alvo: reta se enxerga, senão segue o campo de fluxo contornando os obstáculos. */
function seek(w: World, e: Enemy, tx: number, ty: number): [number, number] {
  const l = hyp(tx - e.x, ty - e.y) || 1; if (e.fly || (w.los(e.x, e.y, tx, ty, true))) return [(tx - e.x) / l, (ty - e.y) / l];
  const r = w.room, cx = Math.floor(e.x / 16), cy = Math.floor(e.y / 16), f = w.flow; let best = f[cy * r.gw + cx] ?? 9999, bx = 0, by = 0;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const i = (cy + b) * r.gw + cx + a; if (i < 0 || i >= f.length) continue; if (a && b && (f[cy * r.gw + cx + a] === 9999 || f[(cy + b) * r.gw + cx] === 9999)) continue; if (f[i] < best) { best = f[i]; bx = a; by = b; } }
  if (!bx && !by) return [(tx - e.x) / l * 0.3, (ty - e.y) / l * 0.3]; const gx = (cx + bx) * 16 + 8 - e.x, gy = (cy + by) * 16 + 8 - e.y, q = hyp(gx, gy) || 1; return [gx / q, gy / q];
}
const E3 = (w: World, e: Enemy, a: number, n: number, sp: number, v: number, o = {}) => { for (let i = 0; i < n; i++) w.eshoot(e.x, e.y, a + (i - (n - 1) / 2) * sp, v, o); sfx('eshot'); e.sq = -1.5; };

export function updateEnemy(w: World, e: Enemy, dt: number) {
  if (e.spawn > 0) { e.spawn -= dt; if (e.spawn <= 0) { w.fx.puff(e.x, e.y, 7, w.room.b.floor[3], 46); e.sq = -3; } return; }
  e.fl -= dt; e.t += dt; e.sqv = (e.sqv ?? 0) + (-430 * e.sq - 15 * (e.sqv ?? 0)) * Math.min(dt, 0.02); e.sq = clamp(e.sq + e.sqv * Math.min(dt, 0.02), -5, 5); if (e.trap) e.trap = Math.max(0, e.trap - dt);
  if (e.poi > 0) { e.poiT -= dt; e.poiK -= dt; if (e.poiK <= 0) { e.poiK = 0.5; const p = e.last, dm = (1 + e.poi * 0.55) * (p?.st.dmg ?? 1) * (p && p.set('acido') >= 2 ? 1.5 : 1); w.hurt(e, dm, { p, quiet: true, c: 0xb8ea5a }); if (p?.lv('f_pilha') && Math.random() < 0.35) w.chain(e.x, e.y, 2, dm * 1.6, p, new Set([e.id])); w.fx.p({ x: e.x + (Math.random() - 0.5) * 12, y: e.y, z: 12, vz: 24, l: 0.5, s: 3, c: 0xb8ea5a }); if (e.hp <= 0) return; } if (e.poiT <= 0) e.poi = 0; }
  if (e.grab) return; if (e.k === 'dummy') { e.vx = e.vy = 0; return; }
  e.slow -= dt; e.hyp -= dt; e.stun -= dt; const tk = Math.exp(-dt * 7); e.vx *= tk; e.vy *= tk;
  if (e.boss) { updBoss(w, e, dt); return; }
  const p = w.target(e.x, e.y), mode = e.ghost ? 2 : e.fly ? 1 : 0; let mx = 0, my = 0;
  if (p && e.hyp <= 0 && e.stun <= 0) {
    const s = e.slow > 0 ? e.slowV : 1, q = dt * s * (e.champ === 'raiva' && e.hp < e.mhp * 0.6 ? 1.5 : 1), dx = p.x - e.x, dy = p.y - e.y, D = hyp(dx, dy) || 1; e.cd -= q; if (Math.abs(dx) > 4) e.dir = dx < 0 ? -1 : 1;
    const v = AI[e.k]?.(w, e, q, D, Math.atan2(dy, dx), p) ?? 0; if (v > 0) { const [a, b] = seek(w, e, p.x, p.y); mx = a * v; my = b * v; } else if (v < 0) { mx = (-dx / D) * -v; my = (-dy / D) * -v; } if (e.dx || e.dy) { mx = e.dx; my = e.dy; } mx *= s; my *= s;
    if (e.champ === 'raiva' && e.hp < e.mhp * 0.6) { mx *= 1.4; my *= 1.4; }
    // não empilha: empurra os vizinhos
    for (const o of w.en) if (o !== e && !o.grab && o.spawn <= 0 && !o.boss) { const ax = e.x - o.x, ay = e.y - o.y, l = hyp(ax, ay), m = (e.r + o.r) * 0.85; if (l < m && l > 0.1) { mx += (ax / l) * 40; my += (ay / l) * 40; } }
  }
  const b = w.move(e, (mx + e.vx) * dt, (my + e.vy) * dt, Math.min(7, e.r * 0.7), mode); if (b && (e.dx || e.dy)) { if (e.k === 'bat') { if (b & 1) e.dx *= -1; if (b & 2) e.dy *= -1; } else if (e.k === 'bull' && e.st === 2) { e.st = 3; e.cd = 1; e.dx = e.dy = 0; e.stun = 0.9; w.fx.shake(0.3); w.fx.puff(e.x, e.y, 8); sfx('brk'); } }
  if (e.touch && e.hyp <= 0 && e.stun <= 0) for (const q of w.players) if (q.vuln && hyp(q.x - e.x, (q.y - e.y) * 1.15) < e.r + 5) { q.hit(); e.vx -= Math.cos(Math.atan2(q.y - e.y, q.x - e.x)) * 120; }
}
/** Cada IA devolve a velocidade desejada na direção do jogador (negativa = foge). e.dx/dy forçam um rumo. */
const AI: Record<string, (w: World, e: Enemy, dt: number, D: number, a: number, p: Player) => number> = {
  fly(_w, e) { const q = Math.sin(e.t * 5 + e.id); e.dx = 0; e.dy = 0; e.z = 10 + Math.sin(e.t * 8) * 2; return e.sp * (1 + q * 0.35); },
  zombie(_w, e) { const h = (e.t * 1.5) % 1; e.z = h < 0.55 ? Math.sin((h / 0.55) * Math.PI) * 7 : 0; e.a = h < 0.55 ? 1 : 0; return h < 0.55 ? e.sp * 1.7 : 0; },
  mini(_w, e) { const h = (e.t * 2.2) % 1; e.z = h < 0.6 ? Math.sin((h / 0.6) * Math.PI) * 6 : 0; return h < 0.6 ? e.sp * 1.5 : 0; },
  slime(_w, e) { const h = (e.t * 1.1) % 1; e.z = h < 0.5 ? Math.sin((h / 0.5) * Math.PI) * 9 : 0; if (h > 0.5 && h < 0.56) e.sq = 1.6; return h < 0.5 ? e.sp * 2 : 0; },
  spit(w, e, _dt, D, a) { e.a = e.cd < 0.4 ? 1 : 0; if (e.cd <= 0) { e.cd = 1.9; E3(w, e, a, w.run.n > 2 || e.champ ? 3 : 1, 0.26, 122); } return e.a ? 0 : D < 100 ? -e.sp : D > 170 ? e.sp * 1.2 : 0; },
  plant(w, e, _dt, _D, a) { e.a = e.cd < 0.4 ? 1 : 0; if (e.cd <= 0) { e.cd = 2.1; e.st++; if (e.st & 1) for (let i = 0; i < 6; i++) w.eshoot(e.x, e.y, (i / 6) * TAU + e.st * 0.3, 88); else E3(w, e, a, 3, 0.2, 120); sfx('eshot'); } return 0; },
  snake(_w, e, _dt, _D, a) { const q = a + Math.sin(e.t * 5) * 1.1; e.a = Math.sin(e.t * 9) > 0.6 ? 1 : 0; if (e.st++ % 40 > 34) { e.dx = e.dy = 0; return e.sp * 0.7; } e.dx = Math.cos(q) * e.sp; e.dy = Math.sin(q) * e.sp; if (!_w.los(e.x, e.y, e.x + e.dx * 0.3, e.y + e.dy * 0.3, true)) { e.dx = e.dy = 0; return e.sp; } return 0; },
  bull(w, e, dt, D, a) {
    if (e.st === 0) { e.dx = e.dy = 0; e.a = 0; if (e.cd <= 0 && D < 190 && w.los(e.x, e.y, e.x + Math.cos(a) * D, e.y + Math.sin(a) * D, true)) { e.st = 1; e.cd = 0.55; e.a = 1; sfx('warn'); w.fx.say(e.x, e.y - 34, '!', C.red, 'big', 0.5); } return e.sp; }
    if (e.st === 1) { if (e.cd <= 0) { e.st = 2; e.cd = 0.75; e.dx = Math.cos(a) * 265; e.dy = Math.sin(a) * 265; } return 0; }
    if (e.st === 2) { e.a = 1; if (Math.random() < dt * 24) w.fx.puff(e.x, e.y, 1, w.room.b.floor[3]); if (e.cd <= 0) { e.st = 3; e.cd = 0.5; } return 0; } e.dx = e.dy = 0; if (e.cd <= 0) { e.st = 0; e.cd = 1.3; } return 0;
  },
  bomb(w, e, dt, D) { if (e.st === 0) { if (D < 46) { e.st = 1; e.cd = 0.75; sfx('warn'); w.warn(e.x, e.y, 48, 0.75, undefined, C.orange); } return e.sp; } e.a = 1; e.sq = Math.sin(e.t * 40) * 1.4; void dt; if (e.cd <= 0) { w.explode(e.x, e.y, 48, 14, undefined, { players: true }); e.hp = 0; w.fx.burst(e.x, e.y, 14, [C.orange, 0x363656], 150); } return 0; },
  mosq(w, e, dt, D, a) { if (e.st === 0) { const o = a + 1.57 * (e.id & 1 ? 1 : -1); e.dx = Math.cos(o) * e.sp + Math.cos(a) * (D > 95 ? e.sp : -e.sp * 0.5); e.dy = Math.sin(o) * e.sp + Math.sin(a) * (D > 95 ? e.sp : -e.sp * 0.5); e.a = 0; if (e.cd <= 0 && D < 150) { e.st = 1; e.cd = 0.4; e.a = 1; e.dx = e.dy = 0.01; sfx('warn'); } } else if (e.st === 1) { if (e.cd <= 0) { e.st = 2; e.cd = 0.42; e.dx = Math.cos(a) * 310; e.dy = Math.sin(a) * 310; } } else { if (Math.random() < dt * 30) w.fx.p({ x: e.x, y: e.y, z: 10, l: 0.25, s: 4, c: 0xff8a9a }); if (e.cd <= 0) { e.st = 0; e.cd = 1.7; e.a = 0; } } return 0; },
  rat(w, e, _dt, D, a) { e.a = e.cd < 0.35 ? 1 : 0; if (e.cd <= 0) { e.cd = 2.2; w.eshoot(e.x, e.y, a, 170, { r: 6, k: 2 }); sfx('eshot'); e.sq = -2; } if (e.a) { e.dx = e.dy = 0; return 0; } const o = a + 1.57 * (Math.sin(e.t * 0.9 + e.id) > 0 ? 1 : -1); if (D < 150 && w.los(e.x, e.y, e.x + Math.cos(o) * 24, e.y + Math.sin(o) * 24, true)) { e.dx = Math.cos(o) * e.sp; e.dy = Math.sin(o) * e.sp; return 0; } e.dx = e.dy = 0; return e.sp; },
  ghost(w, e, _dt, D, a) { e.z = 8 + Math.sin(e.t * 3) * 3; e.a = e.cd < 0.4 ? 1 : 0; if (e.cd <= 0) { e.cd = 2.5; E3(w, e, a, 2, 0.5, 82, { turn: 1.1, l: 3.6, k: 1 }); } return e.a ? 0 : D < 70 ? -e.sp : e.sp; },
  spider(w, e, _dt, D, a) { const m = Math.sin(e.t * 2.4 + e.id) > -0.2; e.a = e.cd < 0.3 ? 1 : 0; if (e.cd <= 0) { e.cd = 2.6; E3(w, e, a, 3, 0.3, 118); w.pools.push({ x: e.x, y: e.y, r: 22, l: 6, m: 6, k: 'web', t: 0, dmg: 0 }); } return m ? (D < 80 ? -e.sp * 1.3 : e.sp * 1.3) : 0; },
  bat(w, e, _dt, _D, a) { e.z = 14 + Math.sin(e.t * 7) * 3; if (e.st === 0) { e.st = 1; const q = a + (Math.random() - 0.5) * 1.6; e.dx = Math.cos(q) * e.sp; e.dy = Math.sin(q) * e.sp; e.cd = 1.2 + Math.random(); } e.a = e.cd < 0.25 ? 1 : 0; if (e.cd <= 0) { e.st = 0; if (Math.random() < 0.5) E3(w, e, a, 1, 0, 130, { wave: 60 }); } return 0; },
  snail(w, e, _dt, D) { if (e.st === 0) { e.inv = false; e.a = 0; if (e.cd <= 0 || (e.fl > 0 && e.cd < 1.2)) { e.st = 1; e.cd = 1.7; e.inv = true; e.a = 1; e.sq = 2; sfx('shield'); } return D > 40 ? e.sp : 0; } if (e.cd <= 0) { e.st = 0; e.cd = 2.8; e.inv = false; for (let i = 0; i < 8; i++) w.eshoot(e.x, e.y, (i / 8) * TAU, 100); sfx('eshot'); e.sq = -2; } return 0; },
  totem(w, e, _dt, _D, a) { if (e.st === 0) { e.a = 0; if (e.cd <= 0) { e.st = 1; e.cd = 0.85; e.a = 1; e.dx = 0; w.warn(e.x, e.y - 14, 5, 0.85, undefined, C.red, [a, 420, 1]); e.tm = a; sfx('warn'); } return 0; } if (e.cd <= 0) { const q = e.tm; laser(w, e.x, e.y - 14, q, 420, 7); e.st = 0; e.cd = 2.3; e.a = 0; e.sq = 2; } return 0; },
  skull(w, e, dt, D, a) { e.z = 10 + Math.sin(e.t * 5) * 3; if (Math.random() < dt * 5) w.pools.push({ x: e.x, y: e.y, r: 8, l: 1.5, m: 1.5, k: 'fire', t: 0, dmg: 0 }); e.a = e.cd < 0.4 ? 1 : 0; if (e.cd <= 0) { e.cd = 2.4; E3(w, e, a, 3, 0.36, 90, { acc: 0.9 }); } return e.a ? 0 : D < 60 ? -e.sp : e.sp; },
};
/** Laser instantâneo com faixa grossa. */
export function laser(w: World, x: number, y: number, a: number, len: number, width: number, c = 0xff5a4a) {
  let l = len; for (let i = 12; i < len; i += 8) if (w.hardWall(x + Math.cos(a) * i, y + Math.sin(a) * i)) { l = i; break; }
  w.tele.push({ x, y, r: width, l: 0.16, m: 0.16, c, line: [a, l, 2] }); sfx('zap'); w.fx.shake(0.16); for (const p of w.players) { const dx = p.x - x, dy = p.y - 5 - y, t = clamp(dx * Math.cos(a) + dy * Math.sin(a), 0, l); if (hyp(dx - Math.cos(a) * t, dy - Math.sin(a) * t) < width + 3) p.hit(); }
  w.fx.burst(x + Math.cos(a) * l, y + Math.sin(a) * l, 6, [c, 0xffffff], 90, { k: 1, s: 4 });
}
function updBoss(w: World, e: Enemy, dt: number) {
  const b = e.boss!; if (b.dying > 0 || b.intro > 0) { b.mv?.(dt); return; }
  const q = dt * (e.hyp > 0 ? 0.35 : 1) * (e.slow > 0 ? e.slowV : 1); if (e.stun > 0 && !e.z) return; const ph = e.hp < e.mhp * 0.33 ? 2 : e.hp < e.mhp * 0.66 ? 1 : 0; if (ph > b.phase) { b.phase = ph; w.fx.pop(0xffffff, 0.35); w.fx.ring(e.x, e.y, 130, C.red, 0.5, 6); sfx('roar'); w.fx.shake(0.6); w.drop('heart', e.x, e.y + 20, 1); }
  b.mv?.(q); b.wait -= q * ((w.run.heat ?? 0) >= 4 ? 1.25 : 1); let g = 0; while (b.wait <= 0 && g++ < 8) { const r = b.gen.next(); if (r.done) break; b.wait += Math.max(0.016, r.value); }
  if (e.touch && !b.hide) { const hs = b.seg ? [{ x: e.x, y: e.y }, ...b.seg] : [{ x: e.x, y: e.y }]; if (e.z < 14) for (const p of w.players) if (p.vuln) for (const h of hs) if (hyp(p.x - h.x, (p.y - h.y) * 1.2) < (b.seg ? 15 : e.r) + 4) { p.hit(); break; } }
}
