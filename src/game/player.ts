import { FROGS, type FrogDef } from '../data/frogs.ts';
import { ALL_MUTS, BASE, FAMS, FUSIONS, MUT, SHOT_TINT, type Fam, type Stats } from '../data/mutations.ts';
import { RUNES } from '../data/meta.ts';
import { angDiff, clamp, hyp, TAU } from '../core/math.ts';
import { hint, input, mouse, rumble } from '../core/input.ts';
import { S } from '../core/save.ts';
import { sfx, type Sfx } from '../core/audio.ts';
import { LOOKS, type Pose, type Part_ } from '../gfx/frogs.ts';
import { C, mix } from '../gfx/pal.ts';
import { ACT_T, act, face, octGap, octOf, type Act } from '../gfx/acts.ts';
import { COSTUME } from '../gfx/costumes.ts';
import type { Enemy } from './enemy.ts';
import type { Item, Shot, World } from './world.ts';
import { unlock } from './progress.ts';

interface Tongue { on: boolean; a: number; len: number; max: number; back: boolean; en: Enemy[]; it: Item[] }
const COL: Record<string, number> = { cuspe: 0xa8f040, bolha: 0x7ad4fa, bomba: 0x9ac83c, girino: 0x5ae0b0, onda: 0xd878f8, lua: 0xffe45c, gota: 0x84ecb4, esporo: 0xe08cec };

export class Player {
  w: World; frog: number; idx: number; def: FrogDef; x = 0; y = 0; z = 0; vx = 0; vy = 0; hp = 1; mhp = 1; st: Stats = { ...BASE }; muts: Record<string, number> = {}; bonus = { dmg: 0, speed: 0, hp: 0 }; ova = false; ovaUsed = false;
  papo = 0; inv = 0; dead = false; jt = 0; jcd = 0; jch = 1; jx = 0; jy = 0; cd = 0; n = 0; aim = 0; dir = 1; look: [number, number] = [0, 0]; tg: Tongue = { on: false, a: 0, len: 0, max: 0, back: false, en: [], it: [] }; tcd = 0; sup = 0; supT = 0; foam = 0; sh = 0; moon = 0; moonT = 0; buff = 0; vk = 0; safe: [number, number] = [0, 0]; trail: [number, number][] = []; swim = false; ready = false;
  // animação
  /** molas: amassado, inclinação do corpo e cabeça que balança atrasada */ sqv = 0; lean = 0; leanV = 0; hx = 0; hy = 0; hvx = 0; hvy = 0; hs = 0; hsv = 0; walk = 0; jb = 0; still = 0; hold = 0; shadowT = 0; ownT = 0; ownT2 = 0; tint = 0; ghosts: { x: number; y: number; l: number }[] = []; gored = new Set<number>();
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
    for (const m of ALL_MUTS) { const l = this.muts[m.id]; if (!l) continue; m.ap?.(s, l); this.sets[m.fam] = (this.sets[m.fam] ?? 0) + 1; }
    // roupas na ordem em que foram pegas; a última que tinge manda na cor do tiro
    this.tint = 0; for (const k in this.muts) if (this.muts[k]) { if (COSTUME[k]) this.parts.push(k); if (SHOT_TINT[k]) this.tint = SHOT_TINT[k]; }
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
    const c = Object.keys(this.muts).length; if (c >= 5) unlock(this.w, 'mut5'); if (c >= 15) unlock(this.w, 'mut15'); this.sq = -5; this.hvy = -160; this.w.fx.puff(this.x, this.y, 8);
  }
  get fusionsLeft() { return FUSIONS.filter((f) => !this.lv(f.id)); }
  place(x: number, y: number) { this.x = x; this.y = y; this.vx = this.vy = 0; this.jt = 0; this.z = 0; this.safe = [x, y]; this.tg.on = false; this.trail = []; }
  newRoom() { const c = this.w.run?.cell; this.jch = this.st.jumps; if (c && !c.done) { this.sh = Math.max(this.sh, this.lv('bolha') + (this.frog === 2 ? 1 : 0)); } this.supT = 0; this.foam = 0; this.inv = Math.max(this.inv, 0.7); this.ghosts = [];
    const j = this.lv('m_jorge'); if (j && c && !c.done) for (let i = 0; i <= j; i++) { const [x, y] = this.w.freeNear(this.x + Math.cos(i * 2.4) * 34, this.y + Math.sin(i * 2.4) * 26); this.mush(x, y, 16); } }
  mush(x: number, y: number, l: number) { this.w.allies.push({ k: 'mush', x, y, l, cd: 0.3 + Math.random() * 0.3, p: this, i: 0, t: 0, tmp: true, fl: 0 }); this.w.fx.puff(x, y, 6, 0xe08cec); }
  heal(n: number, quiet = false) { if (this.dead) return; const o = this.hp; this.hp = Math.min(this.mhp, this.hp + n); if (this.hp > o || !quiet) { sfx('heart'); this.w.fx.say(this.x, this.y - 34, '+' + n + ' ♥', 0xff7a7a, 'body', 1); this.w.fx.burst(this.x, this.y, 8, [0xff5a5a, 0xffc0c0], 60, { k: 1 }); } }
  addPapo(n: number) { if (this.supT > 0) return; const o = this.papo; this.papo = Math.min(100, this.papo + n * this.st.papo); if (this.papo >= 100 && o < 100) { sfx('croak'); this.w.fx.say(this.x, this.y - 36, input.device === 'touch' || this.idx ? 'PAPO CHEIO!' : `PAPO CHEIO! Aperte ${hint('special')}`, 0xffd21c, 'body', 1.8); } }
  hit(n = 1) {
    if (!this.vuln || this.w.leaving || this.frozen) return; const fx = this.w.fx;
    if (this.sh > 0) { this.sh--; this.inv = 0.9; sfx('shield'); fx.ring(this.x, this.y - 8, 30, 0x9ad4e8, 0.4, 4, false); fx.say(this.x, this.y - 30, 'BLOP!', 0x9ad4e8); return; }
    if (this.lv('n_naninha') && Math.random() < this.lv('n_naninha') * 0.18) { this.inv = 0.9; sfx('shield'); fx.say(this.x, this.y - 34, 'nem doeu!', 0x8fe0fa, 'body', 0.9); fx.puff(this.x, this.y, 8, 0x8fe0fa); return; }
    this.hp -= n; this.sq = 5; this.hvy = -140; this.hvx = (Math.random() - 0.5) * 200; this.inv = 1.25; this.fl = 0.14; this.dmgN++; this.moon = 0; if (this.w.run) this.w.run.bossHit = true; sfx('hurt'); fx.shake(0.6); fx.hit(0.09); fx.pop(0xff2030, 0.35); fx.vig = 1; fx.burst(this.x, this.y, 14, [0xff4a4a, 0xffffff], 130); rumble(0.8, 200);
    if (this.lv('f_lesma')) { fx.ring(this.x, this.y, 80, 0x84ecb4, 0.4, 5); for (const e of this.w.around(this.x, this.y, 80)) { const a = Math.atan2(e.y - this.y, e.x - this.x); this.w.hurt(e, 22 * this.st.dmg, { p: this, kx: Math.cos(a) * 220, ky: Math.sin(a) * 220 }); e.slow = 3; e.slowV = 0.45; } }
    if (this.hp <= 0) this.die();
  }
  die() {
    const w = this.w; if (this.ova || (this.lv('ova') && !this.ovaUsed)) { if (this.ova && !this.lv('ova')) this.ova = false; this.ovaUsed = true; this.ova = false; this.hp = Math.min(this.mhp, 3); this.inv = 2.5; w.eb = []; sfx('fusion'); w.fx.say(this.x, this.y - 40, 'RENASCEU!', 0x84ecb4, 'big', 1.8); w.fx.ring(this.x, this.y, 150, 0x84ecb4, 0.6, 6); w.fx.pop(0x84ecb4, 0.6); return; }
    this.hp = 0; this.dead = true; this.deadT = 0; this.tg.on = false; for (const e of this.tg.en) e.grab = null; this.tg.en = []; sfx('die'); w.fx.shake(1); w.slowmo = 1.1; w.fx.burst(this.x, this.y, 30, [0xffffff, 0xb8ea5a], 160);
    if (w.players.every((p) => p.dead)) w.ui.over(false); else w.fx.say(this.x, this.y - 40, 'Limpe a sala pra reviver!', 0xffb0b0, 'body', 3);
  }
  revive(hp: number) { this.dead = false; this.hp = Math.min(this.mhp, hp); this.inv = 2; sfx('heart'); this.w.fx.ring(this.x, this.y, 40, 0x84ecb4, 0.5, 4); }

  mkShot(k: string, x: number, y: number, a: number, sp: number, dmg: number, o: Partial<Shot> = {}): Shot {
    const st = this.st, l = (o.l ?? 0.8) * (o.ally ? 1 : st.range); return { x, y, vx: Math.cos(a) * sp * (o.ally ? 1 : st.shot), vy: Math.sin(a) * sp * (o.ally ? 1 : st.shot), z: 9, vz: 0, r: 4, dmg, k, pierce: o.ally ? 0 : st.pierce, bounce: o.ally ? 0 : st.bounce, p: this, hit: new Set(), proc: true, home: o.ally ? 0 : this.lv('olho') * 2.6, t: 0, c: this.tint && !o.ally ? mix(COL[k] ?? 0xffffff, this.tint, 0.72) : (COL[k] ?? 0xffffff), big: false, split: false, ally: false, grow: this.lv('f_canhao') && !o.ally ? 5 : 0, ...o, l, ml: l };
  }
  /** Um ataque completo da boca. m = multiplicador; proc = se conta pra efeitos de contagem. */
  attack(ang: number, m = 1, ox = this.x, oy = this.y, proc = true) {
    const w = this.w, st = this.st, k = this.def.w, D = this.dmg() * m, N = 1 + st.multi, z = st.size, x = ox + Math.cos(ang) * 9, y = oy + Math.sin(ang) * 6, add = (s: Shot) => { s.proc = proc; w.shots.push(s); };
    const each = (sp: number, f: (a: number, i: number) => void) => { for (let i = 0; i < N; i++) f(ang + (i - (N - 1) / 2) * sp, i); if (this.lv('traseiro') && proc) this.attackOne(ang + Math.PI, m * (0.4 + this.lv('traseiro') * 0.3)); };
    if (proc) sfx(k as Sfx);
    if (k === 'cuspe') { const big = proc && this.n % (5 - this.lv('c_catarro')) === 0, ma = big && this.lv('c_raiz') > 0; each(0.14, (a) => add(this.mkShot('cuspe', x, y, a, 330, D * (big ? 2 : 1), { r: (big ? 8 : 4.4) * z, l: 0.72, big, ...(ma ? { pierce: 99 } : {}) }))); if (big) { this.hs = 0.5; w.fx.kick(ang + Math.PI, 3); } }
    if (k === 'bolha') each(0.3, (a) => add(this.mkShot('bolha', x, y, a + (Math.random() - 0.5) * 0.34, 330 + Math.random() * 60, D, { r: (4.4 + Math.random() * 1.6) * z, l: 0.62 * (1 + this.lv('b_snorkel') * 0.28), grow: this.lv('b_snorkel') * 4 + (this.lv('f_canhao') ? 5 : 0) }))); if (k === 'bolha' && proc && this.lv('b_banho') && this.n % 14 === 0) { add(this.mkShot('bolhao', x, y, ang, 95, D * 7, { r: 17 * z, l: 2.2, pierce: 99, bounce: 0, grow: 0, c: 0xffc0d8 })); sfx('super'); this.hs = 0.6; }
    if (k === 'bomba') { const d = input.players[this.idx].stick && !this.w.camp ? this.bombDist(ang) : clamp(hyp(mouse.x + w.cx - ox, mouse.y + w.cy + 8 - oy), 40, 210 * st.range); const T = 0.46 + d / 520; each(0.24, (a) => add(this.mkShot('bomba', x, y, a, d / T / st.shot, D, { r: 6 * z, l: 3, z: 12, vz: 260 * T - 12 / T }))); }
    if (k === 'girino') { const n = 3 + st.multi + this.lv('m_extra'), b = this.lv('traseiro'); for (let i = 0; i < n; i++) add(this.mkShot('girino', x, y, ang + (i - (n - 1) / 2) * 0.32, 225, D, { r: 3.8 * z, l: 1.35, home: 5.5 + this.lv('olho') * 2 })); if (b && proc) this.attackOne(ang + Math.PI, m * (0.4 + b * 0.3)); }
    if (k === 'onda') { const go = (q: number, hole = false) => each(0.3, (a, i) => add(this.mkShot('onda', x, y, a, hole ? 120 : 250, D * q, { r: 9 * z, l: (0.72 + st.pierce * 0.08) * (hole ? 2 : 1), pierce: 99, home: this.lv('olho') * 1.4, big: hole && i === Math.floor((N - 1) / 2) }))); go(1, proc && this.lv('z_cosmico') > 0 && this.n % 4 === 0); const e = this.lv('z_eco'); if (e && proc) w.after(0.16, () => { if (!this.dead) go(e * 0.35); }); }
    if (k === 'lua') each(0.36, (a) => add(this.mkShot('lua', x, y, a, 300, D, { r: 7 * z, l: 0.95, pierce: 99, home: this.lv('olho') * 1.2 }))); if (k === 'lua' && proc && this.lv('n_gemea')) add(this.mkShot('lua', x, y, ang + Math.PI, 300, D * 0.8, { r: 6 * z, l: 0.95, pierce: 99 }));
    if (k === 'chicote' && proc) { const c = this.lv('d_corte'), n = this.lv('d_shuriken'); if (c) w.after(0.11, () => { if (!this.dead) this.whip(ang, D * c * 0.35, this.x, this.y, this.n & 1 ? -1 : 1, false, 0xe8f4ff); }); if (n && this.n % 3 === 0) for (let i = 0; i <= n; i++) add(this.mkShot('estrela', x, y, ang + (i - n / 2) * 0.2, 400, D * 0.7, { r: 5 * z, l: 0.7, pierce: 3 + st.pierce })); }
    if (k === 'chicote') for (let i = 0; i < N; i++) { if (i) w.after(i * 0.07, () => { if (!this.dead) this.whip(ang + (i & 1 ? 0.5 : -0.5) * Math.ceil(i / 2), D * 0.7, ox, oy, i & 1 ? -1 : 1, proc); }); else { this.whip(ang, D, ox, oy, this.n & 1 ? 1 : -1, proc); if (this.lv('traseiro') && proc) this.whip(ang + Math.PI, D * (0.4 + this.lv('traseiro') * 0.3), ox, oy, 1, false); } }
  }
  attackOne(ang: number, m: number) { const s = this.st.multi; this.st.multi = 0; const t = this.muts.traseiro; this.muts.traseiro = 0; this.attack(ang, m, this.x, this.y, false); this.st.multi = s; this.muts.traseiro = t; }
  bombDist(a: number) { const e = this.w.nearest(this.x + Math.cos(a) * 90, this.y + Math.sin(a) * 90, 110); return e ? clamp(hyp(e.x - this.x, e.y - this.y), 40, 230) : 130; }
  dmg() { let d = this.def.dmg * this.st.dmg; if (this.lv('pistola')) d *= 1 + (this.mhp - this.hp) * 0.07 * this.lv('pistola'); return d; }
  whip(a: number, d: number, x: number, y: number, dir: number, proc: boolean, c = 0) {
    const w = this.w, mil = this.lv('d_mil') > 0, R = 74 * this.st.range * (0.75 + this.st.size * 0.25) * (1 + this.st.bounce * 0.12) * (mil ? 1.25 : 1), arc = mil ? TAU : 2 + this.st.pierce * 0.25, c1 = c || (this.tint ? mix(0xff8aa8, this.tint, 0.6) : 0xff8aa8); w.fx.slash(x, y - 6, a, R * 0.86, arc, c1, dir); w.fx.slash(x, y - 6, a, R * 0.62, arc, mix(c1, 0xc03060, 0.4), dir);
    for (const e of w.around(x, y, R)) if (Math.abs(angDiff(a, Math.atan2(e.y - y, e.x - x))) < arc / 2 + 0.2 || hyp(e.x - x, e.y - y) < e.r + 16) this.onHit(e, d, e.x, e.y, Math.atan2(e.y - y, e.x - x), { proc });
    for (const b of w.eb) if (hyp(b.x - x, b.y - y) < R && Math.abs(angDiff(a, Math.atan2(b.y - y, b.x - x))) < arc / 2 + 0.1) { b.l = 0; w.fx.burst(b.x, b.y, 4, 0xffa0b8, 70); this.addPapo(0.6); }
    for (const q of w.room.props) if (q.hp < 1e8 && hyp(q.x - x, q.y - y) < R && Math.abs(angDiff(a, Math.atan2(q.y - y, q.x - x))) < arc / 2 + 0.2) w.breakProp(q, this);
  }
  /** Fim de um tiro (parede, alcance ou último alvo). */
  shotEnd(s: Shot) {
    const w = this.w; if (s.ally) return; if (s.big && s.k === 'cuspe' && this.lv('c_raiz')) for (let i = 0; i < 8; i++) w.shots.push(this.mkShot('cuspe', s.x - s.vx * 0.02, s.y - s.vy * 0.02, (i / 8) * TAU, 280, s.dmg * 0.3, { r: 3.6 * this.st.size, l: 0.4, proc: false }));
    if (s.k === 'girino' && this.lv('m_nuvem')) { const R = 26 * this.st.size; w.fx.puff(s.x, s.y, 7, 0xe08cec, 46); for (const e of w.around(s.x, s.y, R)) w.hurt(e, s.dmg * (0.25 + this.lv('m_nuvem') * 0.2), { p: this, quiet: true, c: 0xe08cec }); }
    if (s.k === 'bolhao') { w.explode(s.x, s.y, s.r * 3, s.dmg, this, { c: 0xffc0d8, proc: true }); return; }
    if (s.k === 'bolha') { w.fx.ring(s.x, s.y - 8, 13 * this.st.size, 0xb0ecff, 0.2, 2, false); for (const e of w.around(s.x, s.y, 14 * this.st.size)) if (!s.hit.has(e.id)) w.hurt(e, s.dmg * 0.5, { p: this }); } else w.fx.burst(s.x, s.y, 4, s.c, 60);
    if (this.lv('poca') && s.proc) this.pool(s.x, s.y);
  }
  pool(x: number, y: number, l = 2 + this.lv('poca')) { const w = this.w; if (w.wall(x, y)) return; const near = w.pools.find((q) => q.k === 'acid' && hyp(q.x - x, q.y - y) < 14); if (near) { near.l = Math.max(near.l, l); near.r = Math.min(26, near.r + 0.6); return; } if (w.pools.filter((q) => q.k === 'acid').length > 26) return; w.pools.push({ x, y, r: 15 * Math.sqrt(this.st.size), l, m: l, k: 'acid', t: 0.1, dmg: 2 * this.st.dmg * (1 + (w.run?.n ?? 0) * 0.15), p: this }); }
  bombLand(s: Shot) { const w = this.w, mini = s.split, r = (mini ? 24 : 38) * this.st.size * (1 + this.st.pierce * 0.1 + this.lv('o_chumbo') * 0.18 + this.lv('volatil') * 0.12); for (const e of w.around(s.x, s.y, r)) this.onHit(e, s.dmg, e.x, e.y, Math.atan2(e.y - s.y, e.x - s.x), { proc: s.proc }); w.explode(s.x, s.y, r, 0.01, this, { c: 0xb8ea5a }); if (this.lv('poca') && !mini) this.pool(s.x, s.y);
    if (this.lv('o_vulcao')) this.lava(s.x, s.y, mini ? 11 : 17); const f = this.lv('o_filhote'); if (f && !mini) for (let i = 0; i <= f; i++) this.bomblet(s.x, s.y, Math.random() * TAU, s.dmg * 0.35, 60 + Math.random() * 40);
    if (s.bounce > 0) { const q = this.mkShot('bomba', s.x, s.y, Math.atan2(s.vy, s.vx), 90, s.dmg * (this.lv('f_pinball') ? 1.2 : 0.6), { r: s.r * 0.8, l: 2, z: 4, vz: 150, bounce: s.bounce - 1, proc: false }); w.shots.push(q); } }
  bomblet(x: number, y: number, a: number, d: number, sp: number) { this.w.shots.push(this.mkShot('bomba', x, y, a, sp, d, { r: 3.6 * this.st.size, l: 2, z: 5, vz: 170, bounce: 0, proc: false, split: true, home: 0 })); }
  lava(x: number, y: number, r: number) { const w = this.w; if (w.wall(x, y) || w.pools.filter((q) => q.k === 'lava').length > 18) return; w.pools.push({ x, y, r: r * Math.sqrt(this.st.size), l: 2.6, m: 2.6, k: 'lava', t: 0.1, dmg: this.dmg() * 0.28, p: this }); }
  /** Venenos e lentidões, sem dano. */
  status(e: Enemy) { if (this.lv('baba') || this.set('acido') >= 4) if (this.set('acido') >= 4 || Math.random() < 0.25 + this.lv('baba') * 0.2) this.w.poison(e, 1 + this.lv('baba') * 0.5, this); if (this.lv('meleca')) { e.slow = 2; e.slowV = 1 - (0.15 + this.lv('meleca') * 0.2) * (e.boss ? 0.4 : 1); }
    const sb = this.lv('b_sabao'); if (sb) { e.slow = Math.max(e.slow, 1.4); e.slowV = Math.min(e.slowV, 1 - (0.12 + sb * 0.12) * (e.boss ? 0.4 : 1)); } if (this.lv('d_veneno')) this.w.poison(e, 1.5, this); }
  /** Acerto direto: é aqui que as builds acontecem. */
  onHit(e: Enemy, dmg: number, x: number, y: number, a: number, o: { proc: boolean; shot?: Shot }) {
    const w = this.w, st = this.st, f = o.proc ? 1 : 0.4, ally = o.shot?.ally; let d = dmg; const crit = !ally && (Math.random() < st.crit || (o.proc && this.shadowT < 0 && !o.shot)); if (crit) d *= st.critMul;
    if (e.poi > 0 && this.lv('derrete')) d *= 1 + this.lv('derrete') * 0.2; if (e.slow > 0 && this.set('gosma') >= 4) d *= 1.35; if (e.hyp > 0) d *= 1.5;
    const kb = 55 * st.knock * (o.shot?.k === 'bolha' ? 0.5 : 1); w.hurt(e, d, { p: this, kx: Math.cos(a) * kb, ky: Math.sin(a) * kb, crit }); w.fx.burst(x, y, 3, o.shot?.c ?? 0xffa0b8, 70); if (ally) return;
    this.status(e); if (o.proc) this.addPapo(Math.min(2.2, 5.2 / this.def.rate));
    if (this.lv('meia') && Math.random() < (0.15 + this.lv('meia') * 0.12) * f) w.chain(e.x, e.y, 2 + (this.set('faisca') >= 4 ? 2 : 0), d * 0.4, this, new Set([e.id]));
    if (o.proc && !e.boss && !e.inv) { const pr = this.lv('b_prisao'), hy = this.lv('z_olhar'); if (pr && o.shot?.k === 'bolha' && Math.random() < pr * 0.07) { e.trap = 1.8; e.stun = Math.max(e.stun, 1.8); sfx('shield'); } if (hy && Math.random() < hy * 0.12) e.hyp = Math.max(e.hyp, 2); }
    if (this.frog === 3 && o.proc && this.lv('poca') && !o.shot) this.pool(e.x, e.y);
    if (this.lv('volatil') && (o.shot ? o.shot.k !== 'bomba' : this.frog === 3 && o.proc)) { const R = 28 * st.size; w.fx.ring(x, y, R, 0x3cbc94, 0.24, 3); for (const q of w.around(x, y, R)) if (q !== e) w.hurt(q, d * (0.2 + this.lv('volatil') * 0.15), { p: this, quiet: true }); }
    if (crit && this.lv('f_cururu')) w.explode(e.x, e.y, 34, d * 0.45, this, { c: C.red, quiet: true });
    if (this.lv('coral') && o.proc && !(o.shot?.split)) { if (o.shot) o.shot.split = true; for (let i = -1; i <= 1; i++) { const s = this.mkShot('gota', x, y, a + i * 0.7 + (i ? 0 : Math.PI), 260, dmg * 0.4, { r: 3.4 * st.size, l: 0.5, proc: false, split: true, c: 0xff9ac8 }); s.hit.add(e.id); w.shots.push(s); } }
  }
  onKill(e: Enemy, crit: boolean) {
    const w = this.w; this.addPapo(1.5); if (!w.run) return;
    const v = this.lv('vampiro'); if (v && ++this.vk >= 34 - v * 8) { this.vk = 0; this.heal(1); } if (crit && this.set('sangue') >= 4 && Math.random() < 0.08) this.heal(1);
    const m = this.lv('cogumelo'), pr = (m ? 0.08 + m * 0.08 : 0) + (this.frog === 4 ? 0.12 : 0); if (Math.random() < pr && w.allies.filter((a) => a.k === 'mush').length < 10 && !w.liq(e.x, e.y)) { const l = 7 * (this.lv('mamae') ? 2 : 1); this.mush(e.x, e.y, l); }
    const c = this.lv('contagio'); if (c && e.poi > 0) { const R = 40 + c * 14; w.explode(e.x, e.y, R, (5 + e.poi * 1.5) * this.st.dmg, this, { c: C.lime, quiet: true }); for (const q of w.around(e.x, e.y, R)) if (q !== e) w.poison(q, 2, this); }
  }
  superGo() {
    const w = this.w, fx = w.fx; this.papo = 0; sfx('super'); fx.shake(0.5); fx.hit(0.12); fx.pop(0xffd21c, 0.4); fx.ring(this.x, this.y, 70, 0xffd21c, 0.45, 6); fx.say(this.x, this.y - 46, this.def.sup.toUpperCase() + '!', 0xffd21c, 'big', 1.5); this.inv = Math.max(this.inv, 0.8); rumble(0.6, 250);
    if (this.lv('bateria')) for (const e of w.en) if (e.spawn <= 0) { fx.zap(this.x, this.y - 10, e.x, e.y - 8); w.hurt(e, 18 * this.lv('bateria') * this.st.dmg, { p: this, c: 0xfff08c }); }
    const D = this.def.id; this.supT = { croak: 2.2, bubbles: 4, boi: 0.75, dart: 3.5, micelio: 0.3, zoio: 0.3, nene: 6 }[D] ?? 1; this.sup = 0; if (D === 'croak') this.spin = 2.2; // só a metralhadora, que atira em volta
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
    const w = this.w, I = input.players[this.idx], st = this.st; this.inv -= dt; this.fl -= dt; this.mouth -= dt; this.cd -= dt; this.tcd -= dt; this.buff -= dt; this.moonT -= dt; if (this.moonT <= 0) this.moon = 0; this.springs(dt); this.blink -= dt; if (this.blink < -0.12) this.blink = 1.5 + Math.random() * 3;
    if (this.dead) { this.deadT += dt; return; } if (this.frozen) { this.vx = this.vy = 0; return; }
    // mira
    if (I.auto) { const e = this.autoTarget(); if (e) this.aim = Math.atan2(e.y - this.y, e.x - this.x); else if (hyp(I.mx, I.my) > 0.1) { const d = angDiff(this.aim, Math.atan2(I.my, I.mx)); this.aim += d * (1 - Math.exp(-dt * 16)); } if (I.autofire && e && this.hasLos(e)) I.h.fire = true; this.look = [Math.cos(this.aim) * (e ? 24 : 34), Math.sin(this.aim) * (e ? 16 : 22)]; }
    else if (I.stick) { let a = Math.atan2(I.ay, I.ax); if (S.o.assist) { let b: Enemy | null = null, bd = 0.42; for (const e of w.en) { if (e.spawn > 0 || e.inv) continue; const d = hyp(e.x - this.x, e.y - this.y); if (d > 240) continue; const q = Math.abs(angDiff(a, Math.atan2(e.y - this.y, e.x - this.x))); if (q < bd) { bd = q; b = e; } } if (b) a = Math.atan2(b.y - this.y, b.x - this.x); } this.aim = a; this.look = [Math.cos(a) * 28, Math.sin(a) * 20]; }
    else { const mx = mouse.x + w.cx, my = mouse.y + w.cy + 8; this.aim = Math.atan2(my - this.y, mx - this.x); this.look = [clamp((mouse.x - 320) * 0.17, -60, 60), clamp((mouse.y - 180) * 0.17, -40, 40)]; }
    this.dir = Math.cos(this.aim) < -0.08 ? -1 : Math.cos(this.aim) > 0.08 ? 1 : this.dir;
    // movimento
    let sp = this.def.sp * st.speed * (this.buff > 0 ? 1.3 : 1) * (this.supT > 0 && this.frog === 3 ? 1.25 : 1); this.swim = false; const jumping = this.jt > 0 || (this.supT > 0 && this.frog === 2);
    if (!jumping) { const L = w.liq(this.x, this.y); if (L && !this.fly) { if (w.room.b.hurt && !this.lv('refluxo')) { const [sx, sy] = this.safe; w.fx.burst(this.x, this.y, 14, w.room.b.liq[3], 100); sfx('splash'); this.hit(); this.inv = Math.max(this.inv, 0.5); const [a, b] = w.freeNear(sx, sy); this.x = a; this.y = b; this.jt = 0; } else { if (!this.swim && Math.random() < dt * 7) w.fx.ring(this.x, this.y, 12, w.room.b.liq[3], 0.5, 1); this.swim = true; sp *= 0.86; } } else if (!L) { this.safe = [this.x, this.y]; } if (!this.fly) for (const q of w.pools) if ((q.k === 'web' || q.k === 'honey') && hyp(q.x - this.x, (q.y - this.y) * 1.5) < q.r) { sp *= q.k === 'web' ? 0.55 : 0.5; break; } if (!this.fly && w.tile(this.x, this.y) === 3 && w.spikeT > 0.62) this.hit(); }
    const mv = hyp(I.mx, I.my) > 0.1; let tx = I.mx * sp, ty = I.my * sp; if (this.jt > 0) { tx = this.jx * sp * 1.65; ty = this.jy * sp * 1.65; } const k = 1 - Math.exp(-dt * (this.jt > 0 ? 26 : mv ? 21 : 10)); const ovx = this.vx, ovy = this.vy; this.vx += (tx - this.vx) * k; this.vy += (ty - this.vy) * k; w.move(this, this.vx * dt, this.vy * dt, 6, 1);
    // a cabeça fica pra trás quando arranca e passa do ponto quando freia
    this.hvx -= (this.vx - ovx) * 0.62; this.hvy -= (this.vy - ovy) * 0.34; this.leanV += (this.vx - ovx) * 0.022; this.still = mv ? 0 : this.still + dt; this.turning(dt, mv);
    this.trail.push([this.x, this.y]); if (this.trail.length > 40) this.trail.shift();
    if (mv && this.jt <= 0) { const o = this.hop; this.hop = (this.hop + dt * (2.5 + sp / 72)) % 1; if (o > this.hop) { this.walk ^= 1; this.sq = Math.max(this.sq, 1.5); this.hvy += 26; if (!this.swim && !this.fly) w.fx.puff(this.x, this.y, 2, w.room.b.floor[3], 16); } } else if (this.hop > 0) { this.hop += dt * 5; if (this.hop >= 1) { this.hop = 0; this.sq = 1.4; } }
    // pulo
    if (this.jch < st.jumps) { this.jcd -= dt; if (this.jcd <= 0) { this.jch++; this.jcd = 0.95 * st.jumpCd; } }
    if (I.p.jump) this.jb = 0.15; this.jb -= dt; // apertou um tiquinho antes de cair? vale
    if (this.jb > 0 && this.jch > 0 && this.jt <= 0.05 && !(this.supT > 0 && this.frog === 2)) { this.jch--; if (this.jcd <= 0) this.jcd = 0.95 * st.jumpCd; this.jb = 0; this.jt = JT; this.gored.clear(); this.ghosts = []; const l = hyp(I.mx, I.my); if (l > 0.1) { this.jx = I.mx / l; this.jy = I.my / l; } else { this.jx = this.jy = 0; } sfx('jump'); this.sq = -5.5; this.sqv = -30; this.hvy = 90; w.fx.puff(this.x, this.y, 7); this.steps = 0; }
    if (this.jt > 0) { this.jt -= dt; this.z = Math.sin(clamp(1 - this.jt / JT, 0, 1) * Math.PI) * 25; const G = this.ghosts, gl = G[G.length - 1]; if (!gl || hyp(gl.x - this.x, gl.y - this.y + this.z) > 13) G.push({ x: this.x, y: this.y - this.z, l: 0.22 });
      const ch = this.lv('o_chifrada'); if (ch) for (const e of w.around(this.x, this.y, 15)) if (!this.gored.has(e.id)) { this.gored.add(e.id); const a = Math.atan2(this.vy, this.vx); this.onHit(e, this.dmg() * (0.9 + ch * 0.6), e.x, e.y, a, { proc: false }); e.vx += Math.cos(a) * 260 / e.mass; e.vy += Math.sin(a) * 260 / e.mass; w.fx.burst(e.x, e.y, 10, [0xff7a1c, 0xffd21c], 140, { k: 1, s: 4 }); w.fx.shake(0.2); w.fx.hit(0.04); }
      if (this.lv('refluxo')) { this.steps -= dt; if (this.steps <= 0) { this.steps = 0.07; this.pool(this.x, this.y, 3); } } if (this.jt <= 0) this.land(); } else if (!(this.supT > 0 && this.frog === 2)) this.z = this.fly ? 3 + Math.sin(w.t * 3 + this.idx) * 1.6 : 0;
    // ataque
    const rate = this.def.rate * st.rate * (this.buff > 0 ? 1.3 : 1) * (1 + this.moon * 0.08) * (1 + Math.min(1, this.hold / 2) * this.lv('c_metralha') * 0.35) * (this.still > 0.45 ? 1 + this.lv('m_raiz') * 0.3 : 1); this.hold = I.h.fire ? this.hold + dt : Math.max(0, this.hold - dt * 3);
    if (this.still > 0.45 && this.lv('m_raiz') && Math.random() < dt * 8) w.fx.p({ x: this.x + (Math.random() - 0.5) * 24, y: this.y, vz: 24, l: 0.6, s: 2, c: 0x9ac85a });
    if (I.h.fire && this.cd <= 0 && !(this.supT > 0 && (this.frog === 0 || this.frog === 3))) {
      this.cd = Math.max(this.cd + 1 / rate, 0.02); this.n++; this.mouth = 0.13; const hv = this.frog === 2 ? 2.4 : this.frog === 1 ? 0.45 : 1, sh = this.shadowT > 0 ? 1 + this.lv('d_sombra') * 0.7 : 1; this.sq = Math.max(this.sq, 1.3 * hv); this.hs = Math.max(this.hs, 0.26 * hv); this.hvx -= Math.cos(this.aim) * 85 * hv; this.hvy -= Math.sin(this.aim) * 60 * hv; this.vx -= Math.cos(this.aim) * 26 * hv; this.vy -= Math.sin(this.aim) * 26 * hv; if (sh > 1) { this.shadowT = -1; w.fx.ring(this.x, this.y, 34, 0x8a6cff, 0.25, 4); w.fx.pop(0x8a6cff, 0.12); } this.attack(this.aim, sh); this.shadowT = Math.max(0, this.shadowT); if (this.frog !== 1) w.fx.kick(this.aim + Math.PI, this.frog === 2 ? 4 : 1.2);
      for (const a of w.allies) if (a.k === 'clone' && a.p === this) this.attackClone(a.x, a.y);
      if (this.lv('megafone') && Math.random() < 0.15 + this.lv('megafone') * 0.15) w.after(0.11, () => { if (!this.dead) { this.attack(this.aim, 0.8, this.x, this.y, false); w.fx.say(this.x, this.y - 28, 'olha o ovo!', 0xff9ac8, 'tiny', 0.5); } });
      if (this.lv('esporos') && this.n % 5 === 0) for (let i = 0; i <= this.lv('esporos'); i++) w.shots.push(this.mkShot('esporo', this.x, this.y, Math.random() * TAU, 170, 4.5 * st.dmg, { r: 3.5, l: 1.6, home: 6, proc: false, ally: true }));
      if (this.lv('tomada') && this.n % 12 === 0) { const s = new Set<number>(); for (let i = 0; i < 6; i++) { const e = w.nearest(this.x, this.y, 260, s); if (!e) break; s.add(e.id); w.fx.zap(this.x, this.y - 10, e.x, e.y - 8); w.hurt(e, 13 * st.dmg, { p: this, c: 0xfff08c }); } sfx('zap'); }
    }
    if (this.cd < 0) this.cd = 0; this.shadowT = Math.max(0, this.shadowT - dt); this.own(dt);
    if (I.p.tongue && this.tcd <= 0 && !this.tg.on) { if (I.auto) { const e = this.tongueTarget(); if (e) this.aim = Math.atan2(e.y - this.y, e.x - this.x); } this.tongueGo(); } this.tongueTick(dt);
    if (I.p.special) { if (this.papo >= 100) this.superGo(); else sfx('nope'); } if (this.supT > 0) this.superTick(dt);
    if (this.lv('bafo')) { this.boltT += dt; if (this.boltT > 0.6) { this.boltT = 0; for (const e of w.around(this.x, this.y, 40 + this.lv('bafo') * 14)) w.poison(e, 0.7 * this.lv('bafo'), this); } }
    if (this.lv('pararaio')) { this.auraP += dt; if (this.auraP > 4.2 - this.lv('pararaio') * 0.8) { const c = w.en.filter((e) => e.spawn <= 0 && !e.inv && hyp(e.x - this.x, e.y - this.y) < 280); if (c.length) { this.auraP = 0; const e = c[(Math.random() * c.length) | 0]; w.fx.zap(e.x + 20, e.y - 190, e.x, e.y - 8); w.explode(e.x, e.y, 26, 20 * st.dmg, this, { c: C.yellow, quiet: true }); sfx('zap'); w.fx.pop(0xfff8c0, 0.12); } } }
    // interação
    let na = null, nd = 1e9; for (const a of w.acts) { if (a.hidden || (a.on && !a.on())) continue; const d = hyp(a.x - this.x, a.y + 4 - this.y); if (d < a.r && d < nd) { nd = d; na = a; } } w.near[this.idx] = na; if (na && I.p.interact) na.use(this);
  }
  auraP = 0;
  springs(dt: number) {
    const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n;
    for (let i = 0; i < n; i++) {
      this.sqv += (-520 * this.sq - 17 * this.sqv) * h; this.sq += this.sqv * h; this.leanV += (-190 * this.lean - 13 * this.leanV) * h; this.lean += this.leanV * h; this.hsv += (-560 * this.hs - 20 * this.hsv) * h; this.hs += this.hsv * h;
      this.hvx += (-300 * this.hx - 15 * this.hvx) * h; this.hx += this.hvx * h; this.hvy += (-340 * this.hy - 16 * this.hvy) * h; this.hy += this.hvy * h;
    }
    this.sq = clamp(this.sq, -6, 6); this.hx = clamp(this.hx, -5, 5); this.hy = clamp(this.hy, -5, 4); this.lean = clamp(this.lean, -0.24, 0.24); for (const g of this.ghosts) g.l -= dt; if (this.ghosts.length && this.ghosts[0].l <= 0) this.ghosts.shift();
  }
  /** Mira automática (toque): quem está perto e visível ganha; troca de alvo só quando vale a pena. */
  autoTarget(max = 250): Enemy | null { const w = this.w; let b: Enemy | null = null, bd = 1e9; for (const e of w.en) { if (e.spawn > 0 || e.inv || e.hp <= 0) continue; let d = hyp(e.x - this.x, e.y - this.y) - e.r; if (d > max) continue; if (!this.hasLos(e)) d += 160; if (e.id === this.lastT) d -= 26; if (d < bd) { bd = d; b = e; } } this.lastT = b?.id ?? 0; return b; }
  lastT = 0;
  hasLos(e: Enemy) { const k = this.def.w, r = k === 'chicote' ? 84 * this.st.range : k === 'bolha' ? 190 * this.st.range : 250; return hyp(e.x - this.x, e.y - this.y) - e.r < r && (k === 'bomba' || k === 'onda' || k === 'lua' || k === 'chicote' || this.w.los(this.x, this.y, e.x, e.y)); }
  tongueTarget(): Enemy | null { const w = this.w, R = 98 * this.st.tongue; let b: Enemy | null = null, bd = 1e9; for (const e of w.en) { if (e.spawn > 0 || e.inv) continue; let d = hyp(e.x - this.x, e.y - this.y) - e.r; if (d > R) continue; if (!e.boss && ENEMY_EAT(e, this.st.swallow)) d -= 200; if (d < bd) { bd = d; b = e; } } return b; }
  /** Mutações exclusivas que agem sozinhas. */
  own(dt: number) {
    const w = this.w, near = (r: number) => w.en.some((e) => e.spawn <= 0 && !e.inv && hyp(e.x - this.x, e.y - this.y) < r); this.ownT += dt; this.ownT2 += dt;
    if (this.frog === 0) {
      const c = this.lv('c_chuva'); if (c && this.ownT > 1 && near(130)) { this.ownT = 0; const s = new Set<number>(); for (let i = 0; i <= c; i++) { const e = w.nearest(this.x, this.y, 130, s) ?? w.nearest(this.x, this.y, 130); if (!e) break; s.add(e.id); w.after(i * 0.09, () => { w.fx.p({ x: e.x, y: e.y, z: 70, vz: -420, l: 0.16, s: 4, c: 0xa8f040, k: 3 }); w.after(0.14, () => { if (e.hp > 0) this.onHit(e, this.dmg() * 0.8, e.x, e.y, Math.random() * TAU, { proc: false }); w.fx.burst(e.x, e.y, 5, 0xa8f040, 70); }); }); } }
      if (this.lv('c_broto') && this.ownT2 > 0.9) { const e = w.nearest(this.x, this.y, 46); if (e) { this.ownT2 = 0; w.fx.slash((this.x + e.x) / 2, (this.y + e.y) / 2 - 12, Math.atan2(e.y - this.y, e.x - this.x), 16, 3, 0xff4a4a); w.fx.say(e.x, e.y - 26, 'NHAC!', 0xff7a6a, 'body', 0.6); this.onHit(e, this.dmg() * 3, e.x, e.y, 0, { proc: false }); this.hvy = -90; sfx('gulp'); } }
    }
    if (this.frog === 2 && this.lv('o_vulcao') && this.ownT > 3 && near(170)) { this.ownT = 0; this.hvy = 120; this.hs = 0.5; sfx('bomba'); for (let i = 0; i < 3; i++) { const s = this.mkShot('bomba', this.x, this.y, Math.random() * TAU, 50 + Math.random() * 60, this.dmg() * 0.5, { r: 4.4 * this.st.size, l: 3, z: 40, vz: 190, bounce: 0, proc: false, split: true, home: 3 }); w.shots.push(s); } }
    const m = this.lv('n_mobile'); if (m) for (let i = 0; i < m; i++) { const a = w.t * 3.4 + (i / m) * TAU, x = this.x + Math.cos(a) * 34, y = this.y + Math.sin(a) * 25; for (const e of w.around(x, y, 9)) if (e.tm < w.t) { e.tm = w.t + 0.3; this.onHit(e, this.dmg() * 0.55, x, y, a + 1.57, { proc: false }); } }
    if (this.lv('n_birra') && this.n && this.n % 8 === 0 && this.n !== this.birra) { this.birra = this.n; const e = w.nearest(this.x, this.y, 260); if (e) { const { x, y } = e; w.fx.say(this.x, this.y - 40, 'BUÁÁÁ!', 0x8fe0fa, 'body', 0.8); w.warn(x, y, 40, 0.42, () => { w.explode(x, y, 44 * this.st.size, this.dmg() * 3.2, this, { c: 0xffe45c, proc: true }); w.fx.shake(0.4); }, 0xffe45c); this.meteor = { x, y, t: 0.42 }; } } if (this.meteor && (this.meteor.t -= dt) <= 0) this.meteor = null;
  }
  birra = 0; meteor: { x: number; y: number; t: number } | null = null;
  attackClone(x: number, y: number) { const e = this.w.nearest(x, y, 200); this.attack(e ? Math.atan2(e.y - y, e.x - x) : this.aim, 0.45, x, y, false); }
  land() {
    const w = this.w; this.z = 0; this.jt = 0; this.sq = 4.6; this.sqv = 26; this.hvy = 150; sfx(w.liq(this.x, this.y) ? 'splash' : 'land'); w.fx.puff(this.x, this.y, 7, 0xd8e4d0, 48); if (this.lv('d_sombra')) { this.shadowT = 1.6; w.fx.puff(this.x, this.y, 12, 0x6a5a9a, 50); }
    const ps = this.lv('o_pisao'); if (ps) { const R = 54 + ps * 6; w.fx.ring(this.x, this.y, R, 0xffb060, 0.3, 5); w.fx.shake(0.32); sfx('boom'); for (const e of w.around(this.x, this.y, R)) { const a = Math.atan2(e.y - this.y, e.x - this.x); w.hurt(e, (12 + ps * 12) * this.st.dmg, { p: this, kx: Math.cos(a) * 130, ky: Math.sin(a) * 130 }); e.stun = Math.max(e.stun, e.boss ? 0.15 : 0.6); } }
    const nb = 8 + this.lv('b_pato') * 4; if (this.frog === 1) for (let i = 0; i < nb; i++) w.shots.push(this.mkShot('bolha', this.x, this.y, (i / nb) * TAU, 260, this.dmg(), { r: 5 * this.st.size, l: 0.5, proc: false }));
    const c = this.lv('pulochoque'); if (c) { const R = (52 + c * 8) * (this.lv('f_trovao') ? 1.7 : 1); w.fx.ring(this.x, this.y, R, C.yellow, 0.35, 5); sfx('zap'); for (const e of w.around(this.x, this.y, R)) { w.fx.zap(this.x, this.y, e.x, e.y - 6); w.hurt(e, (10 + c * 10) * this.st.dmg, { p: this, c: 0xfff08c }); } }
  }
  // ---- pra onde o corpo e a cabeça estão virados (0-7) e as manias de parado
  bo = 0; ho = 0; seeO = 0; turnT = 0; spin = 0; idle = 0; act: Act | null = null;
  turning(dt: number, mv: boolean) {
    // só troca de lado quando a mira passa bem da divisa: nada de ficar tremendo entre duas vistas
    const o8 = ((Math.PI / 2 - this.aim) / (Math.PI / 4) + 16) % 8, d8 = Math.abs(((o8 - this.seeO + 12) % 8) - 4); if (d8 > 0.68) this.seeO = octOf(this.aim); const a = this.seeO, m = mv && hyp(this.vx, this.vy) > 12 ? octOf(Math.atan2(this.vy, this.vx)) : a, g = octGap(m, a), body = Math.abs(g) <= 1 ? m : Math.abs(g) === 2 ? m + Math.sign(g) : a;
    this.idle = this.still > 0 && this.mouth <= 0 && !this.tg.on && this.supT <= 0 && this.inv <= 0 && this.jt <= 0 && !this.w.en.some((e) => e.k !== 'dummy') ? this.idle + dt : 0; const c = (this.idle - 3.5) % 7; this.act = this.idle > 3.5 && this.ho < 3 && c < ACT_T ? act(this.frog, c, this.ho > 0) : null;
    // vira passando pelos quadros do meio, a cabeça sempre um tiquinho na frente
    this.turnT -= dt; this.spin -= dt; if (this.spin > 0) { this.bo = this.ho = Math.floor(this.w.t * 26) % 8; return; } if (this.turnT > 0) return; this.turnT = 0.03; const st = (o: number, to: number) => (o + Math.sign(octGap(o, ((to % 8) + 8) % 8)) + 8) % 8; this.ho = st(this.ho, a); const gb = octGap(this.bo, ((body % 8) + 8) % 8); if (gb) this.bo = st(this.bo, body); if (Math.abs(octGap(this.bo, this.ho)) > 1) this.bo = st(this.bo, this.ho);
  }
  pose(): Pose & { b: { dir: number; flip: boolean }; h: { dir: number; flip: boolean } } {
    const air = (this.z > 7 && !this.fly) || this.jt > 0, walks = LOOKS[this.frog].walks, b = face(this.bo), h = face(this.ho), flap = Math.floor(this.w.t * (this.lv('asas') || this.lv('f_dracula') ? 11 : 4)) & 1;
    if (this.act) { return { flap, ...this.act.p, dir: b.dir, b, h }; }
    return { mouth: this.tg.on || this.mouth > 0 ? 2 : 0, blink: this.blink < 0 ? 1 : 0, dir: b.dir, legs: air ? 1 : this.hop > 0.12 && this.hop < 0.8 ? (walks ? 2 + this.walk : 4) : 0, throat: this.supT <= 0 && this.papo >= 100 && Math.sin(this.w.t * 5) > 0 ? 1 : 0, eyes: this.dead ? 3 : this.inv > 0.9 && this.fl > -0.3 ? 4 : this.papo >= 100 ? 1 : 0, flap, b, h };
  }
}
const JT = 0.4;
const ENEMY_EAT = (e: Enemy, th: number) => e.hp / e.mhp <= th || (e.mhp < 9 && !e.champ);
