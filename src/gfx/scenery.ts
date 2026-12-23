import { Rng, noise } from '../core/math.ts';
import { C, css, mix, rgba } from './pal.ts';
import { V } from '../core/view.ts';
import { mk } from './pix.ts';
import { prop } from './props.ts';
import { spr } from './pix.ts';
import { text } from './text.ts';

type G = CanvasRenderingContext2D;
const OF = 124, W = 640 + OF * 2, H = 360, HZ = 214; // linha do horizonte (margem da lagoa)
const cache = new Map<string, HTMLCanvasElement>();
const once = (k: string, w: number, h: number, f: (g: G) => void) => { let c = cache.get(k); if (!c) { const [cv, g] = mk(w, h); f(g); cache.set(k, (c = cv)); } return c; };
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Degradê em faixas com pontilhado (Bayer 4x4). */
function grad(g: G, y0: number, y1: number, cs: number[]) { const im = g.createImageData(W, y1 - y0); for (let y = 0; y < y1 - y0; y++) for (let x = 0; x < W; x++) { const v = (y / (y1 - y0)) * (cs.length - 1), i = Math.min(cs.length - 1, Math.floor(v + BAY[(y & 3) * 4 + (x & 3)] / 16)), c = cs[i], o = (y * W + x) * 4; im.data[o] = c >> 16; im.data[o + 1] = (c >> 8) & 255; im.data[o + 2] = c & 255; im.data[o + 3] = 255; } g.putImageData(im, 0, y0); }
function trees(g: G, seed: number, base: number, amp: number, c: number, hi: number) {
  const r = new Rng(seed); for (let x = 0; x < W + 80; x++) { const h = base - noise(x / 46, seed) * amp - noise(x / 12, seed + 5) * amp * 0.25; g.fillStyle = css(c); g.fillRect(x, Math.round(h), 1, H); if ((x + seed) % 3 === 0) { g.fillStyle = css(hi); g.fillRect(x, Math.round(h), 2, 1); } }
  for (let i = 0; i < 9; i++) { const x = r.r(0, W + 60), h = r.r(40, 90) * (amp / 40), w = r.r(12, 22), y = base - amp * 0.3 - h; g.fillStyle = css(c); g.fillRect(Math.round(x) - 1, Math.round(y), 4, h + 40); for (let k = 0; k < 5; k++) { const yy = y + r.r(-6, h * 0.35), ww = w * r.r(0.6, 1.2), xx = x + r.r(-w, w); for (let q = -4; q < 5; q++) { const s = Math.round(ww * Math.sqrt(1 - (q / 5) ** 2)); g.fillRect(Math.round(xx - s), Math.round(yy + q), s * 2, 1); } g.fillStyle = css(hi); g.fillRect(Math.round(xx - ww * 0.4), Math.round(yy - 4), Math.round(ww * 0.7), 1); g.fillStyle = css(c); if (k < 3) for (let v = 0; v < 6; v++) g.fillRect(Math.round(xx - ww + (v * ww * 2) / 6), Math.round(yy), 1, r.i(6, 18)); } }
}
export interface SkyOpt { moon?: boolean | number; dark?: number; px?: number; sign?: boolean; mx?: number; my?: number; /** Lua na frente das árvores, mergulhada até a margem */ front?: boolean }
/** Lagoa à noite, em camadas. Usada no menu e nas cenas. */
export function pond(g: G, t: number, o: SkyOpt = {}) {
  const lit = !!o.moon, px = o.px ?? 0, mx = (o.mx ?? 470) + OF, my = o.my ?? 62; g.save(); g.translate(-OF, 0);
  g.drawImage(once('sky' + lit, W, H, (q) => { grad(q, 0, HZ + 6, lit ? [0x141c48, 0x1c2c62, 0x28467e, 0x3a6c94, 0x64a0a0, 0xa8cca0] : [0x0a0e26, 0x101a3a, 0x162a4c, 0x1c405a, 0x2a5c62]); const r = new Rng(9); for (let i = 0; i < 180; i++) { q.fillStyle = rgba(0xdcecff, r.r(0.25, 0.95)); q.fillRect(r.i(0, W), r.i(0, 150), r.ch(0.12) ? 2 : 1, 1); } }), 0, 0);
  for (let i = 0; i < 14; i++) { const s = Math.sin(t * 1.4 + i * 2.3); if (s > 0.5) { const x = (i * 197 + 31) % W, y = (i * 53 + 11) % 130; g.fillStyle = '#ffffff'; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); } }
  const moonD = () => { const s = typeof o.moon === 'number' ? o.moon : 1.6; for (let i = 3; i > 0; i--) { g.globalAlpha = 0.07; g.fillStyle = css(0xfff0b0); disc(g, mx, my, 26 * s + i * 13); } g.globalAlpha = 1; spr(g, prop('moon'), mx, my, { sx: s, sy: s }); };
  if (o.moon && !o.front) moonD();
  else if (o.sign && !o.moon) { g.fillStyle = css(0x4a6a94); for (let i = 0; i < 36; i++) if (i % 3) { const a = (i / 36) * 6.283 + t * 0.05; g.fillRect(Math.round(mx + Math.cos(a) * 40), Math.round(my + Math.sin(a) * 40), 2, 2); } const w = Math.sin(t * 1.3) * 1.5; g.fillStyle = css(0x86482e); g.fillRect(mx - 30, my - 12 + w, 60, 26); g.fillStyle = css(0xb87440); g.fillRect(mx - 29, my - 11 + w, 58, 22); g.fillStyle = css(0xdca45c); g.fillRect(mx - 29, my - 11 + w, 58, 1); text(g, 'LUA EM', mx, my - 7 + w, { al: 'c', f: 'tiny', c: C.ink }); text(g, 'MANUTENÇÃO', mx, my + 2 + w, { al: 'c', f: 'tiny', c: C.wineD }); }
  g.drawImage(once('t1' + lit, W + 80, H, (q) => trees(q, 3, HZ - 26, 44, lit ? 0x24486a : 0x12283e, lit ? 0x4a80a0 : 0x1e4058)), Math.round(-40 + px * 0.3), 0);
  g.fillStyle = rgba(lit ? 0xa8d8d0 : 0x3a7080, 0.12); for (let i = 0; i < 3; i++) g.fillRect(0, HZ - 34 + i * 9 + Math.round(Math.sin(t * 0.4 + i) * 2), W, 5);
  g.drawImage(once('t2' + lit, W + 80, H, (q) => trees(q, 8, HZ - 4, 34, lit ? 0x143a4a : 0x0a1a2a, lit ? 0x2c6c6c : 0x143444)), Math.round(-40 + px * 0.6), 0);
  if (o.moon && o.front) moonD();
  g.drawImage(once('wat' + lit, W, H - HZ, (q) => { q.translate(0, -HZ); const [c2, q2] = mk(W, H); grad(q2, HZ, H, lit ? [0x4c98a0, 0x2c7488, 0x1e5470, 0x163c58] : [0x1e5060, 0x163c50, 0x102c40, 0x0a1c30]); q.drawImage(c2, 0, 0); }), 0, HZ);
  { const T2 = cache.get('t2' + lit)!, X = Math.round(40 - px * 0.6); g.globalAlpha = 0.5; for (let y = 0; y < 62; y += 2) { const sy = HZ - 2 - Math.round(y * 1.25), w = Math.round(Math.sin(t * 1.6 + y * 0.35) * (1 + y * 0.05)); g.globalAlpha = 0.55 * (1 - y / 62); g.drawImage(T2, X, sy, W, 2, w, HZ + y, W, 2); } g.globalAlpha = 1; }
  for (let i = 0; i < 64; i++) { const y = HZ + 4 + ((i * 37) % (H - HZ - 6)), d = (y - HZ) / (H - HZ), w = 6 + d * 26, x = ((i * 131 + t * (4 + d * 10)) % (W + 60)) - 30, s = Math.sin(t * 1.5 + i); if (s < -0.2) continue; g.globalAlpha = 0.16 + s * 0.2; g.fillStyle = css(lit ? 0xc8f0dc : 0x5a9ca8); g.fillRect(Math.round(x), Math.round(y), Math.round(w * (0.6 + s * 0.4)), 1); } g.globalAlpha = 1;
  if (o.moon) for (let i = 0; i < 22; i++) { const y = HZ + 6 + i * 6, w = 30 - i * 0.5 + Math.sin(t * 3 + i * 1.7) * 9; g.globalAlpha = 0.5 - i * 0.018; g.fillStyle = css(0xffe88c); g.fillRect(Math.round(mx - w / 2 + Math.sin(t * 2 + i) * 3), y, Math.round(w), 2); } g.globalAlpha = 1;
  if (o.dark) { g.fillStyle = rgba(0x04060e, o.dark); g.fillRect(0, 0, W, H); } g.restore();
}
/** Moldura de primeiro plano: tronco torto de mangue com raiz, cipó e cogumelo que acende. */
export function trunk(g: G, t: number, side: number, px = 0) {
  const c = once('trunk', 190, H, (q) => {
    const D = 0x070f18, M = 0x0d1c26, r = new Rng(21), blob = (x: number, y: number, a: number, b: number, k: number) => { q.fillStyle = css(k); for (let j = -b; j <= b; j++) { const s = Math.round(a * Math.sqrt(Math.max(0, 1 - (j / b) ** 2))); q.fillRect(Math.round(x - s), Math.round(y + j), s * 2, 1); } };
    for (let y = 0; y < H; y++) { const f = y / H, w = 34 - Math.sin(f * 3.1) * 13 + (f > 0.8 ? (f - 0.8) * 160 : 0) + (f < 0.14 ? (0.14 - f) * 210 : 0), cx = 26 + Math.sin(f * 4.2) * 9; q.fillStyle = css(D); q.fillRect(0, y, Math.round(cx + w), 1); q.fillStyle = css(M); q.fillRect(Math.round(cx + w - 5 - Math.sin(y * 0.09) * 2), y, 3, 1); if (y % 9 < 4) q.fillRect(Math.round(cx - 8 + Math.sin(y * 0.05) * 5), y, 2, 1); }
    for (const [x0, y0, a, l] of [[50, 312, 0.35, 92], [46, 330, 0.1, 118], [58, 96, -0.55, 96], [44, 40, -0.18, 112]]) { let x = x0, y = y0, an = a; for (let i = 0; i < l; i++) { const th = 8 * (1 - i / l) + 1.5; blob(x, y, th, th * 0.8, D); x += Math.cos(an); y += Math.sin(an) * (y0 > 200 ? 0.8 : 1); an += (y0 > 200 ? 0.012 : Math.sin(i * 0.11) * 0.05); } if (y0 < 200) for (let k = 0; k < 7; k++) blob(x - r.r(-14, 46), y + r.r(-12, 12), r.r(12, 24), r.r(6, 11), D); }
    blob(20, 0, 150, 20, D); for (let i = 0; i < 26; i++) blob(r.r(0, 160), r.r(8, 26), r.r(8, 18), r.r(5, 9), i % 4 ? D : M);
  });
  g.save(); if (side > 0) { g.translate(W - OF * 2, 0); g.scale(-1, 1); } g.translate(-V.x + px * 1.5 - 14, 0); g.drawImage(c, 0, 0);
  for (let i = 0; i < 6; i++) { const x = 66 + i * 17 + (i % 2) * 5, l = 34 + ((i * 29) % 46), sw = Math.sin(t * 0.8 + i) * 4; for (let k = 0; k < l; k += 2) { g.fillStyle = css(0x070f18); g.fillRect(Math.round(x + sw * (k / l) ** 2), 18 + k, k % 10 === 0 ? 3 : 1, 2); } }
  for (const [x, y, r] of [[60, 214, 6], [70, 222, 4], [50, 128, 5]]) { const a = 0.6 + Math.sin(t * 1.7 + y) * 0.3; g.globalAlpha = 0.09 * a; g.fillStyle = css(0x5affc8); disc(g, x, y, r * 4); g.globalAlpha = 0.06 * a; disc(g, x, y, r * 7); g.globalAlpha = 1; g.fillStyle = css(0x1c5a54); g.fillRect(x - 1, y, 3, r + 2); g.fillStyle = css(mix(0x2a8a78, 0x8affd8, a * 0.7)); for (let j = 0; j < r; j++) { const s = Math.round(r * Math.sqrt(1 - (j / r) ** 2)); g.fillRect(x - s, y - j, s * 2 + 1, 1); } }
  g.restore();
}
/** Neblina rente à água. */
export function mist(g: G, t: number, y: number, c = 0x9ad4c8, a = 0.07) { g.fillStyle = css(c); for (let i = 0; i < 9; i++) { const x = ((i * 137 + t * (5 + (i % 3) * 3)) % (W + 240)) - OF - 120; g.globalAlpha = a; disc(g, x, y + (i % 4) * 5, 70 + (i % 3) * 26, 0.09); disc(g, x + 20, y + (i % 4) * 5 + 2, 44, 0.09); } g.globalAlpha = 1; }
export function disc(g: G, x: number, y: number, r: number, sq = 1) { const R = Math.round(r * sq); for (let i = -R; i <= R; i++) { const s = Math.round(r * Math.sqrt(Math.max(0, 1 - (i / (R + 0.4)) ** 2))); g.fillRect(Math.round(x - s), Math.round(y + i), s * 2, 1); } }
/** Vitória-régia com sombra na água. */
export function pad(g: G, x: number, y: number, r: number, t: number, seed = 0) { const b = Math.round(Math.sin(t * 1.4 + seed) * 1); g.fillStyle = rgba(0x04101c, 0.4); disc(g, x, y + 4, r + 2, 0.34); g.fillStyle = css(0x1c5a4a); disc(g, x, y + b + 2, r, 0.34); g.fillStyle = css(0x35904e); disc(g, x, y + b, r, 0.34); g.fillStyle = css(0x68c04e); disc(g, x - r * 0.15, y + b - 1, r * 0.72, 0.28); g.fillStyle = css(0x35904e); for (let i = 0; i < 5; i++) { const a = i * 1.25 + 0.4; for (let k = 3; k < r * 0.8; k += 1) g.fillRect(Math.round(x + Math.cos(a) * k), Math.round(y + b + Math.sin(a) * k * 0.34), 1, 1); } return b; }
/** Taboas em primeiro plano. */
export function reeds(g: G, t: number, side: number, c = 0x06121c) { const n = 9; for (let i = 0; i < n; i++) { const x = side < 0 ? -V.x - 6 + i * 9 : W - OF * 2 + V.x + 6 - i * 9, h = 150 - i * 11 + ((i * 47) % 30), sw = Math.sin(t * 0.9 + i * 0.7) * (3 + (i % 3)); for (let k = 0; k < h; k += 1) { const q = k / h; g.fillStyle = css(k > h * 0.94 ? mix(c, 0x2a5a4a, 0.4) : c); g.fillRect(Math.round(x + sw * q * q - side * q * q * 14), H - k, q > 0.8 ? 1 : 2, 1); } if (i % 2 === 0) { const X = Math.round(x + sw - side * 14); g.fillStyle = css(mix(c, 0x54282c, 0.6)); g.fillRect(X - 2, H - h + 4, 5, 17); g.fillStyle = css(mix(c, 0x86482e, 0.6)); g.fillRect(X - 1, H - h + 5, 1, 14); } } }
export function fireflies(g: G, t: number, n = 30, c = 0xd8ff7a) { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const x = (i * 173 + Math.sin(t * 0.3 + i * 1.3) * 60 + t * 3 * ((i % 3) - 1) + W * 4) % W - OF, y = 120 + ((i * 71) % 200) + Math.sin(t * 0.7 + i) * 18, a = Math.max(0, Math.sin(t * 1.8 + i * 2.1)); g.globalAlpha = a * 0.18; g.fillStyle = css(c); disc(g, x, y, 5); g.globalAlpha = a; g.fillRect(Math.round(x), Math.round(y), 2, 2); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
