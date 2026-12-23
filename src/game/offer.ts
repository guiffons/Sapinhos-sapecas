import type { Rng } from '../core/math.ts';
import { FUSIONS, MUT, MUTS, RAR } from '../data/mutations.ts';
import type { PickKind } from './world.ts';

export interface OfferCtx { muts: Record<string, number>; st: { luck: number }; lv(id: string): number }
export const readyFusions = (muts: Record<string, number>) => FUSIONS.filter((f) => !muts[f.id] && f.from!.every((q) => muts[q]));
/** Sorteia as opções. Fusão pronta sempre aparece primeiro; linhagens que você já tem saem um pouco mais. */
export function offerMuts(p: OfferCtx, kind: PickKind, rng: Rng, n = 3 + p.lv('trevo')): string[] {
  const fam: Record<string, number> = {}; for (const k in p.muts) fam[MUT[k].fam] = (fam[MUT[k].fam] ?? 0) + 1;
  const min = kind === 'boss' ? 2 : kind === 'epic' ? 1 : 0, luck = 1 + p.st.luck + (kind === 'chest' ? 0.6 : 0), out: string[] = [], fus = readyFusions(p.muts);
  if (fus.length) out.push(rng.pick(fus).id);
  const base = MUTS.filter((m) => (p.muts[m.id] ?? 0) < m.max); let pool = base.filter((m) => m.rar >= min); if (pool.length < n) pool = base;
  const w = (id: string) => { const m = MUT[id]; let v: number = RAR[m.rar].w * (m.rar ? luck : 1); v *= 1 + Math.min(3, fam[m.fam] ?? 0) * 0.22; if (p.muts[id]) v *= 1.15; for (const f of FUSIONS) if (!p.muts[f.id] && f.from!.includes(id) && !p.muts[id] && f.from!.some((q) => p.muts[q])) v *= 1.6; return v; };
  while (out.length < n && pool.length) { const m = rng.weighted(pool, (q) => w(q.id)); out.push(m.id); pool = pool.filter((q) => q !== m); }
  return out;
}
