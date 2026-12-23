import { rp } from '../core/view.ts';
import { hash2, noise } from '../core/math.ts';
import { C, css } from './pal.ts';
import { Pix, spr, type Sprite } from './pix.ts';

type G = CanvasRenderingContext2D;
type P2 = [number, number];
const E = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n = 14): P2[] => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
const PI = Math.PI;
/** Letras feitas de traços grossos, em caixa 0-1 (largura própria). */
const GL: Record<string, { w: number; s: P2[][] }> = {
  S: { w: 0.62, s: [[...E(0.52, 0.27, 0.42, 0.27, -0.5, -PI * 1.42), ...E(0.48, 0.74, 0.46, 0.26, -PI * 0.42, PI * 0.86)]] },
  A: { w: 0.72, s: [[[0, 1], [0.44, 0], [0.56, 0], [1, 1]], [[0.24, 0.68], [0.76, 0.68]]] },
  P: { w: 0.6, s: [[[0.04, 1], [0.04, 0]], [[0.04, 0], ...E(0.5, 0.3, 0.48, 0.3, -PI / 2, PI / 2), [0.04, 0.6]]] },
  I: { w: 0.1, s: [[[0.5, 0.38], [0.5, 1]]] },
  N: { w: 0.66, s: [[[0, 1], [0, 0], [1, 1], [1, 0]]] },
  H: { w: 0.62, s: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.52], [1, 0.52]]] },
  O: { w: 0.8, s: [E(0.5, 0.5, 0.5, 0.5, 0, PI * 2, 30)] },
  E: { w: 0.52, s: [[[1, 0], [0, 0], [0, 1], [1, 1]], [[0, 0.5], [0.82, 0.5]]] },
  C: { w: 0.62, s: [E(0.54, 0.5, 0.54, 0.5, -0.75, -PI * 2 + 0.75, 24)] },
};
interface L { ch: string; s: Sprite; x: number; y: number; w: number; c: number; row: number }
let LS: L[] | null = null;
const H0 = 32, T = 10;
function letter(ch: string, col: number, tilt: number, row: number): Sprite {
  const { w, s } = GL[ch], W = w * H0, P = new Pix(60, 64, 30, 32), ca = Math.cos(tilt), sa = Math.sin(tilt), pt = ([x, y]: P2): P2 => { const a = (x - 0.5) * W, b = (y - 0.5) * H0; return [a * ca - b * sa, a * sa + b * ca]; };
  for (const l of s) for (let i = 1; i < l.length; i++) { const [a, b] = pt(l[i - 1]), [c, d] = pt(l[i]); P.line(a, b, c, d, col, T); P.ell(c, d, T / 2, T / 2, col); P.ell(a, b, T / 2, T / 2, col); }
  // relevo: miolo claro, beirada em sombra, casca de sapo em cima e gosma embaixo
  const D = P.d.slice(), rp5 = row ? [0x7a1c4c, 0xb83460, 0xf4607c, 0xff92a0, 0xffd0cc] : [0x1f5e48, 0x4a9440, 0x8fd04c, 0xc4f064, 0xf4ffb0], on = (x: number, y: number) => x >= 0 && y >= 0 && x < P.w && y < P.h && D[y * P.w + x] >= 0, sd = ch.charCodeAt(0) + row * 7;
  for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) {
    if (!on(x, y)) continue; let up = 0, dn = 0, lf = 0, rt = 0; while (up < 6 && on(x, y - up - 1)) up++; while (dn < 6 && on(x, y + dn + 1)) dn++; while (lf < 6 && on(x - lf - 1, y)) lf++; while (rt < 6 && on(x + rt + 1, y)) rt++;
    const n = noise(x / 3.4, y / 2.8, sd), v = (dn - up) * 0.16 + (rt - lf) * 0.07 + (n - 0.5) * 0.7; let k = v > 0.5 ? 3 : v > -0.42 ? 2 : 1; if (up === 0 || (up === 1 && lf < 3)) k = up === 0 && n > 0.36 ? 4 : 3; if (dn < 2) k = dn === 0 ? 0 : 1; if (rt === 0 && up > 0) k = 1; P.d[y * P.w + x] = rp5[k];
  }
  for (let i = 0; i < 26; i++) { const x = Math.floor(hash2(i, sd, 1) * 56) + 2, y = Math.floor(hash2(i, sd, 2) * 50) + 6; let ok = true; for (let a = -3; a < 4; a++) for (let b = -3; b < 4; b++) if (!on(x + a, y + b)) ok = false; if (!ok || !on(x, y)) continue; if (row) { P.raw(x, y, rp5[4]); P.raw(x + 1, y, rp5[3]); P.raw(x, y + 1, rp5[1]); } else { P.raw(x, y - 1, rp5[4]); P.raw(x + 1, y - 1, rp5[3]); for (const [a, b] of [[-1, 0], [0, 0], [1, 0], [2, 0]]) P.raw(x + a, y + b, rp5[a < 1 ? 3 : 1]); for (const a of [0, 1]) P.raw(x + a, y + 1, rp5[1]); } }
  // pingos de gosma na linha rosa, musgo na linha verde
  for (let x = 4; x < P.w - 4; x++) { let y = P.h - 1; while (y > 0 && !on(x, y)) y--; if (y < 34) continue; const q = hash2(x >> 1, sd, 5); if (row && q > 0.76) { const l = 2 + Math.floor(q * 40) % 6; for (let j = 1; j <= l; j++) P.raw(x, y + j, rp5[j === l ? 3 : 1]); if (l > 4) { P.raw(x + 1, y + l, rp5[1]); P.raw(x - 1, y + l, rp5[2]); } } }
  if (!row) for (let x = 4; x < P.w - 4; x++) { let y = 0; while (y < P.h && !on(x, y)) y++; if (y > 30) continue; const m = noise(x / 7, sd, 6); if (m > 0.56) for (let j = -1; j < (m - 0.56) * 22; j++) P.raw(x, y + j, hash2(x, j, 7) > 0.55 ? 0x5ea26c : 0x1c6a50); }
  P.outline(C.ink); P.outline(C.ink); const N = new Pix(60, 70, 30, 32); for (let d = 5; d >= 0; d--) for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) { const c = P.d[y * P.w + x]; if (c >= 0) N.raw(x, y + d, d ? C.ink : c); } return N.sprite();
}
function build() {
  const out: L[] = [], put = (s: string, x: number, y: number, c: number, row: number) => { [...s].forEach((ch, i) => { const w = GL[ch].w * H0 + T; out.push({ ch, s: letter(ch, c, [-0.07, 0.05, -0.03, 0.06, 0.04, -0.06, 0.03, 0.08][i % 8], row), x: x + w / 2, y: y + [0, 2, -1, 1, 0, 2, -1, 1][i % 8], w, c, row }); x += w + (ch === 'I' ? 4 : 1); }); };
  put('SAPINHOS', 0, 0, 0xb8ea5a, 0); put('SAPECAS', 10, 47, 0xf4607c, 1); return out;
}
export const LOGO_W = 232;
/** Logo viva: letras pulam uma a uma, o "O" é um olho que segue o ponteiro e o pingo do "i" é uma mosca. */
export function drawLogo(g: G, x: number, y: number, t: number, mx: number, my: number, k = 1, pulse = 0) {
  LS ??= build(); const order = [...LS.keys()].sort((a, b) => LS![b].row - LS![a].row);
  for (const i of order) {
    const l = LS[i], q = Math.max(0, Math.min(1, k * 2.6 - i * 0.1)), drop = q < 1 ? (1 - q) ** 2 * -170 : 0, w = (t * 0.55 - i * 0.045) % 3.2, hop = w > 0 && w < 0.32 && q >= 1 ? Math.sin((w / 0.32) * PI) : 0, sq = w >= 0.32 && w < 0.5 && q >= 1 ? Math.sin(((w - 0.32) / 0.18) * PI) * 0.12 : 0, X = x + l.x, Y = y + 20 + l.y + drop - hop * 7 - (i % 2 ? pulse : -pulse) * 0.8;
    spr(g, l.s, X, Y + sq * 16, { sx: 1 + sq - hop * 0.06, sy: 1 - sq + hop * 0.08 });
    if (l.row && q >= 1) { const u = (t * 0.5 + i * 0.37) % 2.2, dx = ((i * 7) % 15) - 7; if (u < 1) { const yy = Y + 21 + (u < 0.35 ? u * 6 : 2 + ((u - 0.35) / 0.65) ** 2 * 46); g.globalAlpha = Math.min(1, (1 - u) * 4); g.fillStyle = css(C.ink); g.fillRect(rp(X + dx - 1), rp(yy - 1), 4, 5); g.fillStyle = css(0xf4607c); g.fillRect(rp(X + dx), rp(yy), 2, 3); g.fillStyle = css(0xffd0cc); g.fillRect(rp(X + dx), rp(yy), 1, 1); g.globalAlpha = 1; } }
    if (l.ch === 'O') { const a = Math.atan2(my - Y, mx - X), bl = t % 4.3 < 0.12, e = (rx: number, ry: number, c: number, ox = 0, oy = 0) => { g.fillStyle = css(c); for (let j = -ry; j <= ry; j += 0.5) { const s = rx * Math.sqrt(Math.max(0, 1 - (j / ry) ** 2)); g.fillRect(rp(X + ox - s), rp(Y + oy + j), rp(s * 2), 0.5); } }; e(9, 11.5, C.ink); if (!bl) { e(8, 10.5, 0xfffbe8); e(4.6, 5.6, 0xffb81c, Math.cos(a) * 3, Math.sin(a) * 4); e(2.2, 4.2, 0x140c18, Math.cos(a) * 3.6, Math.sin(a) * 4.6); e(1, 1, C.white, Math.cos(a) * 3 - 1.6, Math.sin(a) * 4 - 2.2); } else { g.fillStyle = css(0x8ac84c); g.fillRect(X - 7, Y - 1, 14, 2); } }
    if (l.ch === 'I' && q >= 1) { const fx = X + Math.sin(t * 2.1) * 3 + Math.sin(t * 13) * 0.8, fy = Y - 14 + Math.sin(t * 3.3) * 2, f = Math.floor(t * 30) & 1; g.fillStyle = 'rgba(220,250,255,.75)'; g.fillRect(rp(fx - 6), rp(fy - 4 + f * 2), 5, 3 - f); g.fillRect(rp(fx + 1), rp(fy - 4 + f * 2), 5, 3 - f); g.fillStyle = css(C.ink); g.fillRect(rp(fx - 3.5), rp(fy - 2.5), 7, 6); g.fillStyle = css(0x3a3450); g.fillRect(rp(fx - 2.5), rp(fy - 1.5), 5, 4); g.fillStyle = css(0xff5a4a); g.fillRect(rp(fx - 2.5), rp(fy - 1.5), 2, 2); g.fillRect(rp(fx + 0.5), rp(fy - 1.5), 2, 2); }
  }
}
