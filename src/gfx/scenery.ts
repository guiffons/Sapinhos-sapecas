import { noise } from '../core/math.ts';
import * as B from './brejo.ts';
import { C, css, mix, rgba } from './pal.ts';
import { V } from '../core/view.ts';
import { cached, mk, Pix, spr } from './pix.ts';
import { text } from './text.ts';

type G = CanvasRenderingContext2D;
const OF = 124, W = 640 + OF * 2, H = 360, HZ = 214; // linha do horizonte (margem da lagoa)
export interface SkyOpt { moon?: boolean | number; dark?: number; px?: number; sign?: boolean; mx?: number; my?: number; /** Lua na frente das árvores, mergulhada até a margem */ front?: boolean; /** câmera inclinada pro céu: quanto o chão está pra baixo */ cy?: number; /** o que mais fica na margem (e reflete na água). x já vem com a sobra lateral */ mid?: (b: G) => void }
let BUF: [HTMLCanvasElement, G] | null = null;
const FAR = [[110, 1], [262, 4], [584, 6], [742, 5], [860, 2]], NEAR = [[34, 0], [214, 5], [352, 3], [828, 2]];
/** Lagoa à noite, em camadas, com reflexo de verdade: o que está na margem aparece tremendo na água. */
export function pond(g: G, t: number, o: SkyOpt = {}) {
  const lit = !!o.moon, px = o.px ?? 0, mx = (o.mx ?? 470) + OF, my = o.my ?? 62, cy = o.cy ?? 0, Y = Math.round(HZ + cy), b = (BUF ??= mk(W, H))[1]; g.save(); g.translate(-OF, 0);
  b.fillStyle = lit ? '#10163e' : '#0b0a24'; b.fillRect(0, 0, W, H); b.drawImage(B.sky(lit), 0, Math.round(cy * 0.12));
  for (let i = 0; i < 18; i++) { const s = Math.sin(t * 1.3 + i * 2.3); if (s > 0.55) { const x = (i * 197 + 31) % W, y = ((i * 53 + 11) % 120) + Math.round(cy * 0.12), r = s > 0.9 ? 2 : 1; b.fillStyle = '#ffffff'; b.fillRect(x - r, y, r * 2 + 1, 1); b.fillRect(x, y - r, 1, r * 2 + 1); } }
  { const q = (t + 4) % 13; if (q < 0.7) { const k = Math.floor((t + 4) / 13), x0 = 180 + ((k * 211) % 460), y0 = 14 + ((k * 37) % 40); for (let i = 0; i < 16; i++) { const f = q / 0.7 - i * 0.022; if (f < 0) break; b.globalAlpha = (1 - i / 16) * (1 - q / 0.9); b.fillStyle = i < 3 ? '#ffffff' : '#9ad4e8'; b.fillRect(Math.round(x0 + f * 150), Math.round(y0 + f * 52), 2, 1); } b.globalAlpha = 1; } } // estrela cadente
  const moonD = () => { const s = typeof o.moon === 'number' ? o.moon : 1.6; for (let i = 3; i > 0; i--) { b.globalAlpha = 0.07; b.fillStyle = css(0xfff0b0); disc(b, mx, my + cy * 0.2, 26 * s + i * 13); } b.globalAlpha = 1; spr(b, B.moon(Math.round(13 * s) * 2), mx, my + cy * 0.2); };
  if (o.moon && !o.front) moonD();
  for (let i = 0; i < 5; i++) { const s = B.cloud(i, lit), x = ((i * 233 + t * (2.2 + (i % 3) * 1.3)) % (W + 260)) - 130; b.drawImage(s.c, Math.round(x - s.ox), Math.round([34, 84, 118, 58, 102][i] + cy * 0.2 - s.oy)); }
  if (o.sign && !o.moon) sign(b, t, mx, my + cy * 0.2);
  b.drawImage(B.hills(lit), Math.round(-40 + px * 0.25), Math.round(cy * 0.66));
  for (const [x, k] of FAR) { const s = B.mangrove(k, lit, true); b.drawImage(s.c, Math.round(x + px * 0.45 - s.ox), Math.round(HZ - 5 + cy * 0.82 - s.oy)); }
  b.drawImage(B.shore(lit), Math.round(-40 + px * 0.5), Math.round(cy));
  for (const [x, k] of NEAR) { const s = B.mangrove(k, lit); b.drawImage(s.c, Math.round(x + px * 0.65 - s.ox), Math.round(HZ + 1 + cy - s.oy)); }
  if (o.moon && o.front) moonD(); o.mid?.(b);
  g.drawImage(BUF![0], 0, 0, W, Math.min(H, Y + 24), 0, 0, W, Math.min(H, Y + 24));
  // água: cor própria, por cima o reflexo tremido linha a linha
  const Wt = B.water(lit), n = H - Y; if (n > 0) { g.save(); g.beginPath(); g.rect(0, Y, W, n); g.clip(); g.drawImage(Wt, 0, Y); for (let y = 0; y < n; y++) { const sy = Y - 1 - Math.round(y * 1.12); if (sy < 0) break; const w = Math.round(Math.sin(t * 1.9 + y * 0.62) * (0.7 + y * 0.035) + Math.sin(t * 0.8 - y * 0.23) * y * 0.03), a = 0.6 * (1 - y / 190); if (a <= 0.03) break; g.globalAlpha = a; g.drawImage(BUF![0], 0, sy, W, 1, w, Y + y, W, 1); } g.globalAlpha = 1;
    for (let i = 0; i < 90; i++) { const y = 3 + ((i * 37) % (H - HZ - 5)), d = y / (H - HZ), w = 4 + d * 24, x = ((i * 131 + t * (3 + d * 9)) % (W + 60)) - 30, s = Math.sin(t * 1.4 + i * 1.7); if (s < 0.1) continue; g.globalAlpha = 0.2 + s * 0.25; g.fillStyle = css(lit ? 0xd8f8dc : i % 5 ? 0x5e9cb0 : 0xa8d8d8); const L = Math.round(w * (0.4 + s * 0.6)); g.fillRect(Math.round(x - L / 2), Y + y, L, 1); if (d > 0.4 && s > 0.6) g.fillRect(Math.round(x - L / 4) + 3, Y + y + 1, L >> 1, 1); } g.globalAlpha = 1; g.restore(); }
  if (o.mid) { g.save(); g.beginPath(); g.rect(0, Y, W, 40); g.clip(); o.mid(g); g.restore(); } // o que passa da linha d'água fica por cima dela
  if (o.moon) for (let i = 0; i < 22; i++) { const y = Y + 6 + i * 6, w = 30 - i * 0.5 + Math.sin(t * 3 + i * 1.7) * 9; g.globalAlpha = 0.5 - i * 0.018; g.fillStyle = css(0xffe88c); g.fillRect(Math.round(mx - w / 2 + Math.sin(t * 2 + i) * 3), y, Math.round(w), 2); } g.globalAlpha = 1;
  if (o.dark) { g.fillStyle = rgba(0x04060e, o.dark); g.fillRect(0, 0, W, H); } g.restore();
}
/** O buraco no céu onde a Lua ficava, com a plaquinha de obra. */
function sign(g: G, t: number, x: number, y: number) {
  x = Math.round(x); y = Math.round(y); g.fillStyle = 'rgba(8,6,28,.55)'; disc(g, x, y, 36); g.fillStyle = css(0x8a8ad0); for (let i = 0; i < 40; i++) if (i % 3) { const a = (i / 40) * 6.283 + t * 0.05; g.fillRect(Math.round(x + Math.cos(a) * 39), Math.round(y + Math.sin(a) * 39), 2, 2); }
  const w = Math.round(Math.sin(t * 1.3) * 1.5), s = cached('placalua', () => { const P = new Pix(76, 50, 38, 25), B4 = [0x2c1626, 0x54282c, 0x86482e, 0xb87440, 0xdca45c, 0xf6d890]; for (let j = -12; j < 13; j++) for (let i = -33; i < 34; i++) { if ((Math.abs(i) > 31 && Math.abs(j) > 10) || (i > 27 + ((j * 7) & 3) && j > 6)) continue; const n = noise(i / 11, (j + 20) / 1.4, 2), e = j === 0; P.px(i, j, e ? B4[1] : j === -12 ? B4[5] : j === 12 || j === -1 ? B4[2] : n > 0.7 ? B4[4] : n < 0.27 ? B4[2] : B4[3]); } for (const [a, b] of [[-29, -9], [29, -9], [-29, 9]]) { P.px(a, b, 0x2c1626, 2, 2); P.px(a, b, 0xdcecf0); } P.outline(C.ink); return P; });
  g.fillStyle = css(0x8c6a58); g.fillRect(x - 24, y - 37, 1, 25 + w); g.fillRect(x + 24, y - 37, 1, 25 + w); spr(g, s, x, y + w); text(g, 'LUA EM', x, y - 9 + w, { al: 'c', f: 'tiny', c: C.ink }); text(g, 'MANUTENÇÃO', x, y + 3 + w, { al: 'c', f: 'tiny', c: C.wineD });
}
/** Neblina rente à água. */
export function mist(g: G, t: number, y: number, c = 0x9ad4c8, a = 0.07) { g.fillStyle = css(c); for (let i = 0; i < 9; i++) { const x = ((i * 137 + t * (5 + (i % 3) * 3)) % (W + 240)) - OF - 120; g.globalAlpha = a; disc(g, x, y + (i % 4) * 5, 70 + (i % 3) * 26, 0.09); disc(g, x + 20, y + (i % 4) * 5 + 2, 44, 0.09); } g.globalAlpha = 1; }
export function disc(g: G, x: number, y: number, r: number, sq = 1) { const R = Math.round(r * sq); for (let i = -R; i <= R; i++) { const s = Math.round(r * Math.sqrt(Math.max(0, 1 - (i / (R + 0.4)) ** 2))); g.fillRect(Math.round(x - s), Math.round(y + i), s * 2, 1); } }
/** Vitória-régia com sombra na água. */
export function pad(g: G, x: number, y: number, r: number, t: number, seed = 0) { const b = Math.round(Math.sin(t * 1.4 + seed) * 1); g.fillStyle = rgba(0x04101c, 0.4); disc(g, x, y + 4, r + 2, 0.34); g.fillStyle = css(0x1c5a4a); disc(g, x, y + b + 2, r, 0.34); g.fillStyle = css(0x35904e); disc(g, x, y + b, r, 0.34); g.fillStyle = css(0x68c04e); disc(g, x - r * 0.15, y + b - 1, r * 0.72, 0.28); g.fillStyle = css(0x35904e); for (let i = 0; i < 5; i++) { const a = i * 1.25 + 0.4; for (let k = 3; k < r * 0.8; k += 1) g.fillRect(Math.round(x + Math.cos(a) * k), Math.round(y + b + Math.sin(a) * k * 0.34), 1, 1); } return b; }
/** Taboas em primeiro plano, com folha comprida e luz numa beirada. */
export function reeds(g: G, t: number, side: number, c = 0x0a1c2a) { const n = 11; for (let i = 0; i < n; i++) { const x = side < 0 ? -V.x - 8 + i * 8 : W - OF * 2 + V.x + 8 - i * 8, h = 156 - i * 10 + ((i * 47) % 34), gust = Math.max(0, Math.sin(t * 0.5 - x * 0.01)) ** 3 * 7, sw = Math.sin(t * 0.9 + i * 0.7) * (3 + (i % 3)) - side * gust, k0 = mix(c, 0x1c5454, 0.5), k1 = mix(c, 0x5ea26c, 0.55); for (let k = 0; k < h; k++) { const q = k / h, X = Math.round(x + sw * q * q - side * q * q * 14), w = q > 0.86 ? 1 : i % 2 ? 3 : 2; g.fillStyle = css(k0); g.fillRect(X, H - k, w, 1); if (w > 1) { g.fillStyle = css(side < 0 ? (q > 0.35 ? k1 : c) : c); g.fillRect(X + w - 1, H - k, 1, 1); } } if (i % 2 === 0) { const X = Math.round(x + sw - side * 14), Y = H - h + 4; for (let j = 0; j < 18; j++) { g.fillStyle = css((j * 5 + i) % 7 < 2 ? 0x54282c : 0x3a1c28); g.fillRect(X - 2, Y + j, 5, 1); g.fillStyle = css((j * 3) % 5 ? 0x86482e : 0xb87440); g.fillRect(X + 1, Y + j, 1, 1); } } } }
export function fireflies(g: G, t: number, n = 30, c = 0xd8ff7a) { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const x = (i * 173 + Math.sin(t * 0.3 + i * 1.3) * 60 + t * 3 * ((i % 3) - 1) + W * 4) % W - OF, y = 120 + ((i * 71) % 200) + Math.sin(t * 0.7 + i) * 18, a = Math.max(0, Math.sin(t * 1.8 + i * 2.1)); g.globalAlpha = a * 0.18; g.fillStyle = css(c); disc(g, x, y, 5); g.globalAlpha = a; g.fillRect(Math.round(x), Math.round(y), 2, 2); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
