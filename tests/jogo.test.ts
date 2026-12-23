import test from 'node:test';
import assert from 'node:assert/strict';
import { Rng } from '../src/core/math.ts';
import { fresh, merge } from '../src/core/save.ts';
import { ACHS, EVENTS, HAT_NAMES, PACTS, RUNES, UPS } from '../src/data/meta.ts';
import { FROGS } from '../src/data/frogs.ts';
import { ALL_MUTS, BASE, FUSIONS, MUT, MUTS, OWN, useful } from '../src/data/mutations.ts';
import { COSTUME } from '../src/gfx/costumes.ts';
import { Tile } from '../src/gfx/tiles.ts';
import { cellAt, DIRS, makeFloor, makeRoom, OPP } from '../src/game/dungeon.ts';
import { offerMuts, readyFusions } from '../src/game/offer.ts';

const andares = Array.from({ length: 5 }, (_, n) => Array.from({ length: 40 }, (_, s) => makeFloor(n, s * 7919 + 13)));

test('masmorra: todo andar é conexo, com portas casadas e um chefe só', () => {
  for (const f of andares.flat()) {
    const vistos = new Set([f.start]), fila = [f.start];
    for (const c of fila) for (const d of c.doors) {
      const v = cellAt(f, c.x + DIRS[d][0], c.y + DIRS[d][1]); assert.ok(v, 'porta pro nada'); assert.ok(v.doors.includes(OPP[d]), 'porta de mão única');
      if (!vistos.has(v)) { vistos.add(v); fila.push(v); }
    }
    assert.equal(vistos.size, f.cells.size); const t = [...f.cells.values()].map((c) => c.kind);
    assert.equal(t.filter((k) => k === 'boss').length, 1); assert.ok(t.includes('shop') && t.includes('combat')); assert.equal(f.boss.doors.length, 1);
  }
});

test('masmorra: a mesma semente gera o mesmo andar', () => {
  const s = (seed: number) => [...makeFloor(2, seed).cells.values()].map((c) => `${c.x},${c.y},${c.kind},${c.doors}`).join('|');
  assert.equal(s(42), s(42)); assert.notEqual(s(42), s(43));
});

test('salas: dá pra andar de qualquer porta até qualquer outra', () => {
  for (const f of andares.flatMap((a) => a.slice(0, 6))) for (const c of f.cells.values()) {
    const r = makeRoom(c, f.n), livre = (i: number) => (r.g[i] === Tile.Floor || r.g[i] === Tile.Spike) && !r.block[i], T = 16;
    const perto = (x: number, y: number) => { let m = -1, md = 1e9; for (let i = 0; i < r.g.length; i++) if (livre(i)) { const q = Math.hypot((i % r.gw + 0.5) * T - x, (Math.floor(i / r.gw) + 0.5) * T - y); if (q < md) { md = q; m = i; } } return m; };
    const ini = perto(r.cx, r.cy), v = new Set([ini]), fila = [ini];
    for (const i of fila) for (const o of [1, -1, r.gw, -r.gw]) { const j = i + o; if (Math.abs((j % r.gw) - (i % r.gw)) <= 1 && livre(j) && !v.has(j)) { v.add(j); fila.push(j); } }
    for (const d of r.doors) assert.ok(v.has(perto(d.x, d.y)), `${c.kind} andar ${f.n} semente ${c.seed} porta ${d.d}`);
  }
});

test('mutações: ids únicos, textos em todos os níveis e fusões possíveis', () => {
  assert.equal(new Set(ALL_MUTS.map((m) => m.id)).size, ALL_MUTS.length);
  for (const m of ALL_MUTS) for (let l = 1; l <= m.max; l++) { assert.ok(m.d(l).length > 5 && !/undefined|NaN/.test(m.d(l)), m.id); const s = { ...BASE }; m.ap?.(s, l); for (const v of Object.values(s)) if (typeof v === 'number') assert.ok(Number.isFinite(v), m.id); }
  for (const f of FUSIONS) { assert.equal(f.from?.length, 2); for (const q of f.from!) assert.ok(MUTS.some((m) => m.id === q), `${f.id} ← ${q}`); }
});

test('ofertas: sem repetição, respeitam o máximo e a fusão pronta aparece', () => {
  const p = (muts: Record<string, number>, frog = 0) => ({ frog, muts, st: { luck: 0 }, lv: (id: string) => muts[id] ?? 0 });
  for (let i = 0; i < 300; i++) { const o = offerMuts(p({ baba: MUT.baba.max }), 'level', new Rng(i)); assert.equal(o.length, 3); assert.equal(new Set(o).size, 3); assert.ok(!o.includes('baba')); }
  for (const f of FUSIONS) { const m = Object.fromEntries(f.from!.map((q) => [q, 1])); assert.ok(readyFusions(m).includes(f)); assert.ok(offerMuts(p(m), 'level', new Rng(1)).some((q) => FUSIONS.some((x) => x.id === q))); }
  for (let i = 0; i < 100; i++) for (const q of offerMuts(p({}), 'boss', new Rng(i))) assert.ok(MUT[q].rar >= 2);
  assert.deepEqual(offerMuts(p(Object.fromEntries(ALL_MUTS.map((m) => [m.id, m.max]))), 'level', new Rng(1)), []);
});

test('exclusivas: cada sapo tem as suas cinco, só ele recebe, e a primeira escolha sempre traz uma', () => {
  FROGS.forEach((f, i) => {
    assert.equal(OWN.filter((m) => m.own === i).length, 5, f.n); assert.ok(f.esp && f.lat && f.fato, f.n);
    for (let s = 0; s < 150; s++) { const o = offerMuts({ frog: i, muts: {}, st: { luck: 0 }, lv: () => 0 }, 'level', new Rng(s)); assert.ok(o.some((q) => MUT[q].own === i), f.n); for (const q of o) assert.ok(useful(q, i), `${f.n} ← ${q}`); }
  });
});

test('visual: toda mutação muda alguma coisa no sapo', () => { for (const m of ALL_MUTS) { const c = COSTUME[m.id]; assert.ok(c && (c.w?.length || c.top || c.eyes || c.mouth || c.skin || c.half), m.id); } });

test('save: arquivo antigo, incompleto ou estragado vira um save válido', () => {
  const s = merge(fresh(), { larvae: 7, st: { kills: 'muitos', runs: 3 }, ach: null, o: { music: NaN, binds: { up: 'KeyI' } } });
  assert.equal(s.larvae, 7); assert.equal(s.st.kills, 0); assert.equal(s.st.runs, 3); assert.deepEqual(s.ach, []); assert.equal(s.o.music, 0.6); assert.equal(s.o.binds.up, 'KeyI'); assert.equal(s.o.binds.down, 'KeyS');
  for (const lixo of [null, 3, 'oi', []]) assert.deepEqual(merge(fresh(), lixo), fresh());
});

test('conteúdo: ids únicos e chapéus de conquista existem', () => {
  for (const L of [RUNES, UPS, ACHS, PACTS, EVENTS] as { id: string }[][]) assert.equal(new Set(L.map((q) => q.id)).size, L.length);
  for (const a of ACHS) if (a.hat) assert.ok(HAT_NAMES[a.hat], a.id);
});
