import { S, store } from '../core/save.ts';
import { sfx } from '../core/audio.ts';
import { ACHS } from '../data/meta.ts';
import { FROGS } from '../data/frogs.ts';
import type { World } from './world.ts';

let toast: (ic: string, a: string, b: string) => void = () => {};
export const onToast = (f: typeof toast) => { toast = f; };
export const has = (id?: string) => !id || S.ach.includes(id);
export const frogOpen = (i: number) => has(FROGS[i].req);
export function unlock(_w: World | null, id: string) {
  if (S.ach.includes(id)) return; const a = ACHS.find((q) => q.id === id); if (!a) return;
  S.ach.push(id); S.achNew.push(id); S.larvae += a.larva; sfx('ach'); toast(a.ic, a.n, `${a.d} · +${a.larva} larva${a.larva > 1 ? 's' : ''}`);
  FROGS.forEach((f) => { if (f.req === id) toast('papo', `${f.n} entrou pra turma!`, 'Escolha no acampamento'); });
  if (FROGS.every((_, i) => frogOpen(i))) unlock(null, 'allfrogs'); store();
}
/** Conquistas por contagem; barato o bastante pra rodar a cada segundo. */
export function checkCounters() { const st: Record<string, number> = { kills: S.st.kills, swallows: S.st.swallows, fusions: S.fusions.length }; for (const a of ACHS) if (a.stat && a.max && st[a.stat] >= a.max) unlock(null, a.id); }
