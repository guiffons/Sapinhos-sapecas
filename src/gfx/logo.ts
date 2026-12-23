import { rp } from '../core/view.ts';
import { C, css, mix } from './pal.ts';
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
  // duas cores chapadas: luz em cima, sombra embaixo, sem degradê
  const D = P.d.slice(), at = (x: number, y: number) => (y < 0 || y >= P.h ? -1 : D[y * P.w + x]), hi = mix(col, 0xffffff, 0.45), lo = row ? 0xc03c62 : 0x5aa040;
  for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) { const k = y * P.w + x; if (D[k] < 0) continue; if (at(x, y + 1) < 0 || at(x, y + 2) < 0 || at(x, y + 3) < 0) P.d[k] = lo; else if (at(x, y - 1) >= 0 && at(x, y - 3) < 0) P.d[k] = hi; }
  if (!row) for (let i = 0; i < 9; i++) { const x = ((i * 37 + ch.charCodeAt(0) * 13) % 40) - 20, y = ((i * 23 + ch.charCodeAt(0) * 7) % 30) - 15; if (P.at(x + 30, y + 32) === col && P.at(x + 32, y + 33) === col) { P.ell(x, y, 1.3, 1, lo); } } // pintinhas de sapo
  P.outline(C.ink); P.outline(C.ink); const N = new Pix(60, 70, 30, 32); for (let d = 5; d >= 0; d--) for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) { const c = P.d[y * P.w + x]; if (c >= 0) N.raw(x, y + d, d ? C.ink : c); } return N.sprite();
}
function build() {
  const out: L[] = [], put = (s: string, x: number, y: number, c: number, row: number) => { [...s].forEach((ch, i) => { const w = GL[ch].w * H0 + T; out.push({ ch, s: letter(ch, c, [-0.07, 0.05, -0.03, 0.06, 0.04, -0.06, 0.03, 0.08][i % 8], row), x: x + w / 2, y: y + [0, 2, -1, 1, 0, 2, -1, 1][i % 8], w, c, row }); x += w + (ch === 'I' ? 4 : 1); }); };
  put('SAPINHOS', 0, 0, 0xb8ea5a, 0); put('SAPECAS', 10, 47, 0xf4607c, 1); return out;
}
export const LOGO_W = 232;
/** Logo viva: letras pulam uma a uma, o "O" é um olho que segue o ponteiro e o pingo do "i" é uma mosca. */
export function drawLogo(g: G, x: number, y: number, t: number, mx: number, my: number, k = 1) {
  LS ??= build(); const order = [...LS.keys()].sort((a, b) => LS![b].row - LS![a].row);
  for (const i of order) {
    const l = LS[i], q = Math.max(0, Math.min(1, k * 2.6 - i * 0.1)), drop = q < 1 ? (1 - q) ** 2 * -170 : 0, w = (t * 0.55 - i * 0.045) % 3.2, hop = w > 0 && w < 0.32 && q >= 1 ? Math.sin((w / 0.32) * PI) : 0, sq = w >= 0.32 && w < 0.5 && q >= 1 ? Math.sin(((w - 0.32) / 0.18) * PI) * 0.12 : 0, X = x + l.x, Y = y + 20 + l.y + drop - hop * 7;
    spr(g, l.s, X, Y + sq * 16, { sx: 1 + sq - hop * 0.06, sy: 1 - sq + hop * 0.08 });
    if (l.ch === 'O') { const a = Math.atan2(my - Y, mx - X), bl = t % 4.3 < 0.12, e = (rx: number, ry: number, c: number, ox = 0, oy = 0) => { g.fillStyle = css(c); for (let j = -ry; j <= ry; j += 0.5) { const s = rx * Math.sqrt(Math.max(0, 1 - (j / ry) ** 2)); g.fillRect(rp(X + ox - s), rp(Y + oy + j), rp(s * 2), 0.5); } }; e(9, 11.5, C.ink); if (!bl) { e(8, 10.5, 0xfffbe8); e(4.6, 5.6, 0xffb81c, Math.cos(a) * 3, Math.sin(a) * 4); e(2.2, 4.2, 0x140c18, Math.cos(a) * 3.6, Math.sin(a) * 4.6); e(1, 1, C.white, Math.cos(a) * 3 - 1.6, Math.sin(a) * 4 - 2.2); } else { g.fillStyle = css(0x8ac84c); g.fillRect(X - 7, Y - 1, 14, 2); } }
    if (l.ch === 'I' && q >= 1) { const fx = X + Math.sin(t * 2.1) * 3 + Math.sin(t * 13) * 0.8, fy = Y - 14 + Math.sin(t * 3.3) * 2, f = Math.floor(t * 30) & 1; g.fillStyle = 'rgba(220,250,255,.75)'; g.fillRect(rp(fx - 6), rp(fy - 4 + f * 2), 5, 3 - f); g.fillRect(rp(fx + 1), rp(fy - 4 + f * 2), 5, 3 - f); g.fillStyle = css(C.ink); g.fillRect(rp(fx - 3.5), rp(fy - 2.5), 7, 6); g.fillStyle = css(0x3a3450); g.fillRect(rp(fx - 2.5), rp(fy - 1.5), 5, 4); g.fillStyle = css(0xff5a4a); g.fillRect(rp(fx - 2.5), rp(fy - 1.5), 2, 2); g.fillRect(rp(fx + 0.5), rp(fy - 1.5), 2, 2); }
  }
}
