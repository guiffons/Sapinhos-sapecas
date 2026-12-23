import { Rng } from '../core/math.ts';
import { BIOMES, CAMP_BIOME, Tile, type Biome } from '../gfx/tiles.ts';

export type RoomKind = 'start' | 'combat' | 'elite' | 'chest' | 'shop' | 'event' | 'shrine' | 'boss' | 'camp';
export type Dir = 'N' | 'S' | 'W' | 'E';
export const DIRS: Record<Dir, [number, number]> = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };
export const OPP: Record<Dir, Dir> = { N: 'S', S: 'N', W: 'E', E: 'W' };
export interface Door { d: Dir; /** centro do portão, em px */ x: number; y: number; to: Cell | null }
export interface PropE { k: string; v: number; x: number; y: number; hp: number; /** tile bloqueado */ t: number; solid: boolean; tnt?: boolean; sh: number }
export interface RoomData { b: Biome; gw: number; gh: number; g: Uint8Array; /** 1 = prop sólido */ block: Uint8Array; doors: Door[]; props: PropE[]; torches: { x: number; y: number }[]; seed: number; cx: number; cy: number }
export interface Cell { x: number; y: number; kind: RoomKind; seen: boolean; done: boolean; doors: Dir[]; seed: number; data?: RoomData; /** estado que persiste ao voltar */ st: Record<string, unknown>; dist: number }
export interface Floor { n: number; cells: Map<string, Cell>; start: Cell; boss: Cell }
const key = (x: number, y: number) => x + ',' + y;

/** Gera o mapa do andar: árvore com becos sem saída; o chefe fica no beco mais distante. */
export function makeFloor(n: number, seed: number): Floor {
  const rng = new Rng(seed * 31 + n * 977 + 7), want = 10 + Math.min(3, n);
  for (let tries = 0; ; tries++) {
    const cells = new Map<string, Cell>(), mk = (x: number, y: number, dist: number): Cell => { const c: Cell = { x, y, kind: 'combat', seen: false, done: false, doors: [], seed: rng.i(1, 1e9), st: {}, dist }; cells.set(key(x, y), c); return c; };
    const start = mk(0, 0, 0), q = [start]; let guard = 0;
    while (cells.size < want && guard++ < 400) {
      const c = rng.pick(q), d = rng.pick(['N', 'S', 'W', 'E'] as Dir[]), [dx, dy] = DIRS[d], x = c.x + dx, y = c.y + dy;
      if (cells.has(key(x, y)) || Math.abs(x) > 4 || Math.abs(y) > 3) continue;
      let nb = 0; for (const [a, b] of Object.values(DIRS)) if (cells.has(key(x + a, y + b))) nb++;
      if (nb > 1 || (c === start && start.doors.length > 2)) continue;
      const m = mk(x, y, c.dist + 1); c.doors.push(d); m.doors.push(OPP[d]); q.push(m);
    }
    const ends = [...cells.values()].filter((c) => c !== start && c.doors.length === 1).sort((a, b) => b.dist - a.dist);
    if ((ends.length < 4 || ends[0].dist < 4) && tries < 300) continue;
    const boss = ends.shift()!; boss.kind = 'boss'; start.kind = 'start';
    const spec: RoomKind[] = ['chest', 'shop', 'elite', 'event']; if (n > 0) spec.push('shrine');
    const rest = rng.shuf([...cells.values()].filter((c) => c.kind === 'combat' && !ends.includes(c)));
    for (const k of spec) { const c = ends.shift() ?? rest.shift(); if (c) c.kind = k; }
    start.seen = start.done = true;
    return { n, cells, start, boss };
  }
}
export const cellAt = (f: Floor, x: number, y: number) => f.cells.get(key(x, y));

const SMALL: RoomKind[] = ['chest', 'shop', 'event', 'shrine', 'start'];
/** Constrói a sala de uma célula. Sempre garante que toda porta é alcançável a pé. */
export function makeRoom(c: Cell, floor: number): RoomData {
  const b = c.kind === 'camp' ? CAMP_BIOME : BIOMES[Math.min(4, floor)];
  for (let tries = 0; ; tries++) { const r = tryRoom(c, b, new Rng(c.seed + tries * 101), tries > 24); if (r) return r; }
}
function tryRoom(c: Cell, b: Biome, rng: Rng, plain: boolean): RoomData | null {
  const small = SMALL.includes(c.kind), bossR = c.kind === 'boss', camp = c.kind === 'camp';
  const iw = camp ? 38 : small ? 20 : bossR ? 40 : rng.i(32, 42), ih = camp ? 24 : small ? 12 : bossR ? 25 : rng.i(18, 25);
  const mx = Math.max(4, Math.ceil((42 - iw) / 2)), my = Math.max(5, Math.ceil((25 - ih) / 2)), gw = iw + mx * 2, gh = ih + my * 2;
  const g = new Uint8Array(gw * gh).fill(Tile.Wall), block = new Uint8Array(gw * gh), at = (x: number, y: number) => y * gw + x;
  const x0 = mx, y0 = my, x1 = mx + iw - 1, y1 = my + ih - 1, cx = Math.floor(gw / 2), cy = Math.floor(gh / 2);
  const rect = (a: number, q: number, w: number, h: number, t: number) => { for (let y = q; y < q + h; y++) for (let x = a; x < a + w; x++) if (x >= x0 && y >= y0 && x <= x1 && y <= y1) g[at(x, y)] = t; };
  rect(x0, y0, iw, ih, Tile.Floor);
  // cantos cortados deixam a sala menos "caixa"
  if (!b.straight || camp) for (const [sx, sy] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) { const k = camp ? 5 : rng.i(1, small ? 3 : 5); for (let i = 0; i < k; i++) for (let j = 0; j < k - i; j++) g[at(sx + (sx === x0 ? i : -i), sy + (sy === y0 ? j : -j))] = Tile.Wall; }
  else if (!small && rng.ch(0.6)) { const k = rng.i(2, 4), h = rng.i(2, 3); for (const [sx, sy] of rng.shuf([[x0, y0], [x1 - k + 1, y0], [x0, y1 - h + 1], [x1 - k + 1, y1 - h + 1]]).slice(0, rng.i(1, 4))) rect(sx, sy, k, h, Tile.Wall); }
  const props: PropE[] = [], put = (k: string, tx: number, ty: number, o: Partial<PropE> = {}) => { if (g[at(tx, ty)] !== Tile.Floor || block[at(tx, ty)]) return; const solid = o.solid ?? true; if (solid) block[at(tx, ty)] = 1; props.push({ k, v: b.id === 9 ? 0 : b.id, x: tx * 16 + 8, y: ty * 16 + 13, hp: 1e9, t: at(tx, ty), solid, sh: 0, ...o }); };
  const breakable = (k: string) => ['pot', 'crate', 'barrel', 'tnt', 'bones'].includes(k);
  if (!plain && !small && !camp) {
    const lay = bossR ? 'boss' : rng.pick(['pilares', 'lagos', 'ilha', 'cruz', 'ruinas', 'espinhos', 'canal']);
    const L = Tile.Liquid, W = Tile.Wall;
    if (lay === 'pilares') for (const fx of [0.25, 0.5, 0.75]) for (const fy of [0.3, 0.72]) { if (rng.ch(0.8)) rect(Math.round(x0 + iw * fx) - 1, Math.round(y0 + ih * fy) - 1, rng.i(2, 3), 2, rng.ch(0.75) ? W : L); }
    if (lay === 'lagos') for (let i = 0; i < rng.i(2, 4); i++) rect(rng.i(x0 + 2, x1 - 9), rng.i(y0 + 2, y1 - 6), rng.i(4, 8), rng.i(3, 5), L);
    if (lay === 'ilha') { const w = rng.i(10, 14), h = rng.i(7, 9); rect(cx - (w >> 1), cy - (h >> 1), w, h, L); rect(cx - (w >> 1) + 3, cy - (h >> 1) + 2, w - 6, h - 4, Tile.Floor); rect(cx - 1, cy - (h >> 1), 3, h, Tile.Floor); if (rng.ch(0.5)) rect(cx - (w >> 1), cy - 1, w, 3, Tile.Floor); }
    if (lay === 'cruz') { rect(cx - 6, cy - 1, 4, 2, W); rect(cx + 3, cy - 1, 4, 2, W); rect(cx - 1, cy - 5, 2, 3, W); rect(cx - 1, cy + 3, 2, 3, W); }
    if (lay === 'ruinas') for (let i = 0; i < 6; i++) { const h = rng.ch(0.5); rect(rng.i(x0 + 3, x1 - 6), rng.i(y0 + 3, y1 - 4), h ? rng.i(3, 6) : 2, h ? 2 : rng.i(2, 4), rng.ch(0.8) ? W : L); }
    if (lay === 'canal') { const v = rng.ch(0.5); if (v) { const x = rng.ch(0.5) ? cx - 9 : cx + 7; rect(x, y0, 3, ih, L); rect(x, cy - 1, 3, 3, Tile.Floor); rect(x, y0 + 2, 3, 2, Tile.Floor); rect(x, y1 - 3, 3, 2, Tile.Floor); } else { rect(x0, cy + 4, iw, 3, L); rect(cx - 2, cy + 4, 4, 3, Tile.Floor); rect(x0 + 4, cy + 4, 3, 3, Tile.Floor); rect(x1 - 6, cy + 4, 3, 3, Tile.Floor); } }
    if (lay === 'espinhos') for (const [fx, fy] of [[0.28, 0.3], [0.72, 0.3], [0.28, 0.7], [0.72, 0.7]]) rect(Math.round(x0 + iw * fx) - 2, Math.round(y0 + ih * fy) - 1, 4, 3, Tile.Spike);
    if (lay !== 'espinhos' && !bossR && b.id > 0 && rng.ch(0.35)) rect(rng.i(x0 + 3, x1 - 6), rng.i(y0 + 3, y1 - 4), 3, 3, Tile.Spike);
    if (bossR && b.id !== 1) for (const [fx, fy] of [[0.12, 0.16], [0.88, 0.16], [0.12, 0.84], [0.88, 0.84]]) rect(Math.round(x0 + iw * fx) - 2, Math.round(y0 + ih * fy) - 1, 4, 3, b.id === 3 ? W : L);
  }
  if (camp) { rect(x0 + 1, y1 - 6, 8, 5, Tile.Liquid); rect(x1 - 9, y1 - 4, 9, 4, Tile.Liquid); }
  // portas: corredor de 3 tiles cortando a parede
  const doors: Door[] = [];
  for (const d of c.doors) {
    const [dx, dy] = DIRS[d]; let x = cx, y = cy, gx = 0, gy = 0;
    while (x >= 0 && y >= 0 && x < gw && y < gh) { const inside = x >= x0 && x <= x1 && y >= y0 && y <= y1; for (let k = -1; k <= 1; k++) { const i = at(x + (dy ? k : 0), y + (dx ? k : 0)); if (!inside || g[i] === Tile.Wall) g[i] = Tile.Floor; if (!inside || Math.abs(x - cx) + Math.abs(y - cy) > 9 && (dx ? Math.min(x - x0, x1 - x) < 3 : Math.min(y - y0, y1 - y) < 3)) g[i] = Tile.Floor; } if (inside) { gx = x; gy = y; } x += dx; y += dy; }
    doors.push({ d, x: gx * 16 + 8 + dx * 16, y: gy * 16 + 8 + dy * 16 + (d === 'N' ? 8 : 6), to: null });
  }
  // alcance a pé a partir do centro (sem contar líquido)
  if (g[at(cx, cy)] !== Tile.Floor) { let ok = false; for (let r = 1; r < 6 && !ok; r++) for (let a = -r; a <= r && !ok; a++) if (g[at(cx + a, cy + r)] === Tile.Floor) ok = true; if (!ok) return null; }
  const seen = new Uint8Array(gw * gh); let sx = cx, sy = cy; find: for (let r = 0; r < 8; r++) for (let a = -r; a <= r; a++) for (let q = -r; q <= r; q++) if (g[at(cx + a, cy + q)] === Tile.Floor) { sx = cx + a; sy = cy + q; break find; }
  const st = [at(sx, sy)]; seen[st[0]] = 1; let cnt = 0;
  while (st.length) { const i = st.pop()!; cnt++; for (const o of [1, -1, gw, -gw]) { const j = i + o; if (j >= 0 && j < g.length && !seen[j] && (g[j] === Tile.Floor || g[j] === Tile.Spike)) { seen[j] = 1; st.push(j); } } }
  for (const d of doors) if (!seen[at(Math.floor(d.x / 16), clampI(Math.floor((d.y - 6) / 16), 0, gh - 1))]) return null;
  let tot = 0; for (let i = 0; i < g.length; i++) if (g[i] === Tile.Floor || g[i] === Tile.Spike) { tot++; if (!seen[i]) g[i] = Tile.Wall; }
  if (cnt < tot * 0.8) return null;
  // objetos: nunca fecham passagem (precisam de vizinhança livre)
  const open = (x: number, y: number, r: number) => { for (let a = -r; a <= r; a++) for (let q = -r; q <= r; q++) if (g[at(x + a, y + q)] !== Tile.Floor || block[at(x + a, y + q)]) return false; return true; };
  const nearDoor = (x: number, y: number) => doors.some((d) => Math.abs(d.x / 16 - x) + Math.abs(d.y / 16 - y) < 5);
  if (!camp) {
    const n = small ? 5 : bossR ? 0 : rng.i(7, 13);
    for (let i = 0; i < n * 5 && props.length < n; i++) { const x = rng.i(x0 + 1, x1 - 1), y = rng.i(y0 + 1, y1 - 1); if (!open(x, y, 1) || nearDoor(x, y) || (small && Math.abs(x - cx) < 6 && Math.abs(y - cy) < 4) || Math.abs(x - cx) + Math.abs(y - cy) < 4) continue; const k = rng.pick(b.props); put(k, x, y, breakable(k) ? { hp: 1, tnt: k === 'tnt' } : {}); if (breakable(k) && k !== 'tnt' && rng.ch(0.5)) { const x2 = x + rng.pick([-1, 1]); if (g[at(x2, y)] === Tile.Floor) put(k, x2, y, { hp: 1 }); } }
  }
  const torches: RoomData['torches'] = []; for (let x = x0 + 3; x < x1 - 2; x += rng.i(7, 10)) if (g[at(x, y0)] === Tile.Floor && g[at(x, y0 - 1)] === Tile.Wall && !camp) torches.push({ x: x * 16 + 8, y: y0 * 16 + 3 });
  return { b, gw, gh, g, block, doors, props, torches, seed: c.seed, cx: cx * 16 + 8, cy: cy * 16 + 8 };
}
const clampI = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
