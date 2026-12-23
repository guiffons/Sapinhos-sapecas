import { S } from '../core/save.ts';
import { FROGS } from '../data/frogs.ts';
import { CAMP_TALK } from '../data/story.ts';
import type { Cell } from './dungeon.ts';
import { frogOpen } from './progress.ts';
import { Player } from './player.ts';
import { World, type Actor } from './world.ts';

export const nextTalk = () => CAMP_TALK.find((q) => !S.talks.includes(q.id) && q.if(S.st));
/** Monta o acampamento: a turma em volta da fogueira e uma estação pra cada sistema. */
export function makeCamp(ui: World['ui'], coop: boolean): World {
  const w = new World(true); w.ui = ui; if (!frogOpen(S.frog)) S.frog = 0; if (!frogOpen(S.frog2)) S.frog2 = 1; w.players = [new Player(w, S.frog, 0)]; if (coop) w.players.push(new Player(w, S.frog2, 1));
  const c: Cell = { x: 0, y: 0, kind: 'camp', seen: true, done: true, doors: [], seed: 4242, st: {}, dist: 0 }; w.loadRoom(c); fill(w); w.players.forEach((p, i) => p.place(w.room.cx - 10 + i * 24, w.room.cy - 44)); return w;
}
export function fill(w: World) {
  const { cx, cy, gw } = w.room, r = w.room; w.acts = []; w.en = []; const solid = (x: number, y: number, a = 1, b = 1) => { for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) r.block[(Math.floor((y - 4) / 16) - j) * gw + Math.floor((x - (a - 1) * 8) / 16) + i] = 1; };
  const act = (k: string, x: number, y: number, label: string, use: (() => void) | null, o: Partial<Actor> = {}) => { const a: Actor = { k, v: 0, x, y, r: use ? 36 : 0, label: () => label, use: () => use?.(), t: Math.random() * 6, ...o }; w.acts.push(a); return a; };
  act('fire', cx, cy + 16, '', null); solid(cx, cy + 16, 2, 1); act('well', cx, cy - 104, 'Pular no Poço', () => w.ui.open('well'), { r: 64, glow: 0x6cb0ff }); solid(cx, cy - 104, 5, 2);
  act('runestone', cx - 104, cy - 108, 'Runas', () => w.ui.open('runes'), { glow: 0x84ecb4 }); solid(cx - 104, cy - 108, 2); act('board', cx + 108, cy - 112, 'Conquistas e Brejopédia', () => w.ui.open('board'), { r: 38 }); solid(cx + 108, cy - 112, 3);
  act('tent', cx - 236, cy - 96, '', null); solid(cx - 236, cy - 96, 4); act('tent', cx + 228, cy - 80, '', null, { v: 1 }); solid(cx + 228, cy - 80, 4);
  act('cauldron', cx - 168, cy - 10, '', null, { glow: 0x9dff7a }); solid(cx - 168, cy - 10, 2); act('npc', cx - 208, cy + 2, 'Falar com o Vovô Xamã', () => w.ui.open('shaman'), { npc: 7, r: 46 }); act('mirror', cx + 178, cy + 14, 'Chapéus', () => w.ui.open('hats'), { glow: 0x9ad4e8 }); solid(cx + 178, cy + 14, 2);
  act('lantern', cx - 60, cy - 60, '', null, { glow: 0xffc070 }); act('lantern', cx + 66, cy - 60, '', null, { glow: 0xffc070 }); const d = w.spawn('dummy', cx + 236, cy + 62, 0.01); d.spawn = 0; solid(cx + 236, cy + 62);
  if (S.st.wins > 0) act('moon', cx + 200, r.gh * 16 - 116, '', null, { glow: 0xffe88c });
  const L = FROGS.map((_, i) => i).filter((i) => !w.players.some((p) => p.frog === i)); L.forEach((i, j) => { const a = Math.PI * (0.02 + (j / (L.length - 1)) * 0.96), x = cx + Math.cos(a) * 118, y = cy + 26 + Math.sin(a) * 66; act('frog', x, y, frogOpen(i) ? FROGS[i].n : '???', () => w.ui.open('frog:' + i), { npc: i, v: frogOpen(i) ? 0 : 1, r: 30 }); });
}
