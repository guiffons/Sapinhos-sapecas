import { V, VH, VW } from '../core/view.ts';
import { Rng, clamp, hyp, noise } from '../core/math.ts';
import { S, store } from '../core/save.ts';
import { sfx, music, intensity } from '../core/audio.ts';
import { rumble } from '../core/input.ts';
import { C } from '../gfx/pal.ts';
import { Tile, paintRoom, type RoomArt } from '../gfx/tiles.ts';
import { cellAt, DIRS, makeFloor, makeRoom, OPP, type Cell, type Dir, type Floor, type PropE, type RoomData } from './dungeon.ts';
import { Fx } from './fx.ts';
import { ENEMY, POOLS, updateEnemy, type Enemy, type Champ } from './enemy.ts';
import { startBoss } from './boss.ts';
import { Player } from './player.ts';
import { stockRoom } from './rooms.ts';
import { unlock } from './progress.ts';
import { RUNES } from '../data/meta.ts';

export { VW, VH };
export interface Shot { x: number; y: number; vx: number; vy: number; z: number; vz: number; r: number; dmg: number; l: number; ml: number; k: string; pierce: number; bounce: number; p: Player; hit: Set<number>; proc: boolean; home: number; t: number; c: number; big: boolean; split: boolean; ally: boolean; tx?: number; ty?: number; back?: boolean; grow: number }
export interface EShot { x: number; y: number; vx: number; vy: number; r: number; l: number; k: number; t: number; turn: number; acc: number; wave: number; z: number; tx: number; ty: number }
export interface Pool { x: number; y: number; r: number; l: number; m: number; k: 'acid' | 'web' | 'honey' | 'fire' | 'lava'; t: number; dmg: number; p?: Player }
export interface Item { x: number; y: number; z: number; vx: number; vy: number; vz: number; k: 'gold' | 'heart' | 'larva' | 'dna'; v: number; t: number; pull: boolean }
export interface Ally { k: 'tad' | 'mush' | 'clone'; x: number; y: number; l: number; cd: number; p: Player; i: number; t: number; tmp: boolean; fl: number }
/** Aviso de área: quem estiver dentro quando `l` zerar leva `fn`. */
export interface Tele { x: number; y: number; r: number; l: number; m: number; c: number; fn?: () => void; line?: [number, number, number]; }
export interface Actor { k: string; v: number; x: number; y: number; r: number; label: () => string; use: (p: Player) => void; npc?: number; on?: () => boolean; item?: string; price?: number; sold?: boolean; t: number; glow?: number; hidden?: boolean; bob?: boolean }
export interface Ui { pick(p: Player, kind: PickKind, done?: () => void): void; say(l: import('../data/story.ts').Line[], done?: () => void): void; event(id: string, a: Actor): void; pact(a: Actor): void; open(k: string): void; toast(ic: string, a: string, b: string): void; over(win: boolean): void; bossIntro(k: string, done: () => void): void; fade(mid: () => void): void }
export type PickKind = 'level' | 'chest' | 'epic' | 'boss';

export interface Run { seed: number; n: number; F: Floor; cell: Cell; gold: number; xp: number; level: number; pend: number; kills: number; time: number; runes: string[]; heat: number; pacts: string[]; rng: Rng; rerolls: number; bossHit: boolean; daily: boolean; vamp: number; dealt: number; larvae: number; goldTot: number }
export const xpNeed = (l: number) => 18 + l * 8;

export class World {
  camp: boolean; run!: Run; room!: RoomData; art!: RoomArt; players: Player[] = []; en: Enemy[] = []; shots: Shot[] = []; eb: EShot[] = []; pools: Pool[] = []; items: Item[] = []; allies: Ally[] = []; tele: Tele[] = []; acts: Actor[] = [];
  fx = new Fx(); t = 0; cx = 0; cy = 0; clear = true; waves = 0; waveT = 0; bossE: Enemy | null = null; dark = 0; ui!: Ui; flow!: Int16Array; flowT = 0; nid = 1; leaving = false; slowmo = 0; spikeT = 0; combo = 0; comboT = 0; near: (Actor | null)[] = [null, null]; dummyHp = 0; dps: { t: number; v: number }[] = []; banner = { a: '', b: '', t: 0 }; private later: { t: number; f: () => void }[] = [];
  constructor(camp: boolean) { this.camp = camp; }

  /** baú abrindo: ninguém sai da sala antes do prêmio */ busy = false;
  /** Recolhe o que ficou no chão antes de sair, pra ninguém perder mosca nem DNA por ter pressa. Coração que não cabe fica guardado na sala. */
  sweep() { const p = this.players.find((q) => !q.dead); if (!p) return; const L = this.items; this.items = []; for (const i of L) { if (i.k === 'heart' && p.hp >= p.mhp) this.items.push(i); else this.take(i, p); } this.run.cell.st.items = this.items; }
  /** Agenda algo em tempo de jogo (respeita pausa e câmera lenta). Some ao trocar de sala. */
  after(t: number, f: () => void) { this.later.push({ t, f }); }
  // ------------------------------------------------------------ sala
  loadRoom(c: Cell, from?: Dir) {
    c.data ??= makeRoom(c, this.run?.F.n ?? 0); const r = (this.room = c.data);
    if (!c.st.art) c.st.art = paintRoom(r.b, r.g, r.gw, r.gh, r.seed); this.art = c.st.art as RoomArt;
    for (const d of r.doors) { const [dx, dy] = DIRS[d.d]; d.to = this.camp ? null : cellAt(this.run.F, c.x + dx, c.y + dy) ?? null; }
    this.en = []; this.shots = []; this.eb = []; this.pools = []; this.items = (c.st.items as Item[]) ?? []; this.busy = false; this.tele = []; this.later = []; this.acts = (c.st.acts as Actor[]) ?? []; this.fx.clear(); this.bossE = null; this.dark = 0; this.leaving = false; this.flow = new Int16Array(r.gw * r.gh); this.flowT = 0; this.near = [null, null];
    this.allies = this.allies.filter((a) => !a.tmp);
    const dr = from && r.doors.find((d) => d.d === from); let x = r.cx, y = r.cy + 10;
    if (dr) { const [dx, dy] = DIRS[dr.d]; x = dr.x - dx * 30; y = dr.y - dy * 30 + (dr.d === 'N' ? 8 : 0); }
    if (!dr) [x, y] = this.freeNear(x, y);
    this.players.forEach((p, i) => p.place(x + (i ? 16 : 0) * (dr && (dr.d === 'W' || dr.d === 'E') ? 0 : 1), y + (i && dr && (dr.d === 'W' || dr.d === 'E') ? 14 : 0)));
    for (const a of this.allies) { a.x = x; a.y = y; }
    [this.cx, this.cy] = this.camTarget(); c.seen = true;
  }
  startRun(o: { frogs: number[]; seed: number; runes: string[]; heat: number; daily?: boolean; save?: NonNullable<typeof S.run> }) {
    const sv = o.save, n = sv?.floor ?? 0, F = makeFloor(n, o.seed);
    this.run = { seed: o.seed, n, F, cell: F.start, gold: sv?.gold ?? (o.daily ? 0 : (S.ups.gold ?? 0) * 8), xp: sv?.xp ?? 0, level: sv?.level ?? 0, pend: 0, kills: sv?.kills ?? 0, time: sv?.time ?? 0, runes: o.runes, heat: o.heat, pacts: sv?.pacts ?? [], rng: new Rng(o.seed + n * 7919), rerolls: sv?.rerolls ?? (o.daily ? 1 : (S.ups.reroll ?? 0)), bossHit: false, daily: !!o.daily, vamp: 0, dealt: 0, larvae: 0, goldTot: 0 };
    this.players = o.frogs.map((f, i) => new Player(this, f, i)); const p = this.players[0];
    if (sv) { p.muts = { ...sv.muts }; p.bonus = { ...sv.bonus }; p.ova = sv.ova; p.recalc(); p.hp = Math.max(1, sv.hp); }
    else for (const q of this.players) {
      if (o.runes.includes('r_ninho')) q.give('girino', 2, true); if (o.runes.includes('r_vidro')) for (let i = 0; i < 2; i++) { const m = this.offer(q, 'epic', 1)[0]; if (m) q.give(m, 1, true); }
      q.ova = !o.daily && !!S.ups.ova; q.recalc(); q.hp = q.mhp;
    }
    this.enterFloor();
  }
  enterFloor() {
    const r = this.run; r.cell = r.F.start; r.cell.seen = true; this.loadRoom(r.cell); this.clear = true; this.reveal();
    const b = this.room.b; this.banner = { a: b.name, b: b.sub, t: 3.4 }; music('b' + r.n); intensity(0); this.players.forEach((p) => p.newRoom()); this.stock();
    if (!r.daily && this.players.length === 1) this.checkpoint();
  }
  /** Salva no começo de cada andar; fechar o jogo não perde a partida. */
  checkpoint() { const r = this.run, p = this.players[0]; S.run = { frog: p.frog, floor: r.n, hp: p.hp, hpLost: 0, gold: r.gold, muts: { ...p.muts }, xp: r.xp, level: r.level, seed: r.seed, time: r.time, kills: r.kills, runes: r.runes, heat: r.heat, pacts: r.pacts, rerolls: r.rerolls, bonus: { ...p.bonus }, ova: p.ova, daily: false }; store(); }
  nextFloor() { const r = this.run; this.sweep(); r.n++; r.F = makeFloor(r.n, r.seed); r.rng = new Rng(r.seed + r.n * 7919); r.bossHit = false; this.enterFloor(); }
  reveal() { for (const d of this.run.cell.doors) { const [dx, dy] = DIRS[d], c = cellAt(this.run.F, this.run.cell.x + dx, this.run.cell.y + dy); if (c) c.st.known = true; } }
  go(d: Dir) {
    const to = this.room.doors.find((q) => q.d === d)?.to; if (!to || this.leaving || this.busy) return; this.leaving = true; this.run.cell.st.acts = this.acts; this.sweep(); sfx('door');
    this.ui.fade(() => {
      const r = this.run; r.cell = to; this.loadRoom(to, OPP[d]); this.reveal(); this.players.forEach((p) => p.newRoom());
      // salas pintadas ocupam memória: guarda só as últimas
      const vis = [...r.F.cells.values()].filter((c) => c.st.art && c !== to); if (vis.length > 4) delete vis[0].st.art;
      if (to.done) { this.clear = true; intensity(0); music(to.kind === 'shop' ? 'shop' : 'b' + r.n); return; }
      this.stock();
    });
  }
  stock() {
    const r = this.run, c = r.cell; if (c.done && c.kind !== 'start') return;
    if (c.kind === 'combat' || c.kind === 'elite') { this.clear = false; this.waves = c.kind === 'elite' ? 1 : r.n > 1 && r.rng.ch(0.5) ? 3 : 2; this.waveT = 0.35; intensity(1); music('b' + r.n); return; }
    if (c.kind === 'boss') { this.clear = false; this.waves = 0; music(''); intensity(1); startBoss(this, r.n); return; }
    c.done = true; this.clear = true; intensity(0); music(c.kind === 'shop' ? 'shop' : 'b' + r.n); stockRoom(this, c);
  }
  spawnWave() {
    const r = this.run, el = r.cell.kind === 'elite', many = this.players.length > 1 ? 1.4 : 1, up = (r.runes.includes('r_tempestade') ? 1 : 0) + (r.pacts.includes('enxame') ? 2 : 0) + (r.heat >= 3 ? 1 : 0);
    const n = Math.round(((el ? 4 : 4 + r.n * 0.55 + r.rng.r(0, 1.6)) + up) * many), pool = POOLS[Math.min(4, r.n)];
    const chP = 0.04 + r.n * 0.025 + (r.pacts.includes('elite') ? 0.22 : 0) + (r.heat >= 3 ? 0.08 : 0); let plants = 0;
    for (let i = 0; i < n; i++) { let k = r.rng.weighted(pool, (q) => q[1])[0]; if (ENEMY[k].sp === 0 && ++plants > 2) k = pool[0][0]; const [x, y] = this.spawnPt(ENEMY[k].fly); const e = this.spawn(k, x, y, 0.75 + i * 0.07); if ((el && i < 2) || r.rng.ch(chP)) this.champ(e, r.rng.pick(['veloz', 'casca', 'bomba', 'raiva'] as Champ[])); }
    sfx('warn');
  }
  champ(e: Enemy, c: Champ) { e.champ = c; e.mhp *= c === 'casca' ? 3 : 2; e.hp = e.mhp; e.xp *= 3; e.r *= 1.15; if (c === 'veloz') e.sp *= 1.45; }
  spawn(k: string, x: number, y: number, delay = 0.7): Enemy {
    const d = ENEMY[k], r = this.run, n = r?.n ?? 0, heat = r?.heat ?? 0; let hp = d.hp * (1 + n * 0.62 + n * n * 0.17) * (heat >= 1 ? 1.2 : 1) * (this.players.length > 1 ? 1.45 : 1), sp = d.sp * (1 + n * 0.025);
    for (const u of r?.runes ?? []) { const q = RUNES.find((z) => z.id === u); hp *= 1 + (q?.en?.hp ?? 0); sp *= 1 + (q?.en?.sp ?? 0); } if (r?.pacts.includes('pressa')) sp *= 1.15;
    const e: Enemy = { id: this.nid++, k, x, y, z: d.fly ? 10 : 0, r: d.r, hp, mhp: hp, sp, t: Math.random() * 5, cd: 0.8 + Math.random() * 1.4, st: 0, a: 0, vx: 0, vy: 0, fly: d.fly, ghost: !!d.ghost, xp: d.xp, fl: 0, dir: 1, spawn: delay, champ: '', poi: 0, poiT: 0, poiK: 0, slow: 0, slowV: 1, hyp: 0, stun: 0, dx: 0, dy: 0, sq: 0, inv: false, grab: null, touch: true, mass: d.mass ?? 1, tm: 0 };
    this.en.push(e); S.mobs[k] ??= 0; return e;
  }
  spawnPt(fly = false): [number, number] {
    const r = this.room; for (let i = 0; i < 90; i++) { const x = 16 * (2 + Math.random() * (r.gw - 4)), y = 16 * (3 + Math.random() * (r.gh - 5)); if (r.doors.some((d) => hyp(d.x - x, d.y - y) < 70)) continue; if (this.players.some((p) => !p.dead && hyp(p.x - x, p.y - y) < (i > 60 ? 60 : 120))) continue; if (this.freeAt(x, y, fly)) return [x, y]; }
    return this.freeNear(r.cx, r.cy);
  }
  freeAt(x: number, y: number, fly = false) { for (const [a, b] of [[0, 0], [-9, 0], [9, 0], [0, -7], [0, 7]]) { if (this.wall(x + a, y + b)) return false; if (!fly && this.liq(x + a, y + b)) return false; } const r = this.room; return !r.doors.some((d) => (d.d === 'N' ? y < d.y : d.d === 'S' ? y > d.y : d.d === 'W' ? x < d.x : x > d.x)); }
  freeNear(x: number, y: number): [number, number] { for (let r = 0; r < 220; r += 9) for (let a = 0; a < 12; a++) { const q = x + Math.cos(a * 0.524) * r, z = y + Math.sin(a * 0.524) * r; if (this.freeAt(q, z)) return [q, z]; } return [x, y]; }

  // ------------------------------------------------------------ colisão
  tile(x: number, y: number) { const r = this.room, a = Math.floor(x / 16), b = Math.floor(y / 16); return a < 0 || b < 0 || a >= r.gw || b >= r.gh ? Tile.Wall : r.g[b * r.gw + a]; }
  wall(x: number, y: number) { const r = this.room, a = Math.floor(x / 16), b = Math.floor(y / 16); if (a < 0 || b < 0 || a >= r.gw || b >= r.gh) return true; const i = b * r.gw + a; return r.g[i] === Tile.Wall || r.block[i] === 1; }
  hardWall(x: number, y: number) { return this.tile(x, y) === Tile.Wall; }
  liq(x: number, y: number) { return this.tile(x, y) === Tile.Liquid; }
  gate(x: number, y: number) { for (const d of this.room.doors) { const o = this.clear && d.to; if (o) continue; if (d.d === 'N' ? y < d.y + 4 && Math.abs(x - d.x) < 40 : d.d === 'S' ? y > d.y - 6 && Math.abs(x - d.x) < 40 : d.d === 'W' ? x < d.x + 4 && Math.abs(y - d.y) < 40 : x > d.x - 4 && Math.abs(y - d.y) < 40) return true; } return false; }
  /** Move com deslize; modo: 0 a pé · 1 nada/voa sobre líquido · 2 fantasma (só limites). Devolve se bateu. */
  move(o: { x: number; y: number }, dx: number, dy: number, h: number, mode: 0 | 1 | 2): number {
    const bad = (x: number, y: number) => { if (mode === 2) return this.gate(x, y) || x < 40 || y < 50 || x > this.room.gw * 16 - 40 || y > this.room.gh * 16 - 40; for (const [a, b] of [[-h, -h * 0.6], [h, -h * 0.6], [-h, h * 0.6], [h, h * 0.6]]) if (this.wall(x + a, y + b) || (mode === 0 && this.liq(x + a, y + b))) return true; return this.gate(x, y); };
    let hit = 0; const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 6)), stuck = bad(o.x, o.y);
    for (let i = 0; i < n; i++) {
      const sx = dx / n, sy = dy / n;
      if (!bad(o.x + sx, o.y) || stuck) o.x += sx; else hit |= 1; if (!bad(o.x, o.y + sy) || stuck) o.y += sy; else hit |= 2;
    }
    if (stuck && bad(o.x, o.y)) { const [a, b] = this.freeNear(o.x, o.y); const l = hyp(a - o.x, b - o.y) || 1; o.x += ((a - o.x) / l) * Math.min(l, 3); o.y += ((b - o.y) / l) * Math.min(l, 3); } // nunca fica preso na parede
    // "escorrega" em quinas de 1 tile
    if (hit === 1 && !dy) for (const s of [-1, 1]) if (!bad(o.x + dx, o.y + s * 6) && !bad(o.x, o.y + s)) { o.y += s; break; }
    if (hit === 2 && !dx) for (const s of [-1, 1]) if (!bad(o.x + s * 6, o.y + dy) && !bad(o.x + s, o.y)) { o.x += s; break; }
    return hit;
  }
  los(x0: number, y0: number, x1: number, y1: number, liquid = false) { const n = Math.ceil(hyp(x1 - x0, y1 - y0) / 8); for (let i = 1; i < n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n; if (this.wall(x, y) || (liquid && this.liq(x, y))) return false; } return true; }
  /** Campo de fluxo: distância de cada tile até o jogador mais próximo (os inimigos contornam obstáculos). */
  buildFlow() {
    const r = this.room, f = this.flow; f.fill(9999); const q: number[] = [];
    for (const p of this.players) if (!p.dead) { let i = Math.floor(p.y / 16) * r.gw + Math.floor(p.x / 16); if (r.g[i] === Tile.Liquid) { let b = i, bd = 99; for (let a = -4; a <= 4; a++) for (let c = -4; c <= 4; c++) { const j = i + a + c * r.gw; if (r.g[j] === Tile.Floor && !r.block[j] && Math.abs(a) + Math.abs(c) < bd) { bd = Math.abs(a) + Math.abs(c); b = j; } } i = b; } if (i >= 0 && i < f.length) { f[i] = 0; q.push(i); } }
    for (let h = 0; h < q.length; h++) { const i = q[h], x = i % r.gw; for (const o of [1, -1, r.gw, -r.gw]) { if ((o === 1 && x === r.gw - 1) || (o === -1 && !x)) continue; const j = i + o; if (j >= 0 && j < f.length && f[j] === 9999 && (r.g[j] === Tile.Floor || r.g[j] === Tile.Spike) && !r.block[j]) { f[j] = f[i] + 1; q.push(j); } } }
  }
  target(x: number, y: number): Player | null { let b: Player | null = null, bd = 1e9; for (const p of this.players) { if (p.dead) continue; const d = hyp(p.x - x, p.y - y); if (d < bd) { bd = d; b = p; } } return b; }
  nearest(x: number, y: number, max: number, skip?: Set<number>): Enemy | null { let b: Enemy | null = null, bd = max; for (const e of this.en) { if (e.spawn > 0 || e.inv || skip?.has(e.id) || e.hp <= 0) continue; const d = hyp(e.x - x, e.y - y) - e.r; if (d < bd) { bd = d; b = e; } } return b; }
  around(x: number, y: number, r: number): Enemy[] { return this.en.filter((e) => e.spawn <= 0 && e.hp > 0 && hyp(e.x - x, e.y - y) < r + e.r); }

  // ------------------------------------------------------------ dano
  /** Dano em inimigo. Efeitos em cadeia ficam em Player.onHit. */
  hurt(e: Enemy, d: number, o: { p?: Player; kx?: number; ky?: number; crit?: boolean; c?: number; quiet?: boolean } = {}) {
    if (e.hp <= 0 || e.spawn > 0) return; if (e.inv) { if (!o.quiet) { this.fx.say(e.x, e.y - 24, 'TINC!', 0xa8b4c0, 'tiny', 0.4); sfx('nope'); } return; }
    if (e.champ === 'casca') d *= 0.75; if (e.armor) d *= 1 - e.armor;
    e.hp -= d; if (!o.quiet) { e.fl = 0.09; e.sq = 2; } if (o.p) e.last = o.p; if (this.run) this.run.dealt += d;
    if (o.kx || o.ky) { const m = 1 / e.mass; e.vx += (o.kx ?? 0) * m; e.vy += (o.ky ?? 0) * m; }
    this.fx.num(e.x, e.y - e.z - (e.boss ? 30 : 8), d, o.crit, o.c, e.id); if (!o.quiet) sfx(o.crit ? 'crit' : 'hit');
    if (e.k === 'dummy') { S.st.dummy += d; this.dps.push({ t: this.t, v: d }); e.hp = e.mhp; if (S.st.dummy > 5000) unlock(this, 'dummy'); return; }
    if (e.hp <= 0) this.kill(e, o.p ?? e.last, !!o.crit);
  }
  kill(e: Enemy, p?: Player, crit = false) {
    e.hp = 0; const r = this.run, d = ENEMY[e.k], col = d?.c ?? C.lime;
    if (e.boss) return e.boss.die();
    this.fx.burst(e.x, e.y, 14, [col, 0xffffff, col], 120); this.fx.puff(e.x, e.y, 5); this.fx.ring(e.x, e.y, 22, 0xffffff, 0.22, 2); this.fx.hit(e.champ ? 0.07 : 0.025); this.fx.shake(e.champ ? 0.35 : 0.12); sfx('kill');
    S.st.kills++; S.mobs[e.k] = (S.mobs[e.k] ?? 0) + 1; if (r) r.kills++; this.combo++; this.comboT = 2.2; unlock(this, 'first');
    if (r) {
      this.drop('dna', e.x, e.y, Math.min(8, Math.round(e.xp + r.n * 0.25)));
      const gm = (p?.st.gold ?? 1) * (r.pacts.includes('enxame') ? 1.5 : 1); if (Math.random() < 0.26 * gm) this.drop('gold', e.x, e.y, 1 + (Math.random() < 0.3 ? 1 : 0)); if (e.champ) this.drop('gold', e.x, e.y, 5);
      if (!r.pacts.includes('jejum') && Math.random() < (e.champ ? 0.2 : 0.022) * (r.heat >= 5 ? 0.5 : 1)) this.drop('heart', e.x, e.y, 1);
    }
    if (e.k === 'slime') for (const s of [-1, 1]) { const m = this.spawn('mini', e.x + s * 10, e.y, 0.01); m.vx = s * 120; m.vy = -40; }
    if (e.k === 'bomb' || e.champ === 'bomba') { this.fx.ring(e.x, e.y, 40, C.orange); sfx('boom'); for (let i = 0; i < 8; i++) this.eshoot(e.x, e.y, (i / 8) * 6.283, 95); }
    p?.onKill(e, crit);
  }
  explode(x: number, y: number, r: number, dmg: number, p?: Player, o: { c?: number; proc?: boolean; quiet?: boolean; players?: boolean } = {}) {
    const c = o.c ?? C.orange; this.fx.ring(x, y, r, c, 0.32, 4); this.fx.ring(x, y, r * 0.7, 0xffffff, 0.2, 3); this.fx.burst(x, y, Math.min(22, 6 + r / 4), [c, 0xfff08c, 0xffffff], r * 3, { k: 1, s: 4 }); if (!o.quiet) { this.fx.puff(x, y, 5, 0x9a8a94, 50); this.fx.shake(0.16 + r / 300); sfx('boom'); }
    for (const e of this.around(x, y, r)) { const a = Math.atan2(e.y - y, e.x - x); this.hurt(e, dmg, { p, kx: Math.cos(a) * 110, ky: Math.sin(a) * 110 }); if (o.proc && p) p.status(e); }
    for (const q of this.room.props) if (q.hp < 1e8 && hyp(q.x - x, q.y - y) < r + 6) this.breakProp(q, p);
    if (o.players) for (const q of this.players) if (hyp(q.x - x, q.y - y) < r) q.hit();
  }
  /** Raio que salta entre inimigos. */
  chain(x: number, y: number, n: number, dmg: number, p: Player, skip = new Set<number>(), range = 105) { let any = false; for (let i = 0; i < n; i++) { const e = this.nearest(x, y, range, skip); if (!e) break; skip.add(e.id); this.fx.zap(x, y - 8, e.x, e.y - e.z - 8); x = e.x; y = e.y; this.hurt(e, dmg, { p, c: 0xfff08c }); any = true; } if (any) sfx('zap'); }
  poison(e: Enemy, n: number, p: Player) { const two = p.set('acido') >= 4; e.poi = Math.min(12, e.poi + n * (two ? 2 : 1)); e.poiT = 3; e.last = p; }
  breakProp(q: PropE, p?: Player) {
    const r = this.room; if (q.hp <= 0) return; q.hp = 0; r.block[q.t] = 0; r.props = r.props.filter((z) => z !== q); this.flowT = 0; sfx('brk');
    const c = q.k === 'pot' ? [0xff8a1c, 0xd0561c, 0xffc040] : q.k === 'bones' ? [0xf4ecc8, 0xac9a84] : [0xb87440, 0x86482e, 0xdca45c]; this.fx.burst(q.x, q.y, 12, c, 90);
    if (q.tnt) { this.explode(q.x, q.y, 58, 26 * (1 + (this.run?.n ?? 0) * 0.8), p, { players: true }); return; }
    if (this.run) { const u = Math.random(); if (u < 0.34) this.drop('gold', q.x, q.y, 1); else if (u < 0.375 && !this.run.pacts.includes('jejum')) this.drop('heart', q.x, q.y, 1); else if (u < 0.6) this.drop('dna', q.x, q.y, 1); }
  }
  drop(k: Item['k'], x: number, y: number, n: number) { if (this.wall(x, y)) [x, y] = this.freeNear(x, y); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 30 + Math.random() * 60; this.items.push({ x, y, z: 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, vz: 90 + Math.random() * 60, k, v: 1, t: 0, pull: false }); } }
  eshoot(x: number, y: number, a: number, sp: number, o: Partial<EShot> = {}) { if (this.eb.length > 420) return; sp *= ((this.run?.heat ?? 0) >= 2 ? 1.15 : 1) * (1 + (this.run?.n ?? 0) * 0.03); this.eb.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 4, l: 5, k: 0, t: 0, turn: 0, acc: 0, wave: 0, z: 9, tx: 0, ty: 0, ...o }); }
  warn(x: number, y: number, r: number, l: number, fn?: () => void, c: number = C.red, line?: Tele['line']) { this.tele.push({ x, y, r, l, m: l, c, fn, line }); }
  gold(n: number) { const r = this.run; r.gold += n; if (n > 0) r.goldTot += n; if (r.goldTot >= 150) unlock(this, 'rich'); }

  // ------------------------------------------------------------ mutações oferecidas
  offer(p: Player, kind: PickKind, n?: number): string[] { return offerMuts(p, kind, this.run.rng, n); }

  camTarget(): [number, number] {
    const r = this.room, al = this.players.filter((p) => !p.dead), L = al.length ? al : this.players; let x = 0, y = 0; for (const p of L) { x += p.x + (L.length === 1 ? p.look[0] : 0); y += p.y - 8 + (L.length === 1 ? p.look[1] : 0); if (L.length === 1) { x += p.vx * 0.13; y += p.vy * 0.1; } } x /= L.length; y /= L.length;
    const W = r.gw * 16, H = r.gh * 16; const lo = V.x, hi = W - VW - V.x; return [hi < lo ? (W - VW) / 2 : clamp(x - VW / 2, lo, hi), clamp(y - VH / 2, 0, Math.max(0, H - VH))];
  }
  // ------------------------------------------------------------ quadro
  update(dt: number) {
    const fx = this.fx; if (fx.stop > 0) { fx.stop -= dt; fx.update(dt * 0.25); return; }
    if (this.slowmo > 0) { this.slowmo -= dt; dt *= 0.3; }
    this.t += dt; this.banner.t -= dt; this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; if (this.run && !this.leaving) this.run.time += dt;
    this.flowT -= dt; if (this.flowT <= 0) { this.flowT = 0.28; this.buildFlow(); }
    if (this.later.length) { const L = this.later; this.later = []; for (const q of L) { q.t -= dt; if (q.t <= 0) q.f(); else this.later.push(q); } }
    this.spikeT = (this.t * 0.42) % 1;
    for (const p of this.players) p.update(dt);
    if (this.en.length) { for (const e of [...this.en]) updateEnemy(this, e, dt); this.en = this.en.filter((e) => e.hp > 0); }
    this.updShots(dt); this.updEb(dt); this.updAllies(dt); this.updItems(dt);
    for (const q of [...this.pools]) {
      q.l -= dt; q.t -= dt; const tick = q.t <= 0; if (tick) q.t = 0.4;
      if (q.k === 'acid' && tick) for (const e of this.around(q.x, q.y, q.r)) if (!e.fly) { this.hurt(e, q.dmg, { p: q.p, quiet: true, c: 0xc8f060 }); if (q.p) this.poison(e, 0.5, q.p); }
      if (q.k === 'lava' && tick) for (const e of this.around(q.x, q.y, q.r)) if (!e.fly) this.hurt(e, q.dmg, { p: q.p, quiet: true, c: 0xffb040 });
      if (q.k === 'fire') for (const p of this.players) if (p.grounded && hyp(p.x - q.x, p.y - q.y) < q.r) p.hit();
      if (q.l <= 0 && q.k === 'acid' && q.p?.lv('f_feijoada')) this.explode(q.x, q.y, 34, q.dmg * 4, q.p, { c: C.lime, quiet: true });
    }
    this.pools = this.pools.filter((q) => q.l > 0);
    for (const q of [...this.tele]) { q.l -= dt; if (q.l <= 0) q.fn?.(); } this.tele = this.tele.filter((q) => q.l > 0);
    for (const q of this.room.props) q.sh = Math.max(0, q.sh - dt * 6);
    if (!this.camp && this.run) this.flowRoom(dt);
    fx.update(dt); const [tx, ty] = this.camTarget(), k = 1 - Math.exp(-dt * 5.6); this.cx += (tx - this.cx) * k; this.cy += (ty - this.cy) * k;
    if (this.players.length > 1) for (const p of this.players) if (!p.dead) { const qx = clamp(p.x, this.cx + 14, this.cx + VW - 14) - p.x, qy = clamp(p.y, this.cy + 30, this.cy + VH - 8) - p.y; if (qx || qy) this.move(p, qx, qy, 6, 1); } // ninguém some da tela
    for (const a of this.acts) a.t += dt;
    // brasas/vaga-lumes do ambiente
    if (Math.random() < dt * 9) { const m = this.room.b.motes; fx.p({ x: this.cx - V.x + Math.random() * (VW + V.x * 2), y: this.cy + Math.random() * VH, z: 0, vx: (Math.random() - 0.5) * 14, vy: -6 - Math.random() * 12, l: 2 + Math.random() * 2, s: 2, c: m[(Math.random() * m.length) | 0], k: 1, dr: 0 }); }
  }
  flowRoom(dt: number) {
    const r = this.run, c = r.cell;
    if (!this.clear && c.kind !== 'boss') { this.waveT -= dt; if (this.waves > 0 && (this.waveT <= 0 && this.en.length <= (c.kind === 'elite' ? 0 : 1))) { this.waves--; this.waveT = 0.5; this.spawnWave(); } else if (this.waves <= 0 && !this.en.length && this.waveT <= 0) this.finishRoom(); }
    if (this.clear && !this.leaving) {
      if (r.pend > 0 && !this.items.some((i) => i.k === 'dna')) { r.pend--; const al = this.players.filter((p) => !p.dead); const nx = (i: number) => { if (al[i]) this.ui.pick(al[i], 'level', () => nx(i + 1)); }; nx(0); }
      for (const d of this.room.doors) if (d.to) for (const p of this.players) { if (p.dead) continue; const [dx, dy] = DIRS[d.d], along = (p.x - d.x) * dx + (p.y - d.y) * dy, off = Math.abs((p.x - d.x) * dy) + Math.abs((p.y - d.y) * dx); if (along > 20 && off < 30) { this.go(d.d); return; } }
    }
  }
  finishRoom() {
    const c = this.run.cell; this.clear = true; c.done = true; intensity(0); sfx('clear'); this.eb.length = 0; for (const i of this.items) i.pull = true;
    for (const p of this.players) if (p.dead) p.revive(2);
    if (c.kind === 'elite') stockRoom(this, c); store();
  }
  updShots(dt: number) {
    for (const s of this.shots) {
      s.l -= dt; s.t += dt; const p = s.p;
      if (s.k === 'bomba') { s.z += s.vz * dt; s.vz -= 520 * dt; }
      else if (s.k === 'bolha') { const d = Math.exp(-dt * 1.7); s.vx *= d; s.vy *= d; s.vy += Math.sin(s.t * 9 + s.x) * 12 * dt; }
      else if (s.k === 'onda') { s.r += dt * 26 * (1 + p.lv('z_lente') * 0.45); if (p.lv('z_pendulo')) for (const b of this.eb) if (hyp(b.x - s.x, b.y - s.y) < s.r + 5) { b.l = 0; this.fx.burst(b.x, b.y, 3, 0xd878f8, 50); } if (s.big) for (const e of this.around(s.x, s.y, 105)) { const a = Math.atan2(s.y - e.y, s.x - e.x), v = (e.boss ? 60 : 1150) * dt / e.mass; e.vx += Math.cos(a) * v; e.vy += Math.sin(a) * v; } if (this.fx.pts.length < 500 && Math.random() < 0.5) this.fx.p({ x: s.x, y: s.y, z: 10, l: 0.25, s: 3, c: s.c, k: 1 }); }
      else if (s.k === 'bolhao') { for (const b of this.eb) if (hyp(b.x - s.x, b.y - s.y) < s.r + 6) { b.l = 0; this.fx.burst(b.x, b.y, 4, 0xffc0d8, 60); } if (s.hit.size) s.l = 0; }
      else if (s.k === 'lua') { const q = s.t / s.ml; if (q > 0.42) { s.back = true; const a = Math.atan2(p.y - s.y, p.x - s.x), v = 210 + s.t * 260; s.vx += (Math.cos(a) * v - s.vx) * dt * 7; s.vy += (Math.sin(a) * v - s.vy) * dt * 7; if (q > 0.45 && s.hit.size && !s.big) { s.hit.clear(); s.big = true; } if (hyp(p.x - s.x, p.y - s.y) < 16) { s.l = 0; s.bounce = -9; p.moon = Math.min(5 + p.lv('n_chupeta') * 2, p.moon + 1); p.hs = 0.3; p.moonT = 3; continue; } s.l = Math.max(s.l, 0.1); if (s.t > 4) s.l = 0; } }
      if (s.home) { const e = this.nearest(s.x, s.y, 150, s.hit); if (e) { const v = hyp(s.vx, s.vy), a = Math.atan2(e.y - s.y, e.x - s.x), k = Math.min(1, dt * s.home); s.vx += (Math.cos(a) * v - s.vx) * k; s.vy += (Math.sin(a) * v - s.vy) * k; const n = v / (hyp(s.vx, s.vy) || 1); s.vx *= n; s.vy *= n; } }
      if (s.grow) { s.r += s.grow * dt; }
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.k === 'cuspe' && Math.random() < dt * 30) this.fx.p({ x: s.x, y: s.y, z: 9, l: 0.3, s: s.r * 0.6, c: s.c, k: 0, vz: -10 });
      if (s.k === 'lua' && Math.random() < dt * 40) this.fx.p({ x: s.x, y: s.y, z: 10, l: 0.35, s: 3, c: 0xffe88c, k: 1 });
      if (s.k === 'bomba') { if (s.z <= 0 || this.around(s.x, s.y, 2).length && s.z < 14) { p.bombLand(s); s.l = 0; } else if (this.hardWall(s.x, s.y)) { s.vx *= -0.4; s.vy *= -0.4; s.x += s.vx * dt * 2; s.y += s.vy * dt * 2; } continue; }
      // cenário
      const ghosty = s.k === 'onda' || s.k === 'lua' || (s.big && s.k === 'cuspe' && p.lv('c_raiz') > 0 && s.pierce > 50 && !this.hardWall(s.x, s.y));
      if (this.wall(s.x, s.y)) {
        const tx = Math.floor(s.x / 16) + Math.floor(s.y / 16) * this.room.gw, q = this.room.block[tx] ? this.room.props.find((z) => z.t === tx) : undefined;
        if (q) { q.sh = 1; if (q.hp < 1e8) this.breakProp(q, p); }
        if (!ghosty && !(q && q.hp <= 0 && s.pierce > 0)) {
          if (s.bounce > 0) { s.bounce--; const px = s.x - s.vx * dt, py = s.y - s.vy * dt; if (this.wall(s.x, py)) s.vx *= -1; else s.vy *= -1; if (this.wall(px, py)) { s.vx *= -1; } s.x = px; s.y = py; s.hit.clear(); if (p.lv('f_pinball')) { s.dmg *= 1.35; s.r *= 1.08; } this.fx.burst(s.x, s.y, 3, s.c, 50); }
          else { s.l = 0; p.shotEnd(s); }
        }
      }
      if (s.l <= 0 && s.bounce !== -9) { if (s.k === 'bolha' || s.k === 'bolhao' || s.ml - s.t < 0.02) p.shotEnd(s); continue; }
      for (const e of this.en) {
        if (e.spawn > 0 || e.hp <= 0 || s.hit.has(e.id) || hyp(e.x - s.x, (e.y - s.y) * 1.1) > e.r + s.r) continue;
        s.hit.add(e.id); if (e.inv) { s.l = ghosty ? s.l : 0; this.hurt(e, 1); this.fx.burst(s.x, s.y, 3, 0xffffff, 60); break; }
        p.onHit(e, s.dmg, s.x, s.y, Math.atan2(s.vy, s.vx), { proc: s.proc, shot: s });
        if (ghosty) continue; if (s.pierce-- <= 0) { s.l = 0; p.shotEnd(s); break; }
      }
    }
    this.shots = this.shots.filter((s) => s.l > 0);
  }
  updEb(dt: number) {
    for (const b of this.eb) {
      b.l -= dt; b.t += dt; if (b.acc) { const k = 1 + b.acc * dt; b.vx *= k; b.vy *= k; }
      if (b.turn) { const q = this.target(b.x, b.y); if (q) { const v = hyp(b.vx, b.vy), a = Math.atan2(q.y - b.y, q.x - b.x), k = Math.min(1, dt * b.turn); b.vx += (Math.cos(a) * v - b.vx) * k; b.vy += (Math.sin(a) * v - b.vy) * k; } }
      if (b.wave) { const v = hyp(b.vx, b.vy) || 1, s = Math.cos(b.t * 7) * b.wave * dt; b.x += (-b.vy / v) * s; b.y += (b.vx / v) * s; }
      b.x += b.vx * dt; b.y += b.vy * dt; if (this.hardWall(b.x, b.y) && b.k !== 3) { b.l = 0; this.fx.burst(b.x, b.y, 3, 0xff6a8a, 40); continue; }
      for (const p of this.players) if (!p.dead && hyp(p.x - b.x, p.y - 4 - b.y) < b.r + 5) { if (p.foam > 0) { b.l = 0; this.fx.burst(b.x, b.y, 4, 0x9ad4ff, 60); p.addPapo(1); } else if (p.vuln) { p.hit(); b.l = 0; } }
      for (const p of this.players) if (p.foam > 0 && hyp(p.x - b.x, p.y - b.y) < 46) { b.l = 0; this.fx.burst(b.x, b.y, 3, 0x9ad4ff, 50); }
    }
    this.eb = this.eb.filter((b) => b.l > 0);
  }
  updItems(dt: number) {
    for (const i of this.items) {
      i.t += dt; i.z += i.vz * dt; i.vz -= 420 * dt; if (i.z < 0) { i.z = 0; i.vz *= -0.45; i.vx *= 0.5; i.vy *= 0.5; } const d = Math.exp(-dt * 2.4); i.vx *= d; i.vy *= d; const nx = i.x + i.vx * dt, ny = i.y + i.vy * dt; if (!this.wall(nx, ny)) { i.x = nx; i.y = ny; } else { i.vx *= -0.5; i.vy *= -0.5; }
      if (i.t < 0.35) continue; if (this.clear && i.t > 1.2) i.pull = true; // sala limpa: tudo vem até você
      let b: Player | null = null, bd = 1e9; for (const p of this.players) { if (p.dead || (i.k === 'heart' && p.hp >= p.mhp)) continue; const q = hyp(p.x - i.x, p.y - i.y); if (q < bd) { bd = q; b = p; } } if (!b) continue;
      const rng = (i.k === 'dna' ? 62 : 34) * b.st.magnet; if (bd < rng || (i.pull && i.k !== 'heart')) { const v = 190 + i.t * 60; i.x += ((b.x - i.x) / (bd || 1)) * v * dt; i.y += ((b.y - i.y) / (bd || 1)) * v * dt; i.z = Math.max(i.z, 4); }
      if (bd < 13) { this.take(i, b); i.t = -1; }
    }
    this.items = this.items.filter((i) => i.t >= 0);
  }
  take(i: Item, p: Player) {
    const r = this.run; if (i.k === 'gold') { this.gold(1); sfx('gold'); this.fx.burst(i.x, i.y, 4, 0xffe45c, 50, { k: 1 }); }
    if (i.k === 'heart') { p.heal(1); } if (i.k === 'larva') { S.larvae++; r.larvae++; sfx('larva'); this.fx.say(p.x, p.y - 34, '+1 LARVA', 0x8fe0fa, 'body', 1.3); this.fx.burst(i.x, i.y, 12, [0x8fe0fa, 0xffffff], 90, { k: 1 }); store(); }
    if (i.k === 'dna') { sfx('xp'); r.xp += (r.runes.includes('r_tempestade') ? 1.45 : 1); const need = xpNeed(r.level); if (r.xp >= need) { r.xp -= need; r.level++; r.pend++; sfx('level'); this.fx.say(p.x, p.y - 36, 'MUTAÇÃO!', 0xb8ea5a, 'big', 1.4); this.fx.ring(p.x, p.y, 50, 0xb8ea5a, 0.5, 4); this.fx.burst(p.x, p.y, 20, [0xb8ea5a, 0xffffff], 130, { k: 1, s: 4 }); rumble(0.3, 100); } }
  }
  updAllies(dt: number) {
    for (const a of this.allies) {
      a.t += dt; a.cd -= dt; a.fl -= dt; if (a.tmp) a.l -= dt; const p = a.p, pw = p.st.dmg * p.st.minion * (1 + (this.run?.n ?? 0) * 0.16), rt = p.lv('ninhada') ? 0.75 : 1;
      if (a.k === 'tad') { const same = this.allies.filter((q) => q.k === 'tad' && q.p === p).length, an = this.t * 1.7 + (a.i / Math.max(1, same)) * 6.283, tx = p.x + Math.cos(an) * 28, ty = p.y + Math.sin(an) * 18, k = 1 - Math.exp(-dt * 6); a.x += (tx - a.x) * k; a.y += (ty - a.y) * k; if (a.cd <= 0) { const e = this.nearest(a.x, a.y, 165); if (e) { a.cd = 0.95 * rt; a.fl = 0.12; const an2 = Math.atan2(e.y - a.y, e.x - a.x), n = p.lv('f_cardume') ? 2 : 1; for (let i = 0; i < n; i++) this.shots.push(p.mkShot('gota', a.x, a.y, an2 + (i - (n - 1) / 2) * 0.24, 250, 3.4 * pw, { r: 3, l: 0.8, home: p.lv('f_cardume') ? 5 : 0, proc: false, ally: true, c: 0x84ecb4 })); sfx('bolha'); } else a.cd = 0.15; } }
      else if (a.k === 'mush') { if (a.cd <= 0) { const e = this.nearest(a.x, a.y, 150); if (e) { a.cd = 0.8 * rt; a.fl = 0.12; const an3 = Math.atan2(e.y - a.y, e.x - a.x), q = p.lv('m_rainha') ? 1 : 0; for (let i = -q; i <= q; i++) this.shots.push(p.mkShot('gota', a.x, a.y, an3 + i * 0.28, 230, 4 * pw, { r: 3, l: 0.8, proc: false, ally: true, c: q ? 0x7ae4ff : 0xe08cec })); } else a.cd = 0.15; } if (a.l <= 0) { this.fx.puff(a.x, a.y, 6, 0xe08cec); if (p.lv('m_rainha')) this.explode(a.x, a.y, 46, 16 * pw, p, { c: 0x7ae4ff }); if (p.lv('f_dracula') && Math.random() < 0.35) p.heal(1); } }
      else { const h = p.trail[Math.max(0, p.trail.length - 22)]; if (h) { const k = 1 - Math.exp(-dt * 9); a.x += (h[0] - a.x) * k; a.y += (h[1] - a.y) * k; } }
    }
    this.allies = this.allies.filter((a) => !a.tmp || a.l > 0);
  }
  wind(x: number) { return noise(x / 90, this.t * 0.5) - 0.5; }
}
import { offerMuts } from './offer.ts';
