import { FROGS, type FrogDef } from '../data/frogs.ts';
import { ALL_MUTS, BASE, FAMS, FUSIONS, MUT, type Fam, type Stats } from '../data/mutations.ts';
import { RUNES } from '../data/meta.ts';
import { angDiff, clamp, hyp, TAU } from '../core/math.ts';
import { input, mouse, rumble } from '../core/input.ts';
import { S } from '../core/save.ts';
import { sfx, type Sfx } from '../core/audio.ts';
import type { Pose, Part_ } from '../gfx/frogs.ts';
import { C } from '../gfx/pal.ts';
import type { Enemy } from './enemy.ts';
import type { Item, Shot, World } from './world.ts';
import { unlock } from './progress.ts';

interface Tongue { on: boolean; a: number; len: number; max: number; back: boolean; en: Enemy[]; it: Item[] }
const COL: Record<string, number> = { cuspe: 0xa8f040, bolha: 0x7ad4fa, bomba: 0x9ac83c, girino: 0x5ae0b0, onda: 0xd878f8, lua: 0xffe45c, gota: 0x84ecb4, esporo: 0xe08cec };

export class Player {
  w: World; frog: number; idx: number; def: FrogDef; x = 0; y = 0; z = 0; vx = 0; vy = 0; hp = 1; mhp = 1; st: Stats = { ...BASE }; muts: Record<string, number> = {}; bonus = { dmg: 0, speed: 0, hp: 0 }; ova = false; ovaUsed = false;
  papo = 0; inv = 0; dead = false; jt = 0; jcd = 0; jch = 1; jx = 0; jy = 0; cd = 0; n = 0; aim = 0; dir = 1; look: [number, number] = [0, 0]; tg: Tongue = { on: false, a: 0, len: 0, max: 0, back: false, en: [], it: [] }; tcd = 0; sup = 0; supT = 0; foam = 0; sh = 0; moon = 0; moonT = 0; buff = 0; vk = 0; safe: [number, number] = [0, 0]; trail: [number, number][] = []; swim = false; ready = false;
  // animação
  hop = 0; sq = 0; mouth = 0; blink = 2; fl = 0; dmgN = 0; auraT = 0; boltT = 0; parts: Part_[] = []; sets: Partial<Record<Fam, number>> = {}; steps = 0; deadT = 0; frozen = false;
  constructor(w: World, frog: number, idx: number) { this.w = w; this.frog = frog; this.idx = idx; this.def = FROGS[frog]; this.recalc(); this.hp = this.mhp; }
  lv(id: string) { return this.muts[id] ?? 0; }
  set(f: Fam) { return this.sets[f] ?? 0; }
  get grounded() { return this.jt <= 0 && !this.dead; }
  get fly() { return this.frog === 5 || this.lv('asas') > 0; }
  get vuln() { return !this.dead && this.inv <= 0 && this.jt <= 0.03 && this.foam <= 0 && !(this.supT > 0 && this.frog === 2); }
  recalc() {
    const s: Stats = { ...BASE }, run = this.w.run, daily = run?.daily; const u = daily ? {} : S.ups;
    s.hp += this.def.hp + (u.hp ?? 0) + this.bonus.hp; s.dmg += (u.dmg ?? 0) * 0.08 + this.bonus.dmg; s.speed += (u.speed ?? 0) * 0.04 + this.bonus.speed; s.luck += (u.luck ?? 0) * 0.15; s.papo += (u.papo ?? 0) * 0.12;
    for (const r of run?.runes ?? []) RUNES.find((q) => q.id === r)?.ap?.(s);
    if (run?.runes.includes('r_vidro')) s.hp = Math.max(1, Math.ceil(s.hp / 2)); if (run?.pacts.includes('pressa')) s.rate += 0.18; if (run?.pacts.includes('instavel')) { s.dmg += 0.3; s.hp--; }
    this.sets = {}; this.parts = [];
    for (const m of ALL_MUTS) { const l = this.muts[m.id]; if (!l) continue; m.ap?.(s, l); this.sets[m.fam] = (this.sets[m.fam] ?? 0) + 1; if (m.part && !this.parts.includes(m.part)) this.parts.push(m.part); }
    if (this.set('faisca') >= 2) s.rate += 0.12; if (this.set('gosma') >= 2) { s.size += 0.2; s.knock += 0.5; } if (this.set('esporo') >= 2) s.minion += 0.3; if (this.set('sangue') >= 2) s.crit += 0.1; if (this.set('eco') >= 2) s.dmg += 0.12; if (this.set('eco') >= 4) s.multi++; if (this.set('sapeca') >= 2) s.speed += 0.1; if (this.set('sapeca') >= 4) s.jumps++;
    s.dmg = Math.max(0.2, s.dmg); s.tongueCd = Math.max(0.35, s.tongueCd); s.jumpCd = Math.max(0.35, s.jumpCd); this.st = s; const o = this.mhp; this.mhp = Math.max(1, s.hp); if (this.mhp > o) this.hp += this.mhp - o; this.hp = Math.min(this.hp, this.mhp);
    this.allies();
  }
  allies() {
    const w = this.w; if (!w.allies) return; const want = this.lv('girino') + (this.lv('mamae') ? 3 : 0) + (this.lv('f_cardume') ? 1 : 0) + (this.set('esporo') >= 4 ? 2 : 0);
    w.allies = w.allies.filter((a) => a.p !== this || a.tmp); for (let i = 0; i < want; i++) w.allies.push({ k: 'tad', x: this.x, y: this.y, l: 1, cd: i * 0.2, p: this, i, t: 0, tmp: false, fl: 0 }); if (this.lv('clone')) w.allies.push({ k: 'clone', x: this.x, y: this.y, l: 1, cd: 0, p: this, i: 0, t: 0, tmp: false, fl: 0 });
  }
  /** Ganha uma mutação. quiet: sem aplicar festa (runas, carregamento). */
  give(id: string, n = 1, quiet = false) {
    const m = MUT[id]; this.muts[id] = Math.min(m.max, this.lv(id) + n); const before = { ...this.sets }; this.recalc(); if (id === 'casca') this.heal(2, true); if (id === 'bolha') this.sh = Math.max(this.sh, this.lv('bolha')); if (id === 'ova') this.ova = true;
    if (!S.muts.includes(id)) S.muts.push(id); if (quiet) return;
    if (m.rar === 4) { if (!S.fusions.includes(id)) S.fusions.push(id); unlock(this.w, 'fusion'); sfx('fusion'); this.w.fx.pop(0xffffff, 0.8); this.w.fx.say(this.x, this.y - 44, 'FUSÃO!', 0xff8a3c, 'big', 1.6); this.w.fx.burst(this.x, this.y, 40, [0xff5a3c, 0xffd21c, 0xffffff], 170, { k: 1, s: 5 }); } else { sfx('level'); this.w.fx.burst(this.x, this.y, 18, [FAMS[m.fam].c, 0xffffff], 120, { k: 1, s: 4 }); }
    for (const f in this.sets) { const a = this.sets[f as Fam]!, b = before[f as Fam] ?? 0; for (const q of [2, 4]) if (a >= q && b < q) { this.w.fx.say(this.x, this.y - 60, `Linhagem ${FAMS[f as Fam].n} ${q}!`, FAMS[f as Fam].c, 'body', 2.2); if (q === 4) unlock(this.w, 'set4'); } }
    const c = Object.keys(this.muts).length; if (c >= 5) unlock(this.w, 'mut5'); if (c >= 15) unlock(this.w, 'mut15'); this.sq = -2;
  }
  get fusionsLeft() { return FUSIONS.filter((f) => !this.lv(f.id)); }
  place(x: number, y: number) { this.x = x; this.y = y; this.vx = this.vy = 0; this.jt = 0; this.z = 0; this.safe = [x, y]; this.tg.on = false; this.trail = []; }
  newRoom() { const c = this.w.run?.cell; this.jch = this.st.jumps; if (c && !c.done) { this.sh = Math.max(this.sh, this.lv('bolha') + (this.frog === 2 ? 1 : 0)); } this.supT = 0; this.foam = 0; this.inv = Math.max(this.inv, 0.7); }
  heal(n: number, quiet = false) { if (this.dead) return; const o = this.hp; this.hp = Math.min(this.mhp, this.hp + n); if (this.hp > o || !quiet) { sfx('heart'); this.w.fx.say(this.x, this.y - 34, '+' + n + ' ♥', 0xff7a7a, 'body', 1); this.w.fx.burst(this.x, this.y, 8, [0xff5a5a, 0xffc0c0], 60, { k: 1 }); } }
  addPapo(n: number) { if (this.supT > 0) return; const o = this.papo; this.papo = Math.min(100, this.papo + n * this.st.papo); if (this.papo >= 100 && o < 100) { sfx('croak'); this.w.fx.say(this.x, this.y - 36, 'PAPO CHEIO!', 0xffd21c, 'body', 1.2); } }
  hit(n = 1) {
    if (!this.vuln || this.w.leaving || this.frozen) return; const fx = this.w.fx;
    if (this.sh > 0) { this.sh--; this.inv = 0.9; sfx('shield'); fx.ring(this.x, this.y - 8, 30, 0x9ad4e8, 0.4, 4, false); fx.say(this.x, this.y - 30, 'BLOP!', 0x9ad4e8); return; }
    this.hp -= n; this.inv = 1.25; this.fl = 0.14; this.dmgN++; this.moon = 0; if (this.w.run) this.w.run.bossHit = true; sfx('hurt'); fx.shake(0.6); fx.hit(0.09); fx.pop(0xff2030, 0.35); fx.vig = 1; fx.burst(this.x, this.y, 14, [0xff4a4a, 0xffffff], 130); rumble(0.8, 200);
    if (this.lv('f_lesma')) { fx.ring(this.x, this.y, 80, 0x84ecb4, 0.4, 5); for (const e of this.w.around(this.x, this.y, 80)) { const a = Math.atan2(e.y - this.y, e.x - this.x); this.w.hurt(e, 22 * this.st.dmg, { p: this, kx: Math.cos(a) * 220, ky: Math.sin(a) * 220 }); e.slow = 3; e.slowV = 0.45; } }
    if (this.hp <= 0) this.die();
  }
  die() {
    const w = this.w; if (this.ova || (this.lv('ova') && !this.ovaUsed)) { if (this.ova && !this.lv('ova')) this.ova = false; this.ovaUsed = true; this.ova = false; this.hp = Math.min(this.mhp, 3); this.inv = 2.5; w.eb = []; sfx('fusion'); w.fx.say(this.x, this.y - 40, 'RENASCEU!', 0x84ecb4, 'big', 1.8); w.fx.ring(this.x, this.y, 150, 0x84ecb4, 0.6, 6); w.fx.pop(0x84ecb4, 0.6); return; }
    this.hp = 0; this.dead = true; this.deadT = 0; this.tg.on = false; sfx('die'); w.fx.shake(1); w.slowmo = 1.1; w.fx.burst(this.x, this.y, 30, [0xffffff, 0xb8ea5a], 160);
    if (w.players.every((p) => p.dead)) w.ui.over(false); else w.fx.say(this.x, this.y - 40, 'Limpe a sala pra reviver!', 0xffb0b0, 'body', 3);
  }
  revive(hp: number) { this.dead = false; this.hp = Math.min(this.mhp, hp); this.inv = 2; sfx('heart'); this.w.fx.ring(this.x, this.y, 40, 0x84ecb4, 0.5, 4); }

  mkShot(k: string, x: number, y: number, a: number, sp: number, dmg: number, o: Partial<Shot> = {}): Shot {
    const st = this.st, l = (o.l ?? 0.8) * (o.ally ? 1 : st.range); return { x, y, vx: Math.cos(a) * sp * (o.ally ? 1 : st.shot), vy: Math.sin(a) * sp * (o.ally ? 1 : st.shot), z: 9, vz: 0, r: 4, dmg, k, pierce: o.ally ? 0 : st.pierce, bounce: o.ally ? 0 : st.bounce, p: this, hit: new Set(), proc: true, home: o.ally ? 0 : this.lv('olho') * 2.6, t: 0, c: COL[k] ?? 0xffffff, big: false, split: false, ally: false, grow: this.lv('f_canhao') && !o.ally ? 5 : 0, ...o, l, ml: l };
  }
  /** Um ataque completo da boca. m = multiplicador; proc = se conta pra efeitos de contagem. */
  attack(ang: number, m = 1, ox = this.x, oy = this.y, proc = true) {
    const w = this.w, st = this.st, k = this.def.w, D = this.dmg() * m, N = 1 + st.multi, z = st.size, x = ox + Math.cos(ang) * 9, y = oy + Math.sin(ang) * 6, add = (s: Shot) => { s.proc = proc; w.shots.push(s); };
    const each = (sp: number, f: (a: number, i: number) => void) => { for (let i = 0; i < N; i++) f(ang + (i - (N - 1) / 2) * sp, i); if (this.lv('traseiro') && proc) this.attackOne(ang + Math.PI, m * (0.4 + this.lv('traseiro') * 0.3)); };
    if (proc) sfx(k as Sfx);
    if (k === 'cuspe') { const big = proc && this.n % 5 === 0; each(0.14, (a) => add(this.mkShot('cuspe', x, y, a, 330, D * (big ? 2 : 1), { r: (big ? 8 : 4.4) * z, l: 0.72, big }))); }
    if (k === 'bolha') each(0.3, (a) => add(this.mkShot('bolha', x, y, a + (Math.random() - 0.5) * 0.34, 330 + Math.random() * 60, D, { r: (4.4 + Math.random() * 1.6) * z, l: 0.62 })));
    if (k === 'bomba') { const d = input.players[this.idx].stick && !this.w.camp ? this.bombDist(ang) : clamp(hyp(mouse.x + w.cx - ox, mouse.y + w.cy + 8 - oy), 40, 210 * st.range); const T = 0.46 + d / 520; each(0.24, (a) => add(this.mkShot('bomba', x, y, a, d / T / st.shot, D, { r: 6 * z, l: 3, z: 12, vz: 260 * T - 12 / T }))); }
    if (k === 'girino') { const n = 3 + st.multi, b = this.lv('traseiro'); for (let i = 0; i < n; i++) add(this.mkShot('girino', x, y, ang + (i - (n - 1) / 2) * 0.32, 225, D, { r: 3.8 * z, l: 1.35, home: 5.5 + this.lv('olho') * 2 })); if (b && proc) this.attackOne(ang + Math.PI, m * (0.4 + b * 0.3)); }
    if (k === 'onda') each(0.3, (a) => add(this.mkShot('onda', x, y, a, 250, D, { r: 9 * z, l: 0.72 + st.pierce * 0.08, pierce: 99, home: this.lv('olho') * 1.4 })));
    if (k === 'lua') each(0.36, (a) => add(this.mkShot('lua', x, y, a, 300, D, { r: 7 * z, l: 0.95, pierce: 99, home: this.lv('olho') * 1.2 })));
    if (k === 'chicote') for (let i = 0; i < N; i++) { if (i) setTimeout(() => { if (!this.dead && !w.leaving) this.whip(ang + (i & 1 ? 0.5 : -0.5) * Math.ceil(i / 2), D * 0.7, ox, oy, i & 1 ? -1 : 1, proc); }, i * 70); else { this.whip(ang, D, ox, oy, this.n & 1 ? 1 : -1, proc); if (this.lv('traseiro') && proc) this.whip(ang + Math.PI, D * (0.4 + this.lv('traseiro') * 0.3), ox, oy, 1, false); } }
  }
  attackOne(ang: number, m: number) { const s = this.st.multi; this.st.multi = 0; const t = this.muts.traseiro; this.muts.traseiro = 0; this.attack(ang, m, this.x, this.y, false); this.st.multi = s; this.muts.traseiro = t; }
  bombDist(a: number) { const e = this.w.nearest(this.x + Math.cos(a) * 90, this.y + Math.sin(a) * 90, 110); return e ? clamp(hyp(e.x - this.x, e.y - this.y), 40, 230) : 130; }
  dmg() { let d = this.def.dmg * this.st.dmg; if (this.lv('pistola')) d *= 1 + (this.mhp - this.hp) * 0.07 * this.lv('pistola'); return d; }
  whip(a: number, d: number, x: number, y: number, dir: number, proc: boolean) {
    const w = this.w, R = 74 * this.st.range * (0.75 + this.st.size * 0.25) * (1 + this.st.bounce * 0.12), arc = 2 + this.st.pierce * 0.25; w.fx.slash(x, y - 6, a, R * 0.86, arc, 0xff8aa8, dir); w.fx.slash(x, y - 6, a, R * 0.62, arc, 0xf4607c, dir);
    for (const e of w.around(x, y, R)) if (Math.abs(angDiff(a, Math.atan2(e.y - y, e.x - x))) < arc / 2 + 0.2 || hyp(e.x - x, e.y - y) < e.r + 16) this.onHit(e, d, e.x, e.y, Math.atan2(e.y - y, e.x - x), { proc });
    for (const b of w.eb) if (hyp(b.x - x, b.y - y) < R && Math.abs(angDiff(a, Math.atan2(b.y - y, b.x - x))) < arc / 2 + 0.1) { b.l = 0; w.fx.burst(b.x, b.y, 4, 0xffa0b8, 70); this.addPapo(0.6); }
    for (const q of w.room.props) if (q.hp < 1e8 && hyp(q.x - x, q.y - y) < R && Math.abs(angDiff(a, Math.atan2(q.y - y, q.x - x))) < arc / 2 + 0.2) w.breakProp(q, this);
  }
  /** Fim de um tiro (parede, alcance ou último alvo). */
  shotEnd(s: Shot) {
    const w = this.w; if (s.ally) return; if (s.k === 'bolha') { w.fx.ring(s.x, s.y - 8, 13 * this.st.size, 0xb0ecff, 0.2, 2, false); for (const e of w.around(s.x, s.y, 14 * this.st.size)) if (!s.hit.has(e.id)) w.hurt(e, s.dmg * 0.5, { p: this }); } else w.fx.burst(s.x, s.y, 4, s.c, 60);
    if (this.lv('poca') && s.proc) this.pool(s.x, s.y);
  }
  pool(x: number, y: number, l = 2 + this.lv('poca')) { const w = this.w; if (w.wall(x, y)) return; const near = w.pools.find((q) => q.k === 'acid' && hyp(q.x - x, q.y - y) < 14); if (near) { near.l = Math.max(near.l, l); near.r = Math.min(26, near.r + 0.6); return; } if (w.pools.filter((q) => q.k === 'acid').length > 26) return; w.pools.push({ x, y, r: 15 * Math.sqrt(this.st.size), l, m: l, k: 'acid', t: 0.1, dmg: 2 * this.st.dmg * (1 + (w.run?.n ?? 0) * 0.15), p: this }); }
  bombLand(s: Shot) { const w = this.w, r = 38 * this.st.size * (1 + this.st.pierce * 0.1); for (const e of w.around(s.x, s.y, r)) this.onHit(e, s.dmg, e.x, e.y, Math.atan2(e.y - s.y, e.x - s.x), { proc: s.proc }); w.explode(s.x, s.y, r, 0.01, this, { c: 0xb8ea5a }); if (this.lv('poca')) this.pool(s.x, s.y); if (s.bounce > 0) { const q = this.mkShot('bomba', s.x, s.y, Math.atan2(s.vy, s.vx), 90, s.dmg * (this.lv('f_pinball') ? 1.2 : 0.6), { r: s.r * 0.8, l: 2, z: 4, vz: 150, bounce: s.bounce - 1, proc: false }); w.shots.push(q); } }
  /** Venenos e lentidões, sem dano. */
  status(e: Enemy) { if (this.lv('baba') || this.set('acido') >= 4) if (this.set('acido') >= 4 || Math.random() < 0.25 + this.lv('baba') * 0.2) this.w.poison(e, 1 + this.lv('baba') * 0.5, this); if (this.lv('meleca')) { e.slow = 2; e.slowV = 1 - (0.15 + this.lv('meleca') * 0.2) * (e.boss ? 0.4 : 1); } }
  /** Acerto direto: é aqui que as builds acontecem. */
  onHit(e: Enemy, dmg: number, x: number, y: number, a: number, o: { proc: boolean; shot?: Shot }) {
    const w = this.w, st = this.st, f = o.proc ? 1 : 0.4, ally = o.shot?.ally; let d = dmg; const crit = !ally && Math.random() < st.crit; if (crit) d *= st.critMul;
    if (e.poi > 0 && this.lv('derrete')) d *= 1 + this.lv('derrete') * 0.2; if (e.slow > 0 && this.set('gosma') >= 4) d *= 1.35; if (e.hyp > 0) d *= 1.5;
    const kb = 55 * st.knock * (o.shot?.k === 'bolha' ? 0.5 : 1); w.hurt(e, d, { p: this, kx: Math.cos(a) * kb, ky: Math.sin(a) * kb, crit }); w.fx.burst(x, y, 3, o.shot?.c ?? 0xffa0b8, 70); if (ally) return;
    this.status(e); if (o.proc) this.addPapo(Math.min(2.2, 5.2 / this.def.rate));
    if (this.lv('meia') && Math.random() < (0.15 + this.lv('meia') * 0.12) * f) w.chain(e.x, e.y, 2 + (this.set('faisca') >= 4 ? 2 : 0), d * 0.4, this, new Set([e.id]));
    if (this.lv('volatil') && o.shot && o.shot.k !== 'bomba') { const R = 28 * st.size; w.fx.ring(x, y, R, 0x3cbc94, 0.24, 3); for (const q of w.around(x, y, R)) if (q !== e) w.hurt(q, d * (0.2 + this.lv('volatil') * 0.15), { p: this, quiet: true }); }
    if (crit && this.lv('f_cururu')) w.explode(e.x, e.y, 34, d * 0.45, this, { c: C.red, quiet: true });
    if (this.lv('coral') && o.proc && !(o.shot?.split)) { if (o.shot) o.shot.split = true; for (let i = -1; i <= 1; i++) { const s = this.mkShot('gota', x, y, a + i * 0.7 + (i ? 0 : Math.PI), 260, dmg * 0.4, { r: 3.4 * st.size, l: 0.5, proc: false, split: true, c: 0xff9ac8 }); s.hit.add(e.id); w.shots.push(s); } }
  }
  onKill(e: Enemy, crit: boolean) {
    const w = this.w; this.addPapo(1.5); if (!w.run) return;
    const v = this.lv('vampiro'); if (v && ++this.vk >= 34 - v * 8) { this.vk = 0; this.heal(1); } if (crit && this.set('sangue') >= 4 && Math.random() < 0.08) this.heal(1);
    const m = this.lv('cogumelo'), pr = (m ? 0.08 + m * 0.08 : 0) + (this.frog === 4 ? 0.12 : 0); if (Math.random() < pr && w.allies.filter((a) => a.k === 'mush').length < 10 && !w.liq(e.x, e.y)) { const l = 7 * (this.lv('mamae') ? 2 : 1); w.allies.push({ k: 'mush', x: e.x, y: e.y, l, cd: 0.3, p: this, i: 0, t: 0, tmp: true, fl: 0 }); w.fx.puff(e.x, e.y, 6, 0xe08cec); }
    const c = this.lv('contagio'); if (c && e.poi > 0) { const R = 40 + c * 14; w.explode(e.x, e.y, R, (5 + e.poi * 1.5) * this.st.dmg, this, { c: C.lime, quiet: true }); for (const q of w.around(e.x, e.y, R)) if (q !== e) w.poison(q, 2, this); }
  }
  superGo() {
    const w = this.w, fx = w.fx; this.papo = 0; sfx('super'); fx.shake(0.5); fx.hit(0.12); fx.pop(0xffd21c, 0.4); fx.ring(this.x, this.y, 70, 0xffd21c, 0.45, 6); fx.say(this.x, this.y - 46, this.def.sup.toUpperCase() + '!', 0xffd21c, 'big', 1.5); this.inv = Math.max(this.inv, 0.8); rumble(0.6, 250);
    if (this.lv('bateria')) for (const e of w.en) if (e.spawn <= 0) { fx.zap(this.x, this.y - 10, e.x, e.y - 8); w.hurt(e, 18 * this.lv('bateria') * this.st.dmg, { p: this, c: 0xfff08c }); }
    const D = this.def.id; this.supT = { croak: 2.2, bubbles: 4, boi: 0.75, dart: 3.5, micelio: 0.3, zoio: 0.3, nene: 6 }[D] ?? 1; this.sup = 0;
    if (D === 'bubbles') this.foam = 4; if (D === 'micelio') for (let i = 0; i < 6; i++) w.allies.push({ k: 'tad', x: this.x, y: this.y, l: 10, cd: i * 0.1, p: this, i: 10 + i, t: 0, tmp: true, fl: 0 }); if (D === 'zoio') { fx.ring(this.x, this.y, 260, 0xd878f8, 0.8, 8); for (const e of w.en) { e.hyp = e.boss ? 2 : 5; w.eb = []; } }
  }
  superTick(dt: number) {
    const w = this.w, D = this.def.id, d = this.dmg(); this.supT -= dt; this.sup += dt;
    if (D === 'croak') { this.auraT += dt * 26; while (this.auraT >= 1) { this.auraT--; for (const o of [0, Math.PI]) w.shots.push(this.mkShot('cuspe', this.x, this.y, this.sup * 9 + o, 300, d * 0.9, { r: 5 * this.st.size, l: 0.9, proc: false })); sfx('cuspe'); } }
    if (D === 'bubbles') { this.foam = this.supT; for (const e of w.around(this.x, this.y, 46)) { const a = Math.atan2(e.y - this.y, e.x - this.x); e.vx += Math.cos(a) * 900 * dt / e.mass; e.vy += Math.sin(a) * 900 * dt / e.mass; } this.auraT += dt * 5; if (this.auraT >= 1) { this.auraT--; for (const e of w.around(this.x, this.y, 60)) w.hurt(e, d * 1.6, { p: this }); } if (this.supT <= 0) { w.explode(this.x, this.y, 90, d * 8, this, { c: 0x7ad4fa }); } }
    if (D === 'boi') { const t = this.sup / 0.75; this.z = Math.sin(Math.min(1, t) * Math.PI) * 60; if (this.supT <= 0) { this.z = 0; w.explode(this.x, this.y, 120 * Math.sqrt(this.st.size), d * 5.5, this, { c: 0xffc040, proc: true }); w.eb = []; w.fx.shake(0.9); this.sq = 3; for (const e of w.around(this.x, this.y, 140)) e.stun = Math.max(e.stun, e.boss ? 0.4 : 1.2); } }
    if (D === 'dart') { this.auraT += dt * 13; while (this.auraT >= 1) { this.auraT--; const e = w.nearest(this.x, this.y, 120); const a = e ? Math.atan2(e.y - this.y, e.x - this.x) : Math.random() * TAU; this.whip(a, d * 0.7, this.x, this.y, Math.random() < 0.5 ? 1 : -1, false); sfx('chicote'); } }
    if (D === 'nene') { const a = this.sup * 5, R = 58; const mx = this.x + Math.cos(a) * R, my = this.y + Math.sin(a) * R * 0.8; for (const e of w.around(mx, my, 24)) if (e.tm < w.t) { e.tm = w.t + 0.25; this.onHit(e, d * 1.6, e.x, e.y, a + 1.57, { proc: false }); } w.eb = w.eb.filter((b) => hyp(b.x - mx, b.y - my) > 26); }
  }
  tongueGo() { this.tg = { on: true, a: this.aim, len: 8, max: 92 * this.st.tongue, back: false, en: [], it: [] }; this.tcd = 0.8 * this.st.tongueCd; sfx('tongue'); this.mouth = 0.3; }
  tongueTick(dt: number) {
    const t = this.tg, w = this.w; if (!t.on) return; t.len += (t.back ? -620 : 760) * dt * (this.lv('linguao') ? 1.1 : 1); const cap = this.lv('f_aspirador') ? 4 : 1;
    if (!t.back && t.len >= t.max) t.back = true; const tx = this.x + Math.cos(t.a) * t.len, ty = this.y + Math.sin(t.a) * t.len;
    if (!t.back) {
      if (w.hardWall(tx, ty)) t.back = true; for (const b of w.eb) if (hyp(b.x - tx, b.y - ty) < 13) { b.l = 0; this.addPapo(1.5); w.fx.burst(b.x, b.y, 4, 0xffa0b8, 60); }
      for (const e of w.around(tx, ty, 9)) {
        if (t.en.includes(e) || e.tm > w.t) continue; if (!e.boss && !e.inv && e.k !== 'dummy' && ENEMY_EAT(e, this.st.swallow)) { t.en.push(e); e.grab = this; if (t.en.length >= cap) { t.back = true; break; } }
        else { e.tm = w.t + 0.3; this.onHit(e, 5 * this.st.dmg + this.def.dmg * 0.4, e.x, e.y, t.a, { proc: false }); if (!e.boss) { e.stun = Math.max(e.stun, 0.45); e.vx -= Math.cos(t.a) * 160 / e.mass; e.vy -= Math.sin(t.a) * 160 / e.mass; } this.addPapo(3); t.back = true; break; }
      }
      for (const q of w.room.props) if (q.hp < 1e8 && hyp(q.x - tx, q.y - ty) < 13) { w.breakProp(q, this); t.back = true; break; }
    }
    for (const i of w.items) if (!t.it.includes(i) && hyp(i.x - tx, i.y - ty) < 18) t.it.push(i); for (const i of t.it) { i.x = tx; i.y = ty; i.pull = i.k !== 'heart' || this.hp < this.mhp; i.t = Math.max(i.t, 0.4); } for (const e of t.en) { e.x = tx; e.y = ty; }
    if (t.back && t.len <= 8) { t.on = false; for (const e of t.en) this.swallow(e); }
  }
  swallow(e: Enemy) { const w = this.w; e.grab = null; if (e.hp <= 0) return; S.st.swallows++; sfx('gulp'); this.sq = 3; this.mouth = 0; this.addPapo(16); w.fx.say(this.x, this.y - 32, ['GLUP!', 'NHAC!', 'HMMM!', 'BURP!'][(Math.random() * 4) | 0], 0xffb0c4, 'body', 0.8); if (this.lv('guloso') && Math.random() < 0.1) this.heal(1); if (this.frog === 3) this.buff = 3; if (e.k === 'slime') e.k = 'mini'; if (e.k === 'bomb') e.k = 'fly'; if (e.champ === 'bomba') e.champ = 'veloz'; e.x = this.x; e.y = this.y; w.kill(e, this); }

  update(dt: number) {
    const w = this.w, I = input.players[this.idx], st = this.st; this.inv -= dt; this.fl -= dt; this.mouth -= dt; this.cd -= dt; this.tcd -= dt; this.buff -= dt; this.moonT -= dt; if (this.moonT <= 0) this.moon = 0; this.sq += (0 - this.sq) * (1 - Math.exp(-dt * 11)); this.blink -= dt; if (this.blink < -0.12) this.blink = 1.5 + Math.random() * 3;
    if (this.dead) { this.deadT += dt; return; } if (this.frozen) { this.vx = this.vy = 0; return; }
    // mira
    if (I.stick) { let a = Math.atan2(I.ay, I.ax); if (S.o.assist) { let b: Enemy | null = null, bd = 0.42; for (const e of w.en) { if (e.spawn > 0 || e.inv) continue; const d = hyp(e.x - this.x, e.y - this.y); if (d > 240) continue; const q = Math.abs(angDiff(a, Math.atan2(e.y - this.y, e.x - this.x))); if (q < bd) { bd = q; b = e; } } if (b) a = Math.atan2(b.y - this.y, b.x - this.x); } this.aim = a; this.look = [Math.cos(a) * 28, Math.sin(a) * 20]; }
    else { const mx = mouse.x + w.cx, my = mouse.y + w.cy + 8; this.aim = Math.atan2(my - this.y, mx - this.x); this.look = [clamp((mouse.x - 320) * 0.17, -60, 60), clamp((mouse.y - 180) * 0.17, -40, 40)]; }
    this.dir = Math.cos(this.aim) < -0.08 ? -1 : Math.cos(this.aim) > 0.08 ? 1 : this.dir;
    // movimento
    let sp = this.def.sp * st.speed * (this.buff > 0 ? 1.3 : 1) * (this.supT > 0 && this.frog === 3 ? 1.25 : 1); this.swim = false; const jumping = this.jt > 0 || (this.supT > 0 && this.frog === 2);
    if (!jumping) { const L = w.liq(this.x, this.y); if (L && !this.fly) { if (w.room.b.hurt && !this.lv('refluxo')) { const [sx, sy] = this.safe; w.fx.burst(this.x, this.y, 14, w.room.b.liq[3], 100); sfx('splash'); this.hit(); this.inv = Math.max(this.inv, 0.5); const [a, b] = w.freeNear(sx, sy); this.x = a; this.y = b; this.jt = 0; } else { if (!this.swim && Math.random() < dt * 7) w.fx.ring(this.x, this.y, 12, w.room.b.liq[3], 0.5, 1); this.swim = true; sp *= 0.86; } } else if (!L) { this.safe = [this.x, this.y]; } if (!this.fly) for (const q of w.pools) if ((q.k === 'web' || q.k === 'honey') && hyp(q.x - this.x, (q.y - this.y) * 1.5) < q.r) { sp *= q.k === 'web' ? 0.55 : 0.5; break; } if (!this.fly && w.tile(this.x, this.y) === 3 && w.spikeT > 0.62) this.hit(); }
    const mv = hyp(I.mx, I.my) > 0.1; let tx = I.mx * sp, ty = I.my * sp; if (this.jt > 0) { tx = this.jx * sp * 1.65; ty = this.jy * sp * 1.65; } const k = 1 - Math.exp(-dt * (this.jt > 0 ? 24 : 17)); this.vx += (tx - this.vx) * k; this.vy += (ty - this.vy) * k; w.move(this, this.vx * dt, this.vy * dt, 6, 1);
    this.trail.push([this.x, this.y]); if (this.trail.length > 40) this.trail.shift();
    if (mv && this.jt <= 0) { const o = this.hop; this.hop = (this.hop + dt * (2.1 + sp / 110)) % 1; if (o > this.hop && !this.swim && !this.fly) { w.fx.puff(this.x, this.y, 2, w.room.b.floor[3], 16); } } else if (this.hop > 0) { this.hop += dt * 4; if (this.hop >= 1) this.hop = 0; }
    // pulo
    if (this.jch < st.jumps) { this.jcd -= dt; if (this.jcd <= 0) { this.jch++; this.jcd = 0.95 * st.jumpCd; } }
    if (I.p.jump && this.jch > 0 && this.jt <= 0.08 && !(this.supT > 0 && this.frog === 2)) { this.jch--; if (this.jcd <= 0) this.jcd = 0.95 * st.jumpCd; this.jt = 0.42; const l = hyp(I.mx, I.my); if (l > 0.1) { this.jx = I.mx / l; this.jy = I.my / l; } else { this.jx = this.jy = 0; } sfx('jump'); this.sq = -3; w.fx.puff(this.x, this.y, 5); this.steps = 0; }
    if (this.jt > 0) { this.jt -= dt; this.z = Math.sin(clamp(1 - this.jt / 0.42, 0, 1) * Math.PI) * 22; if (this.lv('refluxo')) { this.steps -= dt; if (this.steps <= 0) { this.steps = 0.07; this.pool(this.x, this.y, 3); } } if (this.jt <= 0) this.land(); } else if (!(this.supT > 0 && this.frog === 2)) this.z = this.fly ? 3 + Math.sin(w.t * 3 + this.idx) * 1.6 : 0;
    // ataque
    const rate = this.def.rate * st.rate * (this.buff > 0 ? 1.3 : 1) * (1 + this.moon * 0.08);
    if (I.h.fire && this.cd <= 0 && !(this.supT > 0 && (this.frog === 0 || this.frog === 3))) {
      this.cd = Math.max(this.cd + 1 / rate, 0.02); this.n++; this.mouth = 0.13; this.sq = 1.4; this.attack(this.aim); if (this.frog !== 1) w.fx.kick(this.aim + Math.PI, this.frog === 2 ? 4 : 1.2);
      for (const a of w.allies) if (a.k === 'clone' && a.p === this) this.attackClone(a.x, a.y);
      if (this.lv('megafone') && Math.random() < 0.15 + this.lv('megafone') * 0.15) setTimeout(() => { if (!this.dead && !w.leaving) { this.attack(this.aim, 0.8, this.x, this.y, false); w.fx.say(this.x, this.y - 28, 'olha o ovo!', 0xff9ac8, 'tiny', 0.5); } }, 110);
      if (this.lv('esporos') && this.n % 5 === 0) for (let i = 0; i <= this.lv('esporos'); i++) w.shots.push(this.mkShot('esporo', this.x, this.y, Math.random() * TAU, 170, 4.5 * st.dmg, { r: 3.5, l: 1.6, home: 6, proc: false, ally: true }));
      if (this.lv('tomada') && this.n % 12 === 0) { const s = new Set<number>(); for (let i = 0; i < 6; i++) { const e = w.nearest(this.x, this.y, 260, s); if (!e) break; s.add(e.id); w.fx.zap(this.x, this.y - 10, e.x, e.y - 8); w.hurt(e, 13 * st.dmg, { p: this, c: 0xfff08c }); } sfx('zap'); }
    }
    if (this.cd < 0) this.cd = 0;
    if (I.p.tongue && this.tcd <= 0 && !this.tg.on) this.tongueGo(); this.tongueTick(dt);
    if (I.p.special) { if (this.papo >= 100) this.superGo(); else sfx('nope'); } if (this.supT > 0) this.superTick(dt);
    if (this.lv('bafo')) { this.boltT += dt; if (this.boltT > 0.6) { this.boltT = 0; for (const e of w.around(this.x, this.y, 40 + this.lv('bafo') * 14)) w.poison(e, 0.7 * this.lv('bafo'), this); } }
    if (this.lv('pararaio')) { this.auraP += dt; if (this.auraP > 4.2 - this.lv('pararaio') * 0.8) { const c = w.en.filter((e) => e.spawn <= 0 && !e.inv && hyp(e.x - this.x, e.y - this.y) < 280); if (c.length) { this.auraP = 0; const e = c[(Math.random() * c.length) | 0]; w.fx.zap(e.x + 20, e.y - 190, e.x, e.y - 8); w.explode(e.x, e.y, 26, 20 * st.dmg, this, { c: C.yellow, quiet: true }); sfx('zap'); w.fx.pop(0xfff8c0, 0.12); } } }
    // interação
    let na = null, nd = 1e9; for (const a of w.acts) { if (a.hidden || (a.on && !a.on())) continue; const d = hyp(a.x - this.x, a.y + 4 - this.y); if (d < a.r && d < nd) { nd = d; na = a; } } w.near[this.idx] = na; if (na && I.p.interact) na.use(this);
  }
  auraP = 0;
  attackClone(x: number, y: number) { const e = this.w.nearest(x, y, 200); this.attack(e ? Math.atan2(e.y - y, e.x - x) : this.aim, 0.45, x, y, false); }
  land() {
    const w = this.w; this.z = 0; this.jt = 0; this.sq = 2.6; sfx(w.liq(this.x, this.y) ? 'splash' : 'land'); w.fx.puff(this.x, this.y, 4);
    if (this.frog === 1) for (let i = 0; i < 8; i++) w.shots.push(this.mkShot('bolha', this.x, this.y, (i / 8) * TAU, 260, this.dmg(), { r: 5 * this.st.size, l: 0.5, proc: false }));
    const c = this.lv('pulochoque'); if (c) { const R = (52 + c * 8) * (this.lv('f_trovao') ? 1.7 : 1); w.fx.ring(this.x, this.y, R, C.yellow, 0.35, 5); sfx('zap'); for (const e of w.around(this.x, this.y, R)) { w.fx.zap(this.x, this.y, e.x, e.y - 6); w.hurt(e, (10 + c * 10) * this.st.dmg, { p: this, c: 0xfff08c }); } }
  }
  pose(): Pose {
    const air = this.z > 7 && !this.fly || this.jt > 0; const h = this.hop > 0 ? Math.sin(this.hop * Math.PI) : 0; let q = this.sq + (air ? -1 : this.hop > 0 ? (this.hop < 0.18 || this.hop > 0.85 ? 1.5 : -h) : Math.sin(this.w.t * 3 + this.idx) > 0.3 ? 0.6 : 0); q = clamp(Math.round(q), -2, 3);
    return { sq: q, mouth: this.tg.on || this.mouth > 0 ? 2 : 0, blink: this.blink < 0 ? 1 : 0, back: Math.sin(this.aim) < -0.62, legs: air || h > 0.55 ? 1 : 0, eyes: this.dead ? 3 : this.inv > 0.9 && this.fl > -0.3 ? 4 : this.papo >= 100 ? 1 : 0, throat: 0 };
  }
}
const ENEMY_EAT = (e: Enemy, th: number) => e.hp / e.mhp <= th || (e.mhp < 9 && !e.champ);
