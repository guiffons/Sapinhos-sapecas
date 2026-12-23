export interface Binds { up: string; down: string; left: string; right: string; jump: string; tongue: string; special: string; interact: string }
export const DEF_BINDS: Binds = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', jump: 'Space', tongue: 'ShiftLeft', special: 'KeyQ', interact: 'KeyE' };
export interface RunSave { frog: number; floor: number; hp: number; hpLost: number; gold: number; muts: Record<string, number>; xp: number; level: number; seed: number; time: number; kills: number; runes: string[]; heat: number; pacts: string[]; rerolls: number; bonus: { dmg: number; speed: number; hp: number }; ova: boolean; daily: boolean }
export interface Save {
  v: 2; larvae: number; ups: Record<string, number>;
  st: { kills: number; swallows: number; runs: number; deaths: number; wins: number; best: number; time: number; bestTime: number; dummy: number };
  ach: string[]; achNew: string[]; hat: string; frog: number; frog2: number; talks: string[]; fusions: string[]; muts: string[]; mobs: Record<string, number>;
  runes: string[]; heat: number; heatMax: number; intro: boolean; ending: boolean; daily: Record<string, number>; run: RunSave | null;
  o: { music: number; sfx: number; shake: number; flash: boolean; numbers: boolean; integer: boolean; touch: 'auto' | 'on' | 'off'; assist: boolean; /** toque: ataca sozinho, tamanho dos botões, canhoto */ autofire: boolean; btn: number; lefty: boolean; /** o que as setas do teclado fazem */ arrows: 'shoot' | 'walk'; binds: Binds };
}
const KEY = 'sapinhos-sapecas.save.v2';
export const fresh = (): Save => ({
  v: 2, larvae: 0, ups: {}, st: { kills: 0, swallows: 0, runs: 0, deaths: 0, wins: 0, best: 0, time: 0, bestTime: 0, dummy: 0 },
  ach: [], achNew: [], hat: '', frog: 0, frog2: 1, talks: [], fusions: [], muts: [], mobs: {}, runes: [], heat: 0, heatMax: 0, intro: false, ending: false, daily: {}, run: null,
  o: { music: 0.6, sfx: 0.8, shake: 1, flash: true, numbers: true, integer: false, touch: 'auto', assist: true, autofire: true, btn: 1, lefty: false, arrows: 'shoot', binds: { ...DEF_BINDS } },
});
/** Junta o que foi salvo com os padrões: save antigo ou incompleto nunca derruba o jogo. */
export function merge<T>(def: T, got: unknown): T {
  if (Array.isArray(def)) return (Array.isArray(got) ? got : def) as T;
  if (def && typeof def === 'object') {
    if (!got || typeof got !== 'object' || Array.isArray(got)) return def;
    const o: Record<string, unknown> = { ...(got as object) };
    for (const k in def) o[k] = merge((def as Record<string, unknown>)[k], (got as Record<string, unknown>)[k]);
    return o as T;
  }
  if (def === null) return (got ?? null) as T;
  return (typeof got === typeof def && !(typeof got === 'number' && !Number.isFinite(got)) ? got : def) as T;
}
function load(): Save {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch { return fresh(); }
  if (!raw) return fresh();
  try { return merge(fresh(), JSON.parse(raw)); } catch {
    try { localStorage.setItem(KEY + '.corrompido', raw); } catch { /* sem espaço */ }
    return fresh();
  }
}
export let S: Save = typeof localStorage === 'undefined' ? fresh() : load();
export function store() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* modo privado */ } }
export function wipe() { const o = S.o; S = fresh(); S.o = o; store(); }
