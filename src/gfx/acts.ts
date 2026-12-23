import type { Pose } from './frogs.ts';
import { rp } from '../core/view.ts';
import { C, css } from './pal.ts';
import { spr } from './pix.ts';
import { prop } from './props.ts';
import { text } from './text.ts';

type G = CanvasRenderingContext2D;
/** Oito direções → vista do sprite. 0 = pra baixo, seguindo no sentido da direita. */
export const face = (o: number): { dir: number; flip: boolean } => { o = ((o % 8) + 8) % 8; return o <= 4 ? { dir: o, flip: false } : { dir: 8 - o, flip: true }; };
/** Ângulo de mira (y pra baixo) → uma das oito direções. */
export const octOf = (a: number) => (Math.round((Math.PI / 2 - a) / (Math.PI / 4)) + 16) % 8;
/** Caminho mais curto entre duas direções, de -4 a 4. */
export const octGap = (a: number, b: number) => ((((b - a) % 8) + 12) % 8) - 4;

export interface Act { p: Pose; /** cabeça e corpo fora do lugar */ hy: number; by: number; rot: number; /** o que ele faz aparecer em volta; k = escala */ fx?: (g: G, x: number, y: number, k: number) => void }
export const ACT_T = 2.2;
const dot = (g: G, x: number, y: number, w: number, h: number, c: number) => { g.fillStyle = css(c); g.fillRect(rp(x), rp(y), Math.max(1, rp(w)), Math.max(1, rp(h))); };
const ring = (g: G, x: number, y: number, r: number, c: number, t = 1) => { g.fillStyle = css(c); const n = Math.ceil(r * 7); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; g.fillRect(rp(x + Math.cos(a) * r), rp(y + Math.sin(a) * r), t, t); } };
const zz = (g: G, t: number, x: number, y: number, k: number) => { for (let i = 0; i < 2; i++) { const q = (t * 0.7 + i * 0.5) % 1; text(g, 'z', x + (8 + q * 10) * k + Math.sin(q * 8) * 2, y - (26 + q * 16) * k, { f: k > 2 ? 'big' : 'body', c: 0xdcfaff, out: C.ink, a: 1 - q }); } };
/** Mania de cada sapinho quando ninguém mexe nele. t vai de 0 a ACT_T; `side` = ele está de lado, não de frente. */
export function act(i: number, t: number, side = false): Act {
  const u = Math.min(1, t / ACT_T), A: Act = { p: { dir: 0 }, hy: 0, by: 0, rot: 0 }, bump = (a: number, w: number) => Math.max(0, 1 - Math.abs(t - a) / w);
  // Croak: embaixadinha com uma "bola" que lembra muito a Lua
  if (i === 0) { const n = 3, q = (t / ACT_T) * n, f = q % 1, h = Math.sin(f * Math.PI); A.p = { dir: 0, eyes: 0, mouth: f < 0.12 || f > 0.9 ? 1 : 0 }; A.hy = f < 0.16 ? 2.4 : f > 0.84 ? -1.6 : 0; const last = u > 0.97; if (!last) A.fx = (g, x, y, k) => spr(g, prop('moon'), x + Math.sin(q * 2.2) * 2 * k, y - (31 + h * 26) * k, { sx: 0.24 * k, sy: 0.24 * k, rot: t * 5 }); }
  // Bubbles: sopra uma bolha até ela estourar na própria cara
  if (i === 1) { const pop = t > 1.55; A.p = { dir: 0, mouth: pop ? 0 : 1, blink: t > 1.55 && t < 1.8 ? 1 : 0, throat: pop ? 0 : 1 }; A.hy = bump(1.6, 0.14) * -3; A.fx = (g, x, y, k) => { const X = x + (side ? 13 : -4) * k, Y = y - (side ? 12 : 11) * k; if (!pop) { const r = (2 + (t / 1.55) * 9) * k; ring(g, X + r, Y - r * 0.3, r, 0x9ad4e8); dot(g, X + r * 0.5, Y - r * 0.9, 2 * k, 1.4 * k, C.white); } else if (t < 1.85) for (let a = 0; a < 8; a++) { const d = (10 + (t - 1.55) * 40) * k; dot(g, X + 9 * k + Math.cos(a * 0.785) * d, Y - 3 * k + Math.sin(a * 0.785) * d, 1.6 * k, 1.6 * k, 0xdcfaff); } }; }
  // Sapo-Boi: enche o papo e bufa pelo nariz
  if (i === 2) { const in_ = t < 1.2; A.p = { dir: 0, throat: in_ ? (t < 0.5 ? 1 : 2) : 0, eyes: 1 }; A.hy = in_ ? -1.5 * Math.min(1, t) : bump(1.3, 0.2) * 3; if (!in_) A.fx = (g, x, y, k) => { const q = (t - 1.2) / 1; for (let j = 0; j < 5; j++) { g.globalAlpha = Math.max(0, 1 - q); const d = (4 + q * 26 + j * 3) * k, r = (2 + q * 3) * k; dot(g, side || j & 1 ? x + (side ? 12 : 5) * k + d : x - 5 * k - d, y - (13 - (j % 3) * 3 + q * 8) * k, r, r, 0xf0f4ec); } g.globalAlpha = 1; }; }
  // Dart: treina pose de ninja (e gira a estrela no dedo)
  if (i === 3) { A.p = t < 0.4 ? { dir: 0, eyes: 1 } : { dir: 0, arm: 1, eyes: 1, flap: Math.floor(t * 6) & 1 }; A.by = bump(0.2, 0.2) * -8; if (t > 0.4) A.fx = (g, x, y, k) => { const a = t * 14, X = x - 14 * k, Y = y - 25 * k; for (let j = 0; j < 4; j++) for (let d = 0; d < 5; d++) dot(g, X + Math.cos(a + j * 1.571) * d * k, Y + Math.sin(a + j * 1.571) * d * k, (2.4 - d * 0.35) * k, (2.4 - d * 0.35) * k, d > 3 ? C.white : 0xa8b8c4); }; }
  // Micélio: apaga no meio do expediente
  if (i === 4) { const wake = t > 1.8; A.p = { dir: 0, blink: wake ? 0 : 1, eyes: wake ? 4 : 0 }; A.hy = wake ? -3 * bump(1.9, 0.2) : 1.4 + Math.sin(t * 3) * 1.2; A.fx = wake ? undefined : (g, x, y, k) => zz(g, t, x, y, k); }
  // Zóio: ajeita os óculos, que dão aquele brilho
  if (i === 5) { const up = t > 0.25 && t < 1.3; A.p = { dir: 0, arm: up ? 2 : 0, flap: t > 0.55 && t < 0.95 ? 1 : 0, mouth: t > 1.4 ? 1 : 0 }; A.hy = bump(0.75, 0.25) * -1.4; if (t > 0.85 && t < 1.5) A.fx = (g, x, y, k) => { const q = (t - 0.85) / 0.65, l = Math.sin(q * Math.PI) * 7 * k, X = x + 7.6 * k, Y = y - 24 * k; dot(g, X - l, Y, l * 2 + 1, k, C.white); dot(g, X, Y - l, k, l * 2 + 1, C.white); dot(g, X - 1.4 * k, Y - 1.4 * k, 3.6 * k, 3.6 * k, C.white); }; }
  // Nenê: cochila em pé, bate a cabeça e jura que estava acordado
  if (i === 6) { const nod = t < 1.3; A.p = nod ? { dir: 0, blink: 1 } : { dir: 0, eyes: 4, mouth: t < 1.6 ? 2 : 0 }; A.hy = nod ? (t / 1.3) ** 2 * 5 : -4 * bump(1.42, 0.2); A.rot = nod ? (t / 1.3) ** 2 * 0.1 : 0; A.fx = nod ? (g, x, y, k) => zz(g, t, x, y, k) : (g, x, y, k) => { if (t < 1.8) text(g, '!', x + 12 * k, y - 34 * k, { f: k > 2 ? 'big' : 'body', c: C.yellow, out: C.ink }); }; }
  return A;
}
