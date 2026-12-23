import { hash2, noise, Rng } from '../core/math.ts';
import { C, mix, R, type Ramp } from './pal.ts';
import { cached, Pix, type Sprite } from './pix.ts';

/** Pintura da lagoa: cada camada é feita pixel a pixel, uma vez, e guardada. Um pixel da arte = um pixel lógico, sempre. */
export const OF = 124, BW = 640 + OF * 2, BH = 360, HZ = 214;
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bay = (x: number, y: number) => (BAY[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
const store = new Map<string, HTMLCanvasElement>();
export const layer = (k: string, f: () => Pix) => { let c = store.get(k); if (!c) store.set(k, (c = f().canvas())); return c; };
/** Escolhe a cor da rampa com borda irregular e só um fiapo de pontilhado na divisa. */
const band = (cs: Ramp, v: number, x: number, y: number) => { const q = Math.max(0, Math.min(cs.length - 1.001, v)), i = Math.floor(q), f = q - i; return cs[f > 0.74 && (f - 0.74) / 0.26 > bay(x, y) ? i + 1 : i]; };

const SKY = { n: [0x0b0a24, 0x111036, 0x18184a, 0x20265e, 0x283a70, 0x32527e, 0x43708c, 0x5e9496], d: [0x10163e, 0x182458, 0x223a74, 0x30568c, 0x447a9e, 0x66a2a8, 0x9accac, 0xd4eab0] };
export const sky = (lit: boolean) => layer('sky' + lit, () => {
  const P = new Pix(BW, HZ + 30), cs = lit ? SKY.d : SKY.n, r = new Rng(9);
  for (let y = 0; y < P.h; y++) for (let x = 0; x < BW; x++) {
    const v = (y / (HZ + 4)) * (cs.length - 1) + (noise(x / 90, y / 11, 1) - 0.5) * 1.5; let c = band(cs, v, x, y);
    // Via Láctea: faixa torta de poeira, em manchas chapadas
    const d = y - (128 - x * 0.16 + noise(x / 60, 0, 5) * 34), m = noise(x / 16, y / 10, 7) * 0.6 + noise(x / 5, y / 4, 8) * 0.4 - Math.abs(d) / 74; if (!lit && m > 0.3) c = mix(c, m > 0.46 ? 0x8a64b8 : 0x5a58a8, m > 0.46 ? 0.34 : 0.22);
    P.raw(x, y, c);
  }
  for (let i = 0; i < 520; i++) { const x = r.i(0, BW), d = r.r(-1, 1), mw = i < 330, y = mw ? 128 - x * 0.16 + noise(x / 60, 0, 5) * 34 + d * Math.abs(d) * 44 : r.i(0, 168); if (y < 0 || y > 176) continue; const c = P.at(x, Math.round(y)); P.raw(x, Math.round(y), mix(c, r.ch(0.2) ? 0xffd8b0 : 0xdcecff, r.r(0.25, 0.95) * (lit ? 0.5 : 1) * (1 - y / 230))); }
  for (let i = 0; i < 16; i++) { const x = r.i(10, BW - 10), y = r.i(6, 120), c = r.ch(0.3) ? 0xffe0b8 : 0xeaf6ff; P.raw(x, y, c); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) P.raw(x + a, y + b, mix(P.at(x + a, y + b), c, 0.5)); }
  return P;
});
/** Nuvem achatada, com barriga reta e topo de couve-flor. */
export const cloud = (k: number, lit: boolean): Sprite => cached(`nuvem${k}${lit}`, () => {
  const r = new Rng(70 + k * 13), w = [150, 104, 190, 76][k % 4], P = new Pix(w + 20, 60, w / 2 + 10, 44), rmp: Ramp = lit ? [0x3a5a8a, 0x4a78a0, 0x74a4b4, 0xa8d0c4, 0xe4f4d4, 0xffffff] : [0x15173e, 0x1d2352, 0x283468, 0x364a7c, 0x4d688e, 0x7090a4];
  const parts: [number, number, number, number, number, number][] = []; for (let i = 0; i < 16; i++) { const u = r.r(-1, 1), q = 1 - u * u, a = r.r(7, 12) + q * 9; parts.push([u * w * 0.44, -q * r.r(4, 19), a, a * 0.72, a, r.r(-3, 3)]); } P.vol(parts, rmp, { bias: -0.05 });
  for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) { const Y = y - P.oy, c = P.at(x, y); if (c < 0) continue; if (Y > 2 + noise(x / 9, k, 3) * 4) P.d[y * P.w + x] = -1; else if (Y > -3 + noise(x / 7, k, 4) * 3) P.raw(x, y, rmp[0]); else if (hash2(x >> 1, y, k) > 0.93) P.raw(x, y, mix(c, rmp[4], 0.35)); }
  return P;
});
/** Morros com encosta facetada, mata no topo e cachoeirinha. */
export const hills = (lit: boolean) => layer('hills' + lit, () => {
  const P = new Pix(BW + 80, HZ + 8), F = lit ? [[0x3a6a90, 0x4a80a0, 0x64a0ac, 0x86bcb0], [0x23506c, 0x2e6880, 0x40868e, 0x5ca496]] : [[0x1c2c58, 0x233866, 0x2e4c78, 0x406688], [0x122244, 0x182e52, 0x204064, 0x2c5876]];
  [[78, 96, 3, 120], [48, 58, 17, 70]].forEach(([amp, scale, seed, up], l) => {
    const cs = F[l]; for (let x = 0; x < P.w; x++) {
      const h = Math.round(HZ - up * 0.35 - noise(x / scale, 1, seed) * amp - noise(x / (scale / 4), 2, seed) * amp * 0.16);
      for (let y = Math.max(0, h); y < P.h; y++) { const d = y - h, rg = noise(x / 13 + d / 17, d / 34, seed + 2) + noise(x / 5 + d / 9, d / 12, seed + 3) * 0.35 - d / 260, k = d < 2 ? 3 : rg > 0.86 ? 3 : rg > 0.64 ? 2 : rg > 0.4 ? 1 : 0; let c = cs[k]; if (y > HZ - 34) c = mix(c, lit ? 0xa8d8c8 : 0x3f7488, Math.floor(((y - HZ + 34) / 34) * 4 + bay(x, y)) * 0.13); P.raw(x, y, c); }
      if (hash2(x, 3, seed) > 0.52) { const th = 2 + Math.floor(hash2(x, 4, seed) * (4 + l * 3)); for (let j = 0; j < th; j++) for (let q = -(j >> 1); q <= j >> 1; q++) P.raw(x + q, h - th + j + 1, cs[q < 0 ? 1 : 0]); }
    }
  });
  return P;
});

/** Tufo de folhas: montinhos pequenos, do fundo escuro pro topo iluminado. */
export function leaves(P: Pix, x: number, y: number, rx: number, ry: number, rp: Ramp, r: Rng, k = 1) {
  const n = Math.round(rx * ry * 0.1 * k) + 10, L: [number, number, number][] = []; for (let i = 0; i < n; i++) { const a = r.r(0, 6.283), d = Math.sqrt(r.n()); L.push([Math.cos(a) * d, Math.sin(a) * d, r.n()]); }
  L.sort((a, b) => b[1] + b[2] * 0.6 - a[1] - a[2] * 0.6); P.ell(x, y, rx * 0.86, ry * 0.8, rp[0]);
  for (const [u, v, q] of L) { const l = -v * 0.75 - u * 0.35 + q * 0.5, c = l > 0.72 ? 4 : l > 0.32 ? 3 : l > -0.15 ? 2 : l > -0.55 ? 1 : 0, X = x + u * rx, Y = y + v * ry, s = 1.6 + q * 1.7; P.ell(X, Y + 1, s + 0.8, s * 0.7 + 0.4, rp[Math.max(0, c - 2)]); P.ell(X, Y, s, s * 0.62, rp[c]); if (c > 2) P.px(X - s * 0.5, Y - 1, rp[Math.min(5, c + 1)]); }
}
/** Tronco ou galho com casca: sulcos no comprimento, luz de um lado. */
export function bark(P: Pix, pts: [number, number, number][], rp: Ramp, seed = 1, o: { lx?: number; ly?: number } = {}) {
  let L = 0; const lx = o.lx ?? -0.8, ly = o.ly ?? -0.6; for (let i = 1; i < pts.length; i++) {
    const [x0, y0, w0] = pts[i - 1], [x1, y1, w1] = pts[i], len = Math.hypot(x1 - x0, y1 - y0), tx = (x1 - x0) / len, ty = (y1 - y0) / len, nx = -ty, ny = tx, lit = nx * lx + ny * ly;
    for (let s = 0; s <= len; s += 0.5) { const f = s / len, w = w0 + (w1 - w0) * f; for (let u = -w; u <= w; u += 0.5) { const q = u / Math.max(1, w), gr = noise((u + 40) / 2.2 + Math.sin((L + s) * 0.05) * 1.4, (L + s) / 13, seed), v = q * lit * 1.1 + (1 - q * q) * 0.35 + (gr - 0.5) * 1.15; P.raw(Math.round(P.ox + x0 + tx * s + nx * u), Math.round(P.oy + y0 + ty * s + ny * u), rp[gr < 0.2 ? 0 : v > 0.72 ? 4 : v > 0.36 ? 3 : v > -0.02 ? 2 : v > -0.5 ? 1 : 0]); } } L += len;
  }
}
/** Barba-de-velho pendurada. */
const beard = (P: Pix, x: number, y: number, n: number, rp: Ramp, r: Rng) => { for (let i = 0; i < n; i++) { const X = Math.round(x + (i - n / 2) * 2), l = r.i(5, 20); for (let k = 0; k < l; k++) P.px(X + Math.round(Math.sin(k * 0.4 + i) * 0.6), y + k, rp[k < 2 ? 1 : k > l - 3 ? 3 : 2], k < l * 0.4 ? 2 : 1, 1); } };
/** Árvore de mangue: raiz escorada na água, tronco torto e copa em andares. */
export const mangrove = (k: number, lit: boolean, far = false): Sprite => cached(`mangue${k}${lit}${far}`, () => {
  const r = new Rng(310 + k * 7), P = new Pix(170, 190, 85, 178), T: Ramp = far ? (lit ? [0x1c4a5c, 0x24586a, 0x2f6c78, 0x3c8084, 0x529690, 0x70b09c] : [0x0f2140, 0x142a4a, 0x1a3656, 0x224664, 0x2e5a74, 0x427886]) : lit ? [0x12303c, 0x1e3e42, 0x34504a, 0x5a6c50, 0x8a8c60, 0xbcb880] : [0x0a1026, 0x141a34, 0x222a46, 0x374058, 0x56607a, 0x8492a4], F: Ramp = far ? T : lit ? [0x103a40, 0x18504a, 0x2a7052, 0x4a965a, 0x86c068, 0xc8e688] : [0x07182c, 0x0c2638, 0x133a48, 0x1c5454, 0x32765e, 0x5ea26c];
  const h = r.r(92, 138), w = r.r(5, 7.5), ln = r.r(-16, 16), pt = (f: number): [number, number] => [ln * f + Math.sin(f * 4 + k) * 7, -14 - h * f];
  for (let i = 0; i < 7; i++) { const s = i % 2 ? 1 : -1, d = 7 + i * 4.2 + r.r(0, 4), y0 = -20 - r.r(0, 16); bark(P, [[s * 2, y0, 2.6], [s * d * 0.62, y0 + 7, 2.1], [s * d, 5, 1.4]], T, i + k); }
  const pts: [number, number, number][] = []; for (let i = 0; i <= 8; i++) { const [x, y] = pt(i / 8); pts.push([x, y, w * (1.35 - i * 0.11)]); } bark(P, pts, T, 9 + k);
  const cl: [number, number, number, number][] = []; for (let i = 0; i < 5; i++) { const f = 0.52 + i * 0.12, [x, y] = pt(f), s = i % 2 ? 1 : -1, l = r.r(20, 40) * (1.2 - f * 0.4); bark(P, [[x, y, 2.4], [x + s * l * 0.5, y - 6, 1.8], [x + s * l, y - 12, 1.2]], T, 20 + i); cl.push([x + s * l, y - 15, r.r(19, 29), r.r(8, 12)]); } const [tx, ty] = pt(1.05); cl.push([tx, ty, 32, 14], [tx - 13, ty + 9, 22, 9]);
  cl.sort((a, b) => b[1] - a[1]); for (const [x, y, a, b] of cl) { if (!far) beard(P, x, y + b * 0.4, Math.round(a / 2.6), F, r); leaves(P, x, y, a, b, F, r); } return P;
});
/** Beirada distante: mata fechada, com troncos finos e luzinhas. */
export const shore = (lit: boolean) => layer('shore' + lit, () => {
  const P = new Pix(BW + 80, HZ + 8), r = new Rng(44), F: Ramp = lit ? [0x1c4a58, 0x24605e, 0x347a66, 0x54986c, 0x86ba78, 0xc0dc94] : [0x0a1c36, 0x0f2a44, 0x163c50, 0x20545e, 0x34766c, 0x5c9c7e];
  for (let i = 0; i < 120; i++) { const x = r.r(-10, P.w + 10), u = noise(x / 50, 1, 6), h = 10 + u * 34; leaves(P, x, HZ - h * r.r(0.35, 0.8), r.r(9, 20), r.r(5, 10), F, r, 0.9); }
  for (let x = 0; x < P.w; x++) { const h = 7 + Math.round(noise(x / 6, 3, 2) * 6); for (let y = HZ - h; y < HZ + 2; y++) P.raw(x, y, F[y > HZ - 3 ? 0 : hash2(x, y, 5) > 0.75 ? 2 : 1]); if (hash2(x, 9, 2) > 0.8) { const q = r.i(4, 13); for (let j = 0; j < q; j++) P.raw(x, HZ - h - j, F[2]); } } return P;
});
const WAT = { n: [0x4a7e8a, 0x2f6078, 0x204a68, 0x183a5a, 0x132c4c, 0x0f213e, 0x0b1830], d: [0xa4d4b8, 0x68b0ac, 0x44909e, 0x2e748e, 0x235c7a, 0x1b4866, 0x143652] };
export const water = (lit: boolean) => layer('water' + lit, () => { const P = new Pix(BW, BH - HZ), cs = lit ? WAT.d : WAT.n; for (let y = 0; y < P.h; y++) for (let x = 0; x < BW; x++) P.raw(x, y, band(cs, (y / P.h) ** 0.62 * (cs.length - 1) + (noise(x / (26 + y * 0.5), y / 3.4, 4) - 0.5) * 1.7, x, y)); return P; });

const plank = (P: Pix, x: number, y: number, w: number, h: number, rp: Ramp, seed: number) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const n = noise(i / 9, j / 1.3, seed); P.px(x + i, y + j, rp[j === h - 1 ? 1 : j === 0 ? 4 : n > 0.72 ? 4 : n < 0.24 ? 1 : n < 0.42 ? 2 : 3]); } };
/** Palafita da vila dos sapos. Janela acesa é desenhada à parte. */
export const hut = (k: number): Sprite => cached('palafita' + k, () => {
  const P = new Pix(80, 100, 40, 84), W: Ramp = [0x130f26, 0x251c34, 0x3c2c40, 0x5a424a, 0x80625a, 0xb08e74], T: Ramp = k % 3 === 0 ? [0x3a1030, 0x6a1c3c, 0x9c3048, 0xc84e58, 0xe88474, 0xffc4a0] : k % 3 === 1 ? [0x16203e, 0x24385a, 0x355674, 0x4c7a8c, 0x78a6a4, 0xb0d4c0] : [0x241c30, 0x44303c, 0x6a4a44, 0x927050, 0xbc9a64, 0xe4cc8c];
  for (const x of [-18, -7, 7, 18]) { P.px(x - 1, -18, W[1], 3, 24); P.px(x - 1, -18, W[3], 1, 22); } P.line(-18, -4, -7, -14, W[2], 1); P.line(18, -4, 7, -14, W[2], 1); plank(P, -24, -20, 48, 3, W, k);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 24; j++) { const x = -17 + i * 4; P.px(x, -44 + j, W[i % 3 === 0 ? 2 : 3], 4, 1); P.px(x, -44 + j, W[1]); if (noise(j / 5, i, k) > 0.7) P.px(x + 2, -44 + j, W[2]); }
  for (let i = -23; i <= 23; i += 5) { P.px(i, -26, W[4], 1, 6); } P.px(-24, -27, W[4], 48, 1); P.px(-24, -26, W[2], 48, 1);
  if (k % 3 === 0) { // casa-cogumelo
    P.vol([[0, -45, 29, 17, 20]], T); for (const [x, y, q] of [[-13, -52, 4], [4, -56, 5], [16, -48, 3.4], [-4, -46, 2.6], [-22, -44, 2.4]]) { P.ell(x, y, q, q * 0.7, 0xf4dcc8); P.ell(x + 0.6, y + 1, q * 0.8, q * 0.4, 0xd0a8a8); } for (let x = -28; x < 29; x++) for (let y = -42; y < -26; y++) if (P.at(x + 40, y + 84) === -1) continue; P.px(-26, -39, T[0], 52, 1);
  } else for (let y = 0; y < 23; y++) { const w = 5 + y * 1.05; for (let x = -w; x <= w; x++) { const row = Math.floor(y / 3), e = y % 3 === 2, n = hash2(Math.floor((x + row * 2) / 3), row, k); P.px(x, -64 + y, T[e ? 1 : n > 0.8 ? 4 : n < 0.25 ? 2 : x < -w * 0.4 ? 4 : 3]); } }
  P.px(9, -66, W[2], 5, 12); P.px(9, -66, W[4], 1, 12); P.px(8, -67, W[4], 7, 1); P.outline(0x0c0b20); return P;
});
/** Ilha do Poço Sem Fundo, de onde escapa o brilho da Lua. */
export const island = (): Sprite => cached('ilhapoco', () => {
  const P = new Pix(150, 90, 75, 60), r = new Rng(5), G: Ramp = [0x0a2234, 0x12384a, 0x1e5650, 0x348058, 0x74b058, 0xc8d878], D: Ramp = [0x120f26, 0x241a34, 0x3a2a3c, 0x5a4046, 0x846254, 0xb48c68], S: Ramp = [0x1a1838, 0x2c2e54, 0x464e72, 0x6c7488, 0xa49c90, 0xf0d898];
  for (let x = -58; x <= 58; x++) { const e = 1 - (x / 59) ** 2, d = Math.round(9 * Math.sqrt(e) + noise(x / 6, 1, 3) * 4); for (let y = -4; y < d; y++) { const n = noise(x / 3, y / 2.4, 8); P.px(x, y, D[y > d - 2 ? 0 : n > 0.66 ? 3 : n > 0.36 ? 2 : 1]); } }
  for (let y = -11; y <= 7; y++) for (let x = -57; x <= 57; x++) { const q = (x / 57) ** 2 + ((y + 3) / 8.5) ** 2; if (q > 1) continue; const l = 1 - Math.hypot(x / 40, (y + 6) / 9), n = noise(x / 3, y / 1.6, 4); P.px(x, y, G[l + (n - 0.5) * 0.7 > 0.55 ? 5 : l + (n - 0.5) * 0.8 > 0.15 ? 4 : n > 0.5 ? 3 : 2]); }
  for (let i = 0; i < 46; i++) { const x = r.r(-55, 55), y = -3 + Math.sqrt(Math.max(0, 1 - (x / 57) ** 2)) * r.r(5, 8.5), h = r.i(2, 6); for (let j = 0; j < h; j++) P.px(x + (j > 2 ? 1 : 0), y - j, G[j > h - 2 ? 4 : 2]); }
  // anel de pedra: fundo, buraco aceso, frente
  const stone = (a0: number, a1: number, n: number) => { for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * (i + 0.5)) / n, x = Math.cos(a) * 29, y = -13 + Math.sin(a) * 9.5, s = 5.4 + hash2(i, n, 2) * 1.4; P.ell(x, y + 1, s + 1, 5.4, S[0]); P.ell(x, y, s, 4.4, S[2]); P.ell(x - Math.cos(a) * 1.6, y - Math.sin(a) * 1.2 - 1, s * 0.72, 2.7, S[3]); P.ell(x - Math.cos(a) * 3, y - 2, s * 0.44, 1.3, Math.sin(a) < 0 ? S[4] : S[5]); if (hash2(i, 7, 1) > 0.5) { P.ell(x + 1, y - 3.4, 3, 1.3, G[3]); P.px(x, y - 4.4, G[4], 2, 1); } } };
  P.ell(0, -13, 29, 10, 0x4a2418); stone(Math.PI, Math.PI * 2, 10); P.ell(0, -12.4, 24.6, 7.4, 0x8a4c18); P.ell(0, -11.6, 23, 6.4, 0xf6bc28); P.ell(0, -10.8, 19, 5, 0xffe45c); P.ell(0, -10, 13, 3.4, 0xfffcc0); stone(0, Math.PI, 10);
  for (const [x, s] of [[-44, 1], [42, 0.8], [48, 1.2]]) { P.px(x - 1, -6 - 5 * s, 0xd8c8a4, 2, 5 * s + 2); P.vol([[x, -7 - 5 * s, 4.6 * s, 3.2 * s]], R.red); P.px(x - 1, -9 - 5 * s, 0xffe4d0, 2, 1); } return P;
});

/** Tronco caído em primeiro plano, onde o sapo se apoia. Origem na ponta esquerda, em cima. */
export const LOGX = 346, LOGY = 318;
export const log = (): Sprite => cached('troncao', () => {
  const W = 420, P = new Pix(W, 100, 20, 34), r = new Rng(12), B: Ramp = [0x0d0a1e, 0x1c1528, 0x352432, 0x57393a, 0x7e5644, 0xb08058], M: Ramp = [0x0a2630, 0x123e3c, 0x1f6044, 0x3e8a48, 0x7cb850, 0xc4e070];
  const top = (x: number) => Math.round(Math.sin(x * 0.021) * 3 + noise(x / 26, 1, 9) * 5 - 2), bot = (x: number) => 40 + Math.round(noise(x / 18, 2, 9) * 6);
  for (let x = 0; x < W - 20; x++) { const a = top(x), b = bot(x); for (let y = a; y < b; y++) { const v = (y - a) / (b - a), n = noise(x / 21 + Math.sin(y * 0.3), (y - a) / 2.3, 3), kn = Math.hypot((x - 96) / 1.7, y - 21), q = kn < 13 ? (Math.sin(kn * 1.5) > 0.1 ? 0.62 : 0.25) : n; P.px(x, y, B[q < 0.24 ? 0 : Math.max(0, Math.min(5, Math.round(3.9 - v * 4 + (q - 0.5) * 3)))]); } }
  // boca cortada, com os anéis
  for (let y = -22; y <= 24; y++) for (let x = -12; x <= 12; x++) { const d = Math.hypot(x / 11, y / 21.5); if (d > 1) continue; const q = d * 7 + noise(x / 5, y / 6, 2) * 1.3; P.px(x + 1, y + 20 + top(4), d > 0.9 ? B[1] : Math.floor(q) % 2 ? 0x9c6c50 : d < 0.2 ? 0x57393a : 0xc89468); if (d <= 0.9 && x < -2 && Math.floor(q) % 2 === 0) P.px(x + 1, y + 20 + top(4), 0xe4b880); }
  // musgo escorrendo por cima
  for (let x = 12; x < W - 20; x++) { const a = top(x), m = noise(x / 23, 5, 4), d = m > 0.36 ? Math.round(3 + (m - 0.36) * 26 + hash2(x, 1, 1) * 5) : 0; for (let y = -2; y < d; y++) { const n = hash2(x >> 1, y, 6); P.px(x, a + y, M[y < 0 ? (n > 0.4 ? 5 : 4) : y > d - 3 ? 1 : n > 0.8 ? 5 : n > 0.42 ? 3 : 2]); } if (d > 5 && hash2(x, 2, 2) > 0.86) { const l = r.i(4, 13); for (let k = 0; k < l; k++) P.px(x, a + d + k, M[k > l - 2 ? 4 : 2]); } }
  for (const [x, y, s] of [[238, 13, 1], [247, 19, 0.8], [234, 24, 0.7]]) { P.vol([[x, y, 9 * s, 3.6 * s]], R.orange); P.px(x - 7 * s, y + 2 * s, 0xfff0c0, 14 * s, 1); P.px(x - 6 * s, y + 3 * s, B[0], 13 * s, 1); } // orelha-de-pau
  for (const [x, h, s] of [[28, 9, 1.1], [36, 6, 0.8], [205, 10, 1.1], [213, 7, 0.75]]) { const a = top(x); P.px(x - 1.4 * s, a - h, 0xf0dcb0, 3 * s, h + 1); P.px(x + 0.6 * s, a - h, 0xb8987c, 1, h + 1); P.vol([[x, a - h - 1, 6 * s, 4.4 * s]], R.teal); P.px(x - 2.4 * s, a - h - 3 * s, 0xd8ffe0, 1.6, 1); P.px(x + 1.6 * s, a - h - 2 * s, 0xd8ffe0, 1.4, 1); P.px(x - 5 * s, a - h + 2, 0x0c2a40, 10 * s, 1); }
  for (let i = 0; i < 40; i++) { const x = r.i(16, W - 24), a = top(x), h = r.i(3, 7); for (let j = 0; j < h; j++) P.px(x + (j > h * 0.6 ? (i % 2 ? 1 : -1) : 0), a - 1 - j, M[j > h - 2 ? 5 : 3]); } return P;
});
/** Árvore grande da direita: casca, oco, raiz e copa na frente da tela. */
export const bigTree = (): Sprite => cached('arvorona', () => {
  const P = new Pix(330, 380, 170, 10), r = new Rng(77), T: Ramp = [0x090818, 0x130f24, 0x221a32, 0x382a40, 0x584450, 0x8a6e68], F: Ramp = [0x061424, 0x0a2030, 0x10343e, 0x1a4c48, 0x2e6e50, 0x5c9a5c];
  bark(P, [[70, 372, 50], [56, 330, 34], [44, 270, 24], [50, 190, 22], [40, 110, 25], [60, 40, 34], [76, -10, 46]], T, 3); bark(P, [[30, 372, 15], [40, 330, 13], [48, 280, 10]], T, 5); bark(P, [[40, 104, 12], [4, 74, 9], [-40, 62, 7], [-88, 66, 4], [-118, 60, 2]], T, 6, { lx: -0.2, ly: 0.9 }); bark(P, [[-30, 62, 5], [-52, 40, 3.6], [-84, 26, 2]], T, 7);
  // oco
  P.ell(47, 196, 11, 16, T[4]); P.ell(48, 197, 9, 14, 0x05040e);
  for (const [x, y, a, b] of [[-96, 26, 36, 13], [-58, 10, 46, 17], [-10, 20, 44, 16], [36, 6, 60, 22], [-128, 8, 34, 12], [90, 40, 44, 20], [-112, 56, 18, 7], [-74, 62, 20, 6]]) { beard(P, x, y + b * 0.5, Math.round(a / 3), F, r); leaves(P, x, y, a, b, F, r); }
  for (const [x, y, s] of [[28, 246, 1], [33, 256, 0.7], [70, 150, 0.8]]) { P.px(x - 1, y, 0x9adcc8, 2.4 * s, 6 * s); P.vol([[x, y - 1, 6 * s, 4.4 * s]], R.teal); P.px(x - 2, y - 3 * s, 0xe8fff0, 1.6, 1); } return P;
});
/** Lampião pendurado. */
export const lantern = (): Sprite => cached('lampiao', () => { const P = new Pix(26, 40, 13, 2); P.px(-0.5, 0, 0x584450, 1.6, 6); P.px(-4, 6, 0x57393a, 9, 2); P.px(-6, 8, 0x3a2030, 13, 2); P.px(-5, 10, 0xffd070, 11, 13); P.px(-3, 11, 0xffee9c, 7, 11); P.px(-1, 13, 0xffffe8, 3, 7); for (const x of [-6, 0, 6]) P.px(x, 10, x ? 0x3a2030 : 0x7a4830, 1, 13); P.px(-6, 23, 0x3a2030, 13, 2); P.px(-4, 25, 0x57393a, 9, 1); P.px(0, 26, 0xd0463c, 1, 5); P.outline(C.ink); return P; });
/** Folhagem da frente, em contraluz. */
export const ferns = (): Sprite => cached('samambaias', () => {
  const P = new Pix(210, 150, 10, 140), F: Ramp = [0x050c1a, 0x081626, 0x0d2632, 0x143c3e, 0x24604a, 0x54944e]; const frond = (x: number, a: number, l: number, b: number) => { let X = x, Y = 8, A = a; for (let i = 0; i < l; i++) { X += Math.cos(A); Y += Math.sin(A); A += b; const q = i / l, w = Math.sin(Math.min(1, q * 1.4 + 0.12) * Math.PI * 0.62) * 13 * (1 - q * 0.72); if (i % 4 < 3) for (const s of [-1, 1]) for (let k = 0; k < w; k++) { const pa = A + s * 1.05; P.px(X + Math.cos(pa) * k, Y + Math.sin(pa) * k + (k / w) ** 2 * 3, F[s < 0 ? (k > w * 0.55 ? 4 : 3) : k > w * 0.8 ? 3 : 1]); } P.px(X, Y, F[4], 1, 1); } };
  frond(-4, -1.1, 118, 0.011); frond(12, -1.4, 100, 0.017); frond(4, -0.72, 128, 0.0085); frond(44, -1.32, 74, 0.018); frond(70, -0.9, 72, 0.014); frond(-8, -1.5, 92, 0.012); P.px(80, 0, 0, 0, 0); return P;
});
/** Vitória-régia detalhada, com flor ou não. */
export const lily = (rd: number, fl = 0): Sprite => cached(`vitoria${rd}|${fl}`, () => {
  const h = rd * 0.36, P = new Pix(rd * 2 + 14, h * 2 + 32, rd + 7, h + 24), G: Ramp = [0x0a2a3a, 0x124642, 0x1f6a4a, 0x3a9252, 0x78bc58, 0xc0e27a];
  for (let y = -h; y <= h; y++) for (let x = -rd; x <= rd; x++) { const u = x / rd, v = y / h, d = Math.hypot(u, v); if (d > 1) continue; const a = Math.atan2(v, u); if (a > 0.52 && a < 0.86 && d > 0.14) continue; const ve = Math.abs(Math.sin(a * 6)) < 0.12 && d > 0.12, n = noise(x / 4, y / 2, rd); P.px(x, y + 2, G[0]); P.px(x, y + 1, G[1]); P.px(x, y, d > 0.9 ? G[v < 0 ? 5 : 4] : ve ? G[4] : n > 0.66 ? G[4] : u + v < -0.55 ? G[4] : n < 0.24 ? G[2] : G[3]); }
  if (fl) { const c = fl > 1 ? R.cream : R.pink; for (const [x, y, a, b] of [[-6, -4, 3.4, 5], [6, -4, 3.4, 5], [0, -8, 3.6, 6.4], [-3.4, -4, 3, 5.4], [3.4, -4, 3, 5.4], [0, -3, 3, 4.6]]) { P.ell(x - rd * 0.3, y - 1, a + 0.8, b + 0.8, c[1]); P.ell(x - rd * 0.3, y - 1, a, b, c[3]); P.ell(x - rd * 0.3 - 0.8, y - 2.4, a * 0.5, b * 0.6, c[4]); } P.px(-rd * 0.3 - 1.4, -6, R.gold[4], 3, 2); } return P;
});
/** Lua no tamanho certo da cena, com mares, crateras de beirada iluminada e a cicatriz da bolada. */
export const moon = (r: number): Sprite => cached('luona' + r, () => {
  const P = new Pix(r * 2 + 4, r * 2 + 4, r + 2, r + 2), M: Ramp = [0x9a5a28, 0xc8841a, 0xe8a828, 0xf8cc48, 0xffe67c, 0xfff8c0], CR: [number, number, number][] = [[-0.36, -0.3, 0.2], [0.34, 0.16, 0.26], [-0.22, 0.44, 0.16], [0.42, -0.46, 0.12], [-0.64, 0.12, 0.1], [0.06, -0.62, 0.09], [0.66, -0.12, 0.08], [0.12, 0.72, 0.1], [-0.5, 0.62, 0.07], [0.02, -0.1, 0.07]];
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const u = x / r, v = y / r, d = Math.hypot(u, v); if (d > 1) continue; const z = Math.sqrt(1 - d * d), sea = noise(u * 2.6 + 9, v * 2.6 + 4, 3) * 0.7 + noise(u * 8 + 3, v * 8, 5) * 0.3; let l = 3.1 + z * 1.6 - u * 1.1 - v * 1.4 - (sea > 0.56 ? 0.95 : 0) + (noise(x / 2.4, y / 2, 6) - 0.5) * 0.7; for (const [a, b, q] of CR) { const e = Math.hypot(u - a, v - b) / q; if (e < 1) l += e > 0.72 ? ((u - a) * 0.7 + (v - b)) / q * 1.5 : -0.95 + ((u - a) * 0.7 + (v - b)) / q * 0.8; else if (e < 1.22) l += 0.55; } P.px(x, y, M[Math.max(0, Math.min(5, Math.floor(l + (bay(x + 200, y + 200) - 0.5) * 0.35)))]); }
  return P;
});
/** Moldura de painel: madeira velha, musgo nos cantos, prego e miolo escuro com veio. */
export const frame = (w: number, h: number, c: number): HTMLCanvasElement => layer(`moldura${w}x${h}|${c}`, () => {
  const T = 5, P = new Pix(w + T * 2 + 4, h + T * 2 + 8, T + 2, T + 2), B: Ramp = [0x1c0f1e, 0x3a2028, 0x5e3630, 0x8a5538, 0xb87c48, 0xe4b070], M: Ramp = [0x0a2630, 0x14463e, 0x24704a, 0x48964e, 0x86c058, 0xd0ea7c], s = w * 7 + h;
  for (let y = -T; y < h + T; y++) for (let x = -T; x < w + T; x++) {
    const ix = Math.min(x + T, w + T - 1 - x), iy = Math.min(y + T, h + T - 1 - y), m = Math.min(ix, iy); if (ix + iy < 3) continue;
    if (m >= T + 1) { const n = noise(x / 34, y / 2.6, s); P.px(x, y, m === T + 1 ? mix(c, 0x000008, 0.45) : n > 0.7 ? mix(c, 0xffffff, 0.022) : n < 0.26 ? mix(c, 0x000008, 0.13) : c); continue; }
    const hor = iy <= ix, a = hor ? x : y, o = hor ? (y < h / 2 ? iy : 2 * T - iy) : ix, n = noise(a / 13, o / 1.3, s + (hor ? 1 : 2)), top = hor ? y < 0 : x < 0; let k = n > 0.72 ? 4 : n < 0.26 ? 2 : 3; if (m === 0) k = top ? 5 : 1; if (m === T) k = top ? 1 : 4; if (m === T - 1 && !top) k = 2; if (hash2(a >> 1, hor ? 1 : 2, s) > 0.985 && m > 0) k = 1; P.px(x, y, B[k]);
  }
  for (const [x, y] of [[-3, -3], [w, -3], [-3, h], [w, h]]) { P.px(x, y, B[0], 3, 3); P.px(x, y, 0xb8ccdc, 2, 2); P.px(x, y, 0xffffff); }
  // musgo e raminho nascendo da madeira
  const r = new Rng(s); for (const [x0, l, d] of [[-T, 34 + (s % 22), 1], [w + T, 22 + (s % 17), -1]]) for (let i = 0; i < l; i++) { const q = 1 - i / l, dp = Math.round(2 + q * 5 + hash2(i, d, s) * 3); for (let j = -2; j < dp; j++) P.px(x0 + d * i, -T + j, M[j < -1 ? 5 : j < 0 ? 4 : j > dp - 2 ? 1 : hash2(i, j, 4) > 0.62 ? 4 : hash2(i, j, 4) > 0.3 ? 3 : 2]); if (r.ch(0.13)) { const L = r.i(4, 11); for (let j = 0; j < L; j++) P.px(x0 + d * i, -T + dp + j, M[j > L - 2 ? 4 : 2]); } }
  for (let i = 0; i < 12; i++) { const x = w + T - 3 - i * 2.4, y = h + T - 2 - Math.sin(i * 0.8) * 2; P.px(x, y, M[2], 3, 1); if (i % 3 === 1) { P.ell(x, y - 3, 2.6, 1.7, M[3]); P.px(x - 1, y - 4, M[5], 2, 1); } }
  P.outline(C.ink); for (let x = -T + 2; x < w + T - 2; x++) for (let j = 0; j < 3; j++) if (P.at(x + P.ox, h + T + P.oy + 1 + j) < 0) P.px(x, h + T + 1 + j, C.ink); return P;
});
