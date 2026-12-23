import { Rng, hash2, noise, clamp } from '../core/math.ts';
import { mk } from './pix.ts';
import { mix } from './pal.ts';

export const T = 16;
export const Tile = { Floor: 0, Wall: 1, Liquid: 2, Spike: 3 } as const;
export type Tile = (typeof Tile)[keyof typeof Tile];
const FACE = 24;

export interface Biome {
  id: number; name: string; sub: string;
  floor: number[]; patch: number[]; top: number[]; face: number[]; lip: number[]; liq: number[];
  /** paredes retas (construção) em vez de orgânicas */ straight: boolean;
  tex: 'dirt' | 'brick' | 'rock' | 'block' | 'cracked';
  /** líquido machuca? */ hurt: boolean;
  amb: number; light: number; glow: number; decor: string[]; props: string[]; motes: number[];
}
export const BIOMES: Biome[] = [
  { id: 0, name: 'Lagoa Lamosa', sub: 'Cuidado onde pisa. Não é tudo lama.', floor: [0x2a3c30, 0x33493a, 0x3d5842, 0x4a6a48], patch: [0x3c7a44, 0x55984a, 0x78b852], top: [0x0e1c20, 0x142a2a, 0x1c3c34, 0x28543e], face: [0x20181e, 0x34262a, 0x4c3832, 0x644c3c], lip: [0x2f7a44, 0x55a84c, 0x9ad858], liq: [0x173f54, 0x1f5a6e, 0x2c7a88, 0x6fc4bc], straight: false, tex: 'dirt', hurt: false, amb: 0x7488a4, light: 0xffe8b0, glow: 0x9dff7a, decor: ['tuft', 'tuft', 'flower', 'pebble', 'shroomlet'], props: ['rock', 'stump', 'pot'], motes: [0xd8ff7a, 0xa8e055] },
  { id: 1, name: 'Esgoto Verde', sub: 'O cheiro é um personagem à parte.', floor: [0x26303a, 0x2f3c46, 0x3a4a52, 0x48595e], patch: [0x2e5a48, 0x3c7450, 0x5a9a50], top: [0x0c1220, 0x121c2c, 0x1a283a, 0x263a4c], face: [0x1c1c2c, 0x34303e, 0x54464c, 0x74605c], lip: [0x3a4c5c, 0x5a7480, 0x8aa8a8], liq: [0x2c5a1c, 0x4a8a20, 0x74b828, 0xd4f860], straight: true, tex: 'brick', hurt: true, amb: 0x647c88, light: 0xffc070, glow: 0xb4ff40, decor: ['crack', 'puddle', 'pebble', 'grate', 'bone'], props: ['barrel', 'crate', 'tnt'], motes: [0xb4ff40, 0x74b828] },
  { id: 2, name: 'Caverna Biolum.', sub: 'A conta de luz aqui é um absurdo.', floor: [0x1e2444, 0x272f56, 0x323d68, 0x40507c], patch: [0x3a3474, 0x52429a, 0x7a5ac4], top: [0x080a20, 0x0e1230, 0x161c44, 0x222c5e], face: [0x141434, 0x20224c, 0x303666, 0x465284], lip: [0x2a5a90, 0x38a0c0, 0x7af0e4], liq: [0x103a78, 0x1860a8, 0x2a90d0, 0x90f0ff], straight: false, tex: 'rock', hurt: false, amb: 0x4c5c9c, light: 0xa8f4ff, glow: 0x50e8ff, decor: ['shroomlet', 'crystal', 'pebble', 'glowdot', 'glowdot'], props: ['crystal', 'bigshroom', 'rock'], motes: [0x70f0ff, 0xc890ff] },
  { id: 3, name: 'Templo do Sapo', sub: 'Proibido coaxar durante a missa.', floor: [0x4a3a30, 0x5c4a38, 0x705c42, 0x88724e], patch: [0x54663c, 0x6c8444, 0x92aa54], top: [0x1c1218, 0x2c1e20, 0x40302a, 0x584436], face: [0x34221e, 0x5a3e2a, 0x82603a, 0xac8650], lip: [0x9a7a44, 0xc8a45c, 0xf4dc90], liq: [0x14504c, 0x1e746c, 0x30a090, 0x90ecc8], straight: true, tex: 'block', hurt: false, amb: 0x94847c, light: 0xffd078, glow: 0xffd860, decor: ['crack', 'glyph', 'tuft', 'pebble', 'glyph'], props: ['pillar', 'pot', 'pot', 'statue'], motes: [0xffe890, 0xf6bc28] },
  { id: 4, name: 'Abismo Seco', sub: 'Aqui havia uma lagoa. Foi mal.', floor: [0x32202c, 0x402a34, 0x52363c, 0x684842], patch: [0x5a2a34, 0x7a343a, 0xa04840], top: [0x0c0614, 0x180c1c, 0x281428, 0x3c2036], face: [0x1c0c1c, 0x341826, 0x542830, 0x783c3c], lip: [0x6c3848, 0xa85850, 0xf09c60], liq: [0x8c1c1c, 0xd0401c, 0xff8a1c, 0xffe45c], straight: false, tex: 'cracked', hurt: true, amb: 0x78587c, light: 0xffa050, glow: 0xff7a30, decor: ['crack', 'bone', 'pebble', 'skullet', 'ember'], props: ['rock', 'bones', 'tnt'], motes: [0xff9a40, 0xff5a30] },
];
/** Acampamento: a Lagoa em versão aconchegante. */
export const CAMP_BIOME: Biome = { ...BIOMES[0], id: 9, name: 'Acampamento', sub: 'Lar, doce brejo.', patch: [0x4a8a48, 0x68b04e, 0x92d05a], floor: [0x34503c, 0x3e6044, 0x4a704c, 0x5a8452], amb: 0x7080a8 };

export interface RoomArt { c: HTMLCanvasElement; glints: { x: number; y: number; k: number }[]; lights: { x: number; y: number; r: number; c: number }[] }

/** Pinta a sala inteira pixel a pixel: bordas orgânicas, paredão com textura, margem e vegetação. */
export function paintRoom(b: Biome, grid: Uint8Array, gw: number, gh: number, seed: number): RoomArt {
  const W = gw * T, H = gh * T, rng = new Rng(seed ^ 0x5bd1), d = new Int32Array(W * H);
  const solid = new Uint8Array(W * H), liq = new Uint8Array(W * H);
  const g = (x: number, y: number) => grid[clamp(y, 0, gh - 1) * gw + clamp(x, 0, gw - 1)];
  const field = (x: number, y: number, k: number) => { // máscara suavizada: arredonda os cantos dos blocos
    const fx = x / T - 0.5, fy = y / T - 0.5, xi = Math.floor(fx), yi = Math.floor(fy), u = fx - xi, v = fy - yi;
    const q = (a: number, c: number) => (g(a, c) === k ? 1 : 0);
    return (q(xi, yi) * (1 - u) + q(xi + 1, yi) * u) * (1 - v) + (q(xi, yi + 1) * (1 - u) + q(xi + 1, yi + 1) * u) * v;
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, n = noise(x / 9, y / 9, seed) - 0.5;
    if (b.straight) solid[i] = g(x >> 4, y >> 4) === Tile.Wall ? 1 : 0;
    else solid[i] = field(x, y, Tile.Wall) + n * 0.42 > 0.5 ? 1 : 0;
    if (!solid[i]) liq[i] = field(x, y, Tile.Liquid) + n * 0.34 > 0.47 ? 1 : 0;
  }
  // distância até o chão logo abaixo (pra saber o que é paredão) e até a borda (pra escurecer o miolo)
  const down = new Uint8Array(W * H).fill(255), edge = new Uint8Array(W * H).fill(40);
  for (let x = 0; x < W; x++) { let k = 255; for (let y = H - 1; y >= 0; y--) { const i = y * W + x; k = solid[i] ? Math.min(254, k + 1) : 0; if (k === 255) k = 254; down[i] = solid[i] ? k : 0; } }
  const isTop = (i: number) => solid[i] === 1 && down[i] > FACE;
  for (let y = 1; y < H; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; edge[i] = isTop(i) ? Math.min(edge[i - 1] + 1, edge[i - W] + 1, 40) : 0; }
  for (let y = H - 2; y >= 0; y--) for (let x = W - 2; x > 0; x--) { const i = y * W + x; if (isTop(i)) edge[i] = Math.min(edge[i], edge[i + 1] + 1, edge[i + W] + 1); }

  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, r = hash2(x, y, seed); let c: number;
    if (solid[i]) {
      const dn = down[i];
      if (dn <= FACE) { // paredão
        const v = dn / FACE; let t = 0.6 + v * 2.2;
        if (b.tex === 'brick') { const row = Math.floor(y / 6), bx = (x + (row & 1) * 6) % 12; if (y % 6 === 0 || bx === 0) t = 0.4; else { t += hash2(Math.floor((x + (row & 1) * 6) / 12), row, 7) * 1.1 - 0.5; if (y % 6 === 1) t += 0.6; } }
        else if (b.tex === 'block') { const row = Math.floor(dn / 12), bx = (x + (row & 1) * 12) % 24; if (dn % 12 === 0 || bx === 0) t = 0.2; else { t += hash2(Math.floor((x + (row & 1) * 12) / 24), row, 3) * 0.9 - 0.3; if (dn % 12 === 11 || bx === 1) t += 0.9; if (bx > 7 && bx < 17 && dn % 12 > 3 && dn % 12 < 9 && hash2(Math.floor((x + (row & 1) * 12) / 24), row, 9) > 0.6 && ((bx + dn) % 3 === 0)) t -= 1.4; } }
        else { t += (noise(x / 5, y / (b.tex === 'cracked' ? 14 : 7), seed + 5) - 0.5) * 2.6; if (noise(x / 3, y / 16, seed + 9) > 0.78) t = 0.3; }
        c = b.face[clamp(Math.floor(t), 0, 3)];
        const lipN = 3 + Math.floor(noise(x / 2.6, 3, seed) * 5) + (b.straight ? -2 : 0);
        if (dn > FACE - lipN) c = b.lip[dn > FACE - 1.5 ? 2 : dn > FACE - lipN + 1.5 ? 1 : 0];
        if (dn <= 2) c = mix(c, 0x0a0814, 0.45);
      } else { // topo
        const e = edge[i], t = 2.9 - e / 7 + (noise(x / 7, y / 7, seed + 2) - 0.5) * 1.5;
        c = b.top[clamp(Math.floor(t), 0, 3)];
        if (e <= 1) c = b.lip[1]; else if (e <= 3 && r > 0.35) c = b.lip[0];
        if (b.straight && e > 4 && ((x % 16 === 0) || (y % 16 === 0))) c = mix(c, 0, 0.25);
      }
    } else if (liq[i]) {
      let k = 0; while (k < 8 && y - k > 0 && liq[i - k * W]) k++;
      const t = noise(x / 20, y / 9, seed + 4) * 2.2 + (noise(x / 5, y / 2.5, seed + 6) > 0.72 ? 1 : 0);
      if (k <= 4 && y - k > 0) c = mix(b.face[k <= 2 ? 1 : 0], b.liq[0], k <= 2 ? 0.1 : 0.45);
      else { c = b.liq[clamp(Math.floor(t), 0, 2)]; if (k === 5) c = b.liq[3]; const near = !liq[i + 1] || !liq[i - 1] || !liq[Math.min(W * H - 1, i + W)]; if (near) c = b.liq[3]; else if (!liq[Math.min(W * H - 1, i + 2)] || !liq[i - 2] || !liq[Math.min(W * H - 1, i + 2 * W)]) c = b.liq[2]; }
    } else {
      const big = noise(x / 46, y / 38, seed + 11), mid = noise(x / 13, y / 11, seed + 12);
      let t = big * 2.6 + mid * 1.4 - 0.5;
      if (b.tex === 'brick' || b.tex === 'block') {
        const sz = b.tex === 'block' ? 32 : 24, row = Math.floor(y / (sz / 2)), ox = (row & 1) * (sz / 2), bx = (x + ox) % sz, by = y % (sz / 2), h = hash2(Math.floor((x + ox) / sz), row, seed);
        t = 1.3 + h * 1.3 + (mid - 0.5) * 1.3; if (bx === 0 || by === 0) t = 0; else if (bx === 1 || by === 1) t += 0.8; if (h > 0.93) t -= 1;
      } else if (b.tex === 'cracked') { // terra rachada: bordas de células
        const cx = x / 17, cy = y / 13; let d1 = 9, d2 = 9;
        for (let a = -1; a <= 1; a++) for (let q = -1; q <= 1; q++) { const ix = Math.floor(cx) + a, iy = Math.floor(cy) + q, dd = Math.hypot(ix + hash2(ix, iy, seed) - cx, iy + hash2(ix, iy, seed + 1) - cy); if (dd < d1) { d2 = d1; d1 = dd; } else if (dd < d2) d2 = dd; }
        if (d2 - d1 < 0.07) t = 0; else if (d2 - d1 < 0.16) t += 0.5;
      } else if (b.tex === 'rock' && noise(x / 24, y / 24, seed + 21) > 0.47 && noise(x / 24, y / 24, seed + 21) < 0.495) t = 0;
      c = b.floor[clamp(Math.floor(t), 0, 3)];
      const pt = noise(x / 34, y / 28, seed + 31) + (mid - 0.5) * 0.3 + (r - 0.5) * 0.06;
      if (pt > 0.66) { c = b.patch[pt > 0.8 && r > 0.5 ? 2 : pt > 0.7 ? 1 : 0]; if (hash2(x, y >> 1, 5) > 0.93) c = b.patch[2]; }
      else if (r > 0.992) c = b.floor[3];
      // sombra de contato: sob o paredão e à direita dos blocos
      let sh = 0; for (let k = 1; k <= 7; k++) if (y - k >= 0 && solid[i - k * W]) { sh = 0.5 - k * 0.055; break; }
      if (!sh) for (let k = 1; k <= 5; k++) if (x - k >= 0 && solid[i - k]) { sh = 0.3 - k * 0.04; break; }
      if (sh) c = mix(c, 0x0a0a20, sh);
    }
    d[i] = c;
  }
  const lights: RoomArt['lights'] = [], glints: RoomArt['glints'] = [];
  const P = (x: number, y: number, c: number) => { if (x >= 0 && y >= 0 && x < W && y < H) d[y * W + x] = c; };
  const free = (x: number, y: number) => { for (const [a, q] of [[0, 0], [-6, 0], [6, 0], [0, -6], [0, 5]]) { const X = x + a, Y = y + q; if (X < 0 || Y < 0 || X >= W || Y >= H || solid[Y * W + X] || liq[Y * W + X]) return false; } return true; };
  const N = Math.floor((gw * gh) / 7);
  for (let n = 0; n < N; n++) {
    const x = rng.i(6, W - 7), y = rng.i(6, H - 7); if (!free(x, y)) continue;
    stamp(rng.pick(b.decor), x, y);
  }
  function stamp(k: string, x: number, y: number) {
    const f = b.floor, p = b.patch;
    if (k === 'tuft') { const n = rng.i(3, 6); for (let j = 0; j < n; j++) { const h = rng.i(2, 6), X = x + j * 2 - n; for (let q = 0; q < h; q++) P(X + (q > 2 ? (j < n / 2 ? -1 : 1) : 0), y - q, p[q > h - 3 ? 2 : q ? 1 : 0]); } for (let j = -n; j < n; j++) P(x + j, y + 1, f[0]); }
    else if (k === 'flower') { const c = rng.pick([0xff7ab0, 0xffd21c, 0xfff4f0, 0x9ad4ff]); P(x, y, p[1]); P(x, y - 1, p[1]); P(x, y - 2, p[0]); for (const [a, q] of [[-1, -4], [1, -4], [0, -5], [0, -3]]) P(x + a, y + q, c); P(x, y - 4, 0xfff08c); P(x + 1, y, p[2]); P(x - 1, y - 1, p[2]); }
    else if (k === 'pebble') { const w = rng.i(2, 4); for (let j = 0; j < w; j++) { P(x + j, y, f[0]); P(x + j, y - 1, mix(f[3], 0xffffff, 0.1)); if (w > 2 && j > 0 && j < w - 1) P(x + j, y - 2, mix(f[3], 0xffffff, 0.25)); } }
    else if (k === 'shroomlet') { const c = b.id === 2 ? [0x50e8ff, 0xc8fff8] : [0xe84a34, 0xffd0a0]; P(x, y, 0xe8dcc0); P(x, y - 1, 0xe8dcc0); for (let j = -2; j <= 2; j++) P(x + j, y - 2, c[0]); for (let j = -1; j <= 1; j++) P(x + j, y - 3, c[j ? 0 : 1]); if (b.id === 2) lights.push({ x, y: y - 3, r: 22, c: 0x50e8ff }); }
    else if (k === 'crack') { let X = x, Y = y; for (let j = 0; j < 14; j++) { P(X, Y, f[0]); P(X, Y + 1, f[3]); X += rng.i(0, 1); Y += rng.i(-1, 1); } }
    else if (k === 'puddle') { for (let j = -7; j <= 7; j++) for (let q = -2; q <= 2; q++) if ((j / 7.5) ** 2 + (q / 2.6) ** 2 < 1) P(x + j, y + q, q === -2 ? b.liq[2] : mix(f[1], b.liq[1], 0.5)); }
    else if (k === 'grate') { for (let j = 0; j < 14; j++) for (let q = 0; q < 9; q++) P(x + j, y + q, j === 0 || q === 0 || j === 13 || q === 8 ? 0x5a7480 : j % 3 === 0 ? 0x3a4c5c : 0x0c1018); }
    else if (k === 'bone') { for (let j = 0; j < 7; j++) P(x + j, y, 0xc8b89c); for (const [a, q] of [[0, -1], [0, 1], [7, -1], [7, 1], [-1, 0], [7, 0]]) P(x + a, y + q, 0xf4ecc8); }
    else if (k === 'skullet') { for (let j = -3; j <= 3; j++) for (let q = -3; q <= 2; q++) if (j * j + q * q < 11) P(x + j, y + q, q < -1 ? 0xf4ecc8 : 0xc8b89c); P(x - 1, y, 0x1c0c1c); P(x + 2, y, 0x1c0c1c); P(x, y + 3, 0xac9a84); P(x + 1, y + 3, 0xac9a84); }
    else if (k === 'glyph') { for (const [a, q] of [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [0, 1], [4, 1], [0, 2], [2, 2], [4, 2], [1, 4], [2, 4], [3, 4], [-1, -1], [5, -1]]) { P(x + a, y + q, f[0]); P(x + a, y + q + 1, d[(y + q + 1) * W + x + a] === f[0] ? f[0] : f[3]); } }
    else if (k === 'crystal') { for (let q = 0; q < 7; q++) for (let j = -2; j <= 2; j++) if (Math.abs(j) < (7 - q) / 2.4) P(x + j, y - q, j < 0 ? 0xb0fff8 : j ? 0x2a90d0 : 0x50e8ff); lights.push({ x, y: y - 4, r: 26, c: 0x50c8ff }); }
    else if (k === 'glowdot') { P(x, y, 0x7af0e4); P(x + 2, y + 1, 0x38a0c0); P(x - 1, y - 2, 0x38a0c0); }
    else if (k === 'ember') { P(x, y, 0xff8a1c); P(x + 1, y, 0xd0401c); P(x, y + 1, 0x8c1c1c); lights.push({ x, y, r: 14, c: 0xff7a30 }); }
  }
  // vegetação no topo dos paredões
  for (let n = 0; n < N * 1.4; n++) {
    const x = rng.i(4, W - 5), y = rng.i(14, H - 4), i = y * W + x; if (!isTop(i) || edge[i] < 3 || edge[i] > 16 || !isTop(Math.max(0, i - 8 * W))) continue;
    if (b.id === 0 || b.id === 9) { if (rng.ch(0.35)) { const h = rng.i(9, 15); for (let q = 0; q < h; q++) P(x, y - q, b.lip[0]); for (let q = 0; q < 5; q++) { P(x, y - h - q + 2, 0x86482e); P(x + 1, y - h - q + 2, 0x54282c); } P(x, y - h - 3, b.lip[1]); } else for (let j = -4; j <= 4; j++) { const h = 6 - Math.abs(j) + rng.i(0, 2); for (let q = 0; q < h; q++) P(x + j + Math.sign(j) * (q > 3 ? 1 : 0), y - q, b.lip[q > h - 2 ? 1 : 0]); } }
    else if (b.id === 2) { const h = rng.i(4, 10), c = rng.pick([[0x7a5ac4, 0xc8a0ff], [0x2a90d0, 0x90f0ff]]); for (let q = 0; q < h; q++) for (let j = 0; j <= (h - q) / 3; j++) P(x + j, y - q, j ? c[0] : c[1]); if (rng.ch(0.4)) lights.push({ x, y: y - 4, r: 30, c: c[1] }); }
    else if (b.id === 4) { const h = rng.i(5, 11); for (let q = 0; q < h; q++) { const o = Math.round(q * q * 0.05); P(x + o, y - q, b.top[3]); if (q < h * 0.6) P(x + o + 1, y - q, b.top[2]); } }
    else { for (let j = -2; j <= 2; j++) P(x + j, y, b.top[3]); P(x, y - 1, b.lip[0]); }
  }
  for (let n = 0; n < N * 2; n++) { const x = rng.i(6, W - 7), y = rng.i(8, H - 6); let ok = true; for (let k = -5; k <= 5; k++) if (!liq[y * W + x + k] || !liq[(y - 6) * W + x + k]) ok = false; if (ok) glints.push({ x, y, k: rng.n() * 6 }); }
  if (b.hurt) for (const q of glints) if (q.k < 2.6) lights.push({ x: q.x, y: q.y, r: 34, c: b.glow });
  // nenúfares
  if (!b.hurt) for (const q of glints) if (q.k > 5) { const r = rng.i(4, 6); for (let j = -r; j <= r; j++) for (let k = -3; k <= 3; k++) if ((j / r) ** 2 + (k / 3.2) ** 2 < 1 && !(j > 0 && Math.abs(k) < j * 0.4)) P(q.x + j, q.y + k, k < -1 ? 0xa8e055 : k < 2 ? 0x68c04e : 0x35904e); if (rng.ch(0.35)) { for (const [a, e] of [[-1, -1], [1, -1], [0, -2], [0, 0]]) P(q.x + a, q.y + e, 0xffa0c8); P(q.x, q.y - 1, 0xffe45c); } }

  const [cv, cg] = mk(W, H), im = cg.createImageData(W, H), o = new Uint32Array(im.data.buffer);
  for (let i = 0; i < d.length; i++) { const v = d[i]; o[i] = 0xff000000 | ((v & 255) << 16) | (v & 0xff00) | (v >> 16); }
  cg.putImageData(im, 0, 0);
  return { c: cv, glints, lights };
}
