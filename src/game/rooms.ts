import { S } from '../core/save.ts';
import { sfx } from '../core/audio.ts';
import { C } from '../gfx/pal.ts';
import { MUT, RAR } from '../data/mutations.ts';
import { EVENTS } from '../data/meta.ts';
import { MERCHANT } from '../data/story.ts';
import type { Cell } from './dungeon.ts';
import type { Actor, World } from './world.ts';

const act = (w: World, a: Partial<Actor> & { k: string; x: number; y: number }): Actor => { const q: Actor = { v: 0, r: 30, label: () => '', use: () => {}, t: 0, ...a }; w.acts.push(q); return q; };
/** Coloca o conteúdo das salas sem combate (e o baú da sala de elite). */
export function stockRoom(w: World, c: Cell) {
  const { cx, cy } = w.room, r = w.run, rng = r.rng; if (c.kind === 'start') return;
  if (c.kind === 'chest' || c.kind === 'elite') { const [x, y] = w.freeNear(cx, cy), e = c.kind === 'elite'; w.fx.burst(x, y, 20, [0xffd21c, 0xffffff], 120, { k: 1, s: 4 }); chest(w, x, y, e ? 2 : 0, e ? 'epic' : 'chest'); if (e) w.drop('gold', x, y, 6); if (e && Math.random() < 0.6) w.drop('larva', x, y, 1); }
  if (c.kind === 'shop') {
    act(w, { k: 'stall', x: cx, y: cy - 34, r: 0 }); act(w, { k: 'npc', npc: 8, x: cx, y: cy - 50, r: 0, label: () => '' }); w.fx.say(cx, cy - 104, rng.pick(MERCHANT).replace(/\*/g, ''), 0xffe8b0, 'body', 5);
    const p = w.players[0], ms = w.offer(p, 'chest', 3), inf = 1 + r.n * 0.12;
    const buy = (a: Actor, f: () => boolean | void) => { if (a.sold) return; if (r.gold < a.price!) { sfx('nope'); w.fx.say(a.x, a.y - 30, 'Faltam moscas!', 0xff8a8a); return; } if (f() === false) { sfx('nope'); return; } w.gold(-a.price!); a.sold = a.hidden = true; sfx('buy'); w.fx.burst(a.x, a.y, 14, [0xffe45c, 0xffffff], 90, { k: 1 }); };
    ms.forEach((id, i) => { const m = MUT[id], a: Actor = act(w, { k: 'ware', item: id, x: cx - 72 + i * 48, y: cy + 14, r: 22, bob: true, price: Math.round(RAR[m.rar].cost * inf), glow: RAR[m.rar].c, label: () => `${m.n} · ${a.price} moscas`, use: (q) => buy(a, () => { if (q.lv(id) >= m.max) { w.fx.say(a.x, a.y - 30, 'Já está no máximo!', 0xff8a8a); return false; } q.give(id); }) }); });
    const h: Actor = act(w, { k: 'ware', item: 'heart', x: cx + 72, y: cy + 14, r: 22, bob: true, price: Math.round(10 * inf), glow: 0xff5a5a, label: () => `Coração usado · ${h.price} moscas`, use: (q) => buy(h, () => { if (q.hp >= q.mhp) { w.fx.say(h.x, h.y - 30, 'Sua vida já está cheia!', 0xff8a8a); return false; } q.heal(2); }) });
    const d: Actor = act(w, { k: 'ware', item: 'reroll', x: cx, y: cy + 52, r: 22, bob: true, price: 8, glow: 0xffffff, label: () => `Trocar estoque · ${d.price} moscas`, use: () => { if (r.gold < d.price!) { sfx('nope'); w.fx.say(d.x, d.y - 30, 'Faltam moscas!', 0xff8a8a); return; } w.gold(-d.price!); w.acts.length = 0; const pr = d.price! + 6; stockRoom(w, c); const n = w.acts.find((q) => q.item === 'reroll'); if (n) n.price = pr; sfx('buy'); } });
  }
  if (c.kind === 'event') { const used = (S.run?.pacts ?? []) as string[]; void used; const ev = rng.pick(EVENTS); const a: Actor = act(w, { k: 'npc', npc: ev.npc, x: cx, y: cy, r: 40, label: () => `Falar com ${ev.n}`, on: () => !a.sold, use: () => w.ui.event(ev.id, a) }); }
  if (c.kind === 'shrine') { const a: Actor = act(w, { k: 'shrine', x: cx, y: cy, r: 42, glow: 0xd040e0, label: () => 'Fazer um pacto', on: () => !a.sold, use: () => w.ui.pact(a) }); }
}
export function chest(w: World, x: number, y: number, v: number, kind: 'chest' | 'epic' | 'boss'): Actor { const a: Actor = act(w, { k: 'chest', v, x, y, r: 32, glow: v ? 0xffd21c : 0xc07af0, label: () => 'Abrir baú', on: () => !a.sold, use: () => { a.sold = true; w.busy = true; a.v = v + 1; sfx('chest'); w.fx.burst(x, y - 8, 24, [0xffd21c, 0xffffff, 0xff8a3c], 140, { k: 1, s: 4 }); w.fx.shake(0.2); const al = w.players.filter((p) => !p.dead), nx = (i: number) => { if (al[i]) w.ui.pick(al[i], kind, () => nx(i + 1)); }; w.after(0.35, () => { w.busy = false; nx(0); }); } }); return a; }
export function bossReward(w: World, x: number, y: number) {
  void x; void y; const [a, b] = w.freeNear(w.room.cx, w.room.cy + 40); const ch = chest(w, a, b, 2, 'boss'); let sure = false; const [hx, hy] = w.freeNear(w.room.cx, w.room.cy - 70); act(w, { k: 'hole', x: hx, y: hy, r: 34, glow: 0x6cb0ff, label: () => (sure && !ch.sold ? 'Cair e largar o baú?' : 'Cair pro próximo andar'), use: () => { if (w.leaving || w.busy) return; if (!ch.sold && !sure) { sure = true; sfx('nope'); w.fx.say(ch.x, ch.y - 34, 'Ei! E o baú?', C.yellow, 'body', 2); return; } w.leaving = true; sfx('jump'); w.ui.fade(() => w.nextFloor()); } });
}
