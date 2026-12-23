import { app, type Scene } from '../app.ts';
import { intensity, music, sfx } from '../core/audio.ts';
import { hint, input, menu, mouse } from '../core/input.ts';
import { Rng } from '../core/math.ts';
import { S, store } from '../core/save.ts';
import { BOSS_INFO, SHAMAN_IDLE, type Line } from '../data/story.ts';
import { fill, makeCamp, nextTalk } from '../game/camp.ts';
import { checkCounters, unlock } from '../game/progress.ts';
import { crosshair, drawWorld } from '../game/render.ts';
import { World, type Ui } from '../game/world.ts';
import { toggleFull } from '../platform.ts';
import { C, rgba } from '../gfx/pal.ts';
import { text, tw } from '../gfx/text.ts';
import { drawHud } from '../ui/hud.ts';
import { H, keycap, type G } from '../ui/kit.ts';
import { Dex, FrogCard, Hats, Options, Pause, Runes, Shaman, WellM } from '../ui/meta.ts';
import { BossIntro, EventM, Over, PactM, Pick, Say } from '../ui/modals.ts';
import { edgeL } from '../core/view.ts';
import { net } from '../net/coop.ts';
import { Story } from './story.ts';
import { title_ } from './title.ts';

const today = () => new Date().toLocaleDateString('sv');
export class Play implements Scene, Ui {
  k = 'play'; wide = true; w!: World; sec = 0; over_ = false;
  enter() { app.world = this.w; }
  leave() { app.world = null; intensity(0); }
  camp() { this.over_ = false; this.w = makeCamp(this, input.coop); app.world = this.w; music('camp'); intensity(0); if (S.st.runs === 0 && nextTalk()?.id === 'a0') setTimeout(() => { if (app.scene === this && this.w.camp && !app.modals.length) this.talk(); }, 900); }
  begin(daily: boolean) {
    this.over_ = false; const seed = daily ? Number(today().replace(/-/g, '')) : (Math.random() * 1e9) | 0, w = new World(false); w.ui = this; this.w = w; app.world = w; S.st.runs++; S.run = null; store();
    w.startRun({ frogs: input.coop ? [S.frog, S.frog2] : [S.frog], seed, runes: daily ? [] : [...S.runes], heat: daily ? 0 : S.heat, daily }); if (input.coop) unlock(w, 'coop');
  }
  resume() { const r = S.run!; const w = new World(false); w.ui = this; this.w = w; app.world = w; w.startRun({ frogs: [r.frog], seed: r.seed, runes: r.runes, heat: r.heat, save: r }); }
  // ---- Ui
  pick: Ui['pick'] = (p, kind, done) => { app.push(new Pick(this.w, p, kind, done)); };
  say(l: Line[], done?: () => void) { app.push(new Say(l, this.w.players[0].frog, done)); }
  event: Ui['event'] = (id, a) => { app.push(new EventM(this.w, id, a)); };
  pact: Ui['pact'] = (a) => { app.push(new PactM(this.w, a)); };
  toast: Ui['toast'] = (ic, a, b) => { app.toasts.push({ ic, a, b, t: 0 }); };
  fade(mid: () => void) { app.go(mid, 0.18); }
  bossIntro(k: string, done: () => void) { const go = () => { sfx('roar'); app.push(new BossIntro(k, done)); }; if (S.talks.includes(k)) return go(); S.talks.push(k); this.say(BOSS_INFO[k].l, go); }
  talk() { const t = nextTalk(); if (t) { S.talks.push(t.id); store(); this.say(t.l, () => { if (S.larvae > 0) this.open('shop'); }); } else if (Math.random() < 0.35) this.say([{ who: 7, n: 'Vovô Xamã', t: new Rng(Date.now()).pick(SHAMAN_IDLE) }], () => this.open('shop')); else this.open('shop'); }
  open(k: string) {
    if (k === 'shaman') return this.talk(); if (k === 'shop') return void app.push(new Shaman()); if (k === 'runes') return void app.push(new Runes()); if (k === 'hats') return void app.push(new Hats()); if (k === 'board') return void app.push(new Dex(0));
    if (k === 'well') return void app.push(new WellM((d) => { const p = this.w.players[0]; p.frozen = true; sfx('jump'); sfx('splash', 0.35); app.go(() => this.begin(d), 0.45); }));
    if (k.startsWith('frog:')) { const i = +k.slice(5), who = this.w.players.length > 1 && this.w.near[1]?.npc === i && this.w.near[0]?.npc !== i ? 1 : 0; app.push(new FrogCard(i, () => { const p = this.w.players[who]; if (who) S.frog2 = i; else S.frog = i; store(); p.frog = i; p.def = new (p.constructor as typeof import('../game/player.ts').Player)(this.w, i, who).def; p.recalc(); p.hp = p.mhp; p.sq = -3; sfx('croak'); this.w.fx.puff(p.x, p.y, 12); fill(this.w); })); }
  }
  over(win: boolean) {
    if (this.over_) return; this.over_ = true; const w = this.w, r = w.run; music(''); S.st.time += r.time; S.run = null; if (!win) S.st.deaths++; let best = false; const old = S.st.best; S.st.best = Math.max(S.st.best, win ? 5 : r.n); best = S.st.best > old;
    if (win) { S.st.wins++; if (!S.st.bestTime || r.time < S.st.bestTime) { S.st.bestTime = r.time; best = true; } S.heatMax = Math.min(5, Math.max(S.heatMax, r.heat + 1)); unlock(w, 'win'); if (r.heat >= 3) unlock(w, 'heat3'); }
    if (r.daily) { const v = Math.round(r.kills * 10 + r.n * 600 + r.goldTot * 2 + (win ? 3000 : 0)), d = today(); if (v > (S.daily[d] ?? 0)) { S.daily[d] = v; best = true; } } checkCounters(); store();
    if (!win) setTimeout(() => { if (this.over_) music('camp'); }, 1500); app.push(new Over(w, win, () => app.go(() => this.begin(r.daily)), () => (win ? app.to(new Story('end', () => startCamp())) : app.go(() => this.camp())), best));
  }
  quitRun() { app.go(() => { app.clear(); S.run = null; S.st.time += this.w.run?.time ?? 0; store(); this.camp(); }); }
  frame(g: G, dt: number) {
    const w = this.w, top = app.modals[app.modals.length - 1], stop = app.modals.some((m) => !m.live);
    if (input.remote) net.aim(w); if (!stop) w.update(dt); if ((this.sec += dt) > 1) { this.sec = 0; checkCounters(); }
    if (app.fast && !top) return; drawWorld(g, w); if (!top || top.live) { drawHud(g, w); this.tips(g); if (!top) crosshair(g, w); }
    if (!app.modals.length && app.fade.t < 0 && !w.leaving && (menu.pause || lost)) { lost = false; sfx('back'); app.push(new Pause(w, () => (w.camp ? app.to(title_) : this.quitRun()), () => app.push(new Options(toggleFull)), w.camp || input.coop || w.run.daily ? undefined : () => { store(); app.to(title_); })); } lost = false;
  }
  /** Ensina os controles jogando, sem tela de tutorial. */
  tips(g: G) { const w = this.w; if (input.device === 'touch' || S.st.runs > 2 || (!w.camp && w.run.n > 0)) return; const b = S.o.binds, pad = input.device === 'pad', L: [string, string][] = pad ? [['LS', 'andar'], ['RS', 'mirar'], ['RT', 'cuspir'], ['A', 'pular'], ['LT', 'língua']] : [[[b.up, b.left, b.down, b.right].map((q) => q.replace('Key', '')).join(''), 'andar'], [S.o.arrows === 'shoot' ? 'CLIQUE / SETAS' : 'CLIQUE', 'cuspir'], [hint('jump'), 'pular'], [hint('tongue'), 'língua']]; let y = H - 12 - L.length * 15; if (w.run && w.bossE) return; L.forEach(([k, s]) => { const kw = Math.max(11, tw(k, 'tiny') + 6); const x = edgeL() + 10; keycap(g, k, x + kw / 2, y + 4); text(g, s, x + 6 + kw, y, { c: C.cream, out: C.ink }); y += 15; }); }
}
let lost = false; addEventListener('blur', () => { if (app.scene instanceof Play && !app.modals.length && !app.scene.w.camp && !input.coop) lost = true; });
export const startCamp = () => { const p = new Play(); app.to({ k: 'x', frame() {}, enter() { app.scene = p; p.camp(); p.enter(); } }); };
export const resumeRun = () => { const p = new Play(); app.scene = p; p.resume(); p.enter(); };
void rgba; void mouse;
