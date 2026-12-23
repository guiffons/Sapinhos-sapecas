import { Pix, cached, type Sprite } from './pix.ts';
import { C, R, mix, type Ramp } from './pal.ts';

// Todos os inimigos usam o mesmo toolkit dos sapos. `f` = quadro (0..3), `a` = 1 quando está atacando/avisando.
const eye = (P: Pix, x: number, y: number, r: number, c: number = C.ink, look = 0.4, w = 0xffffff) => {
  P.ell(x, y, r, r, w); P.ell(x + look, y + 0.3, r * 0.55, r * 0.65, c); if (r >= 2) P.px(x + look - r * 0.45, y - r * 0.45, C.white, 0.9, 0.9);
};
const brow = (P: Pix, x: number, y: number, r: number, d: number, c: number) => P.line(x - r, y - r * (d < 0 ? 1.1 : 0.5), x + r, y - r * (d < 0 ? 0.5 : 1.1), c, 1.2);
const fin = (P: Pix, c = 0) => P.outline(mix(C.ink, c, 0.25));
const W4 = [0, 1, 0, -1];

type Draw = (f: number, a: number, s: number) => Pix;
export const MOB_ART: Record<string, Draw> = {
  fly(f, a, s) { // Mosca Zumbidora
    const P = new Pix(30, 28, 15, 20, s), u = f & 1;
    for (const d of [-1, 1]) P.vol([[d * 7, -9 - (u ? 3 : -1), 5, u ? 3 : 2, 1]], R.ghost, { bias: 0.1 });
    P.vol([[0, -5, 5.4, 5, 5]], R.slate); P.vol([[0, -2.4, 4, 3, 5]], R.dark);
    for (const d of [-1, 1]) { P.vol([[d * 3.2, -8, 3, 3.2, 3]], R.red, { bias: 0.04 }); P.px(d * 3.2 - 1, -9.6, C.white); }
    if (a) P.px(-1, -4, C.white, 2.4, 1);
    P.line(-3, -1, -4, 1, C.ink); P.line(3, -1, 4, 1, C.ink); return fin(P, 0x16142a);
  },
  mosq(f, a, s) { // Mosquito Vampiro
    const P = new Pix(34, 30, 15, 22, s), u = f & 1;
    for (const d of [-1, 1]) P.vol([[d * 5 - 2, -14 - (u ? 2 : -2), 3, 5, 1]], R.ghost, { bias: 0.12 });
    P.vol([[-4, -5, 4.4, 3 + a, 3], [-0.5, -8, 3, 3, 3], [3.4, -9, 3, 3, 3]], a ? R.red : R.flesh); P.px(-6, -6, 0x5a1838, 1, 3); P.px(-3.5, -6.5, 0x5a1838, 1, 4);
    eye(P, 4, -10, 2, 0xb01020); P.line(6, -8, 13, -5 + a, C.ink); P.px(12, -5 + a, 0xff4040);
    for (const x of [-3, 0, 2]) P.line(x, -4, x + W4[f], 1, C.ink); return fin(P, 0x3a0c28);
  },
  zombie(f, a, s) { // Sapo-Zumbi
    const P = new Pix(34, 32, 17, 26, s), h = f === 1 ? 3 : 0, q = f === 0 ? 1 : 0;
    for (const d of [-1, 1]) { P.vol([[d * 8, -3 - h, 4, 3.6, 4]], R.jade, { bias: -0.2 }); P.vol([[d * 9, -0.4 - h * 0.4, 3.6, 1.5, 2]], R.jade, { bias: -0.1 }); }
    P.vol([[0, -7 + q - h, 9 + q, 7 - q, 7], [0, -11 + q - h, 8.6, 5.6, 7, 1], [-5, -15 + q - h, 3.6, 3.6, 3, 3], [5, -15 + q - h, 3.6, 3.6, 3, 3]], R.jade, { bias: -0.1 });
    P.ell(-5, -15 + q - h, 2.8, 2.8, 0xf0f0b0); P.px(-5, -15 + q - h, 0xc02030, 1.6, 1.6); P.ell(5, -15 + q - h, 2.8, 2.8, 0xf0f0b0); P.line(3, -17 + q - h, 7, -13 + q - h, C.ink); P.line(7, -17 + q - h, 3, -13 + q - h, C.ink);
    P.ell(0, -9 + q - h, 6, a ? 3.6 : 1.8, 0x3a1030); for (const x of [-4, -1, 2]) P.px(x, -10.4 + q - h, 0xf4ecc8, 1.4, 1.4);
    P.px(2, -7 + q - h, 0xa8f040, 1.4, 3 + W4[f]); P.vol([[-4, -4 - h, 2, 1.6, 1]], R.flesh, { only: true }); return fin(P, 0x0c2a34);
  },
  spit(f, a, s) { // Rã Cuspidora
    const P = new Pix(34, 32, 17, 26, s), t = a ? 2.4 : f === 1 ? 0.6 : 0;
    for (const d of [-1, 1]) P.vol([[d * 8, -2.4, 3.8, 3.2, 3]], R.pink, { bias: -0.1 });
    P.vol([[0, -7, 8, 7, 7], [0, -11, 7.6, 5, 6, 1], [-4.6, -15, 3.4, 3.4, 3, 3], [4.6, -15, 3.4, 3.4, 3, 3]], R.pink);
    for (const d of [-1, 1]) P.vol([[d * (6.4 + t * 0.5), -8, 3 + t, 3 + t, 4, 3]], R.purple, { bias: 0.08 });
    for (const d of [-1, 1]) { eye(P, d * 4.6, -15, 2.7); if (a) brow(P, d * 4.6, -15, 2.7, d, R.pink[1]); }
    P.ell(0.6, -9, a ? 2.6 : 1.4, a ? 2.4 : 1.2, 0x4a1040); P.px(-1, -18, R.pink[1], 2, 1); return fin(P, 0x4a1448);
  },
  bull(f, a, s) { // Touro-Sapo
    const P = new Pix(44, 36, 22, 29, s), h = f === 1 ? 2 : 0;
    for (const d of [-1, 1]) { P.vol([[d * 10, -4 - h, 5, 4.4, 4]], R.red, { bias: -0.14 }); P.vol([[d * 11, -0.4, 4, 1.6, 2]], R.brown, { bias: -0.1 }); }
    P.vol([[0, -8 - h, 11.4, 8, 8], [0, -13 - h, 10, 6, 7, 1], [-6, -17 - h, 3.4, 3, 3, 3], [6, -17 - h, 3.4, 3, 3, 3]], R.red, { bias: a ? 0.12 : -0.02 });
    P.vol([[0, -6 - h, 7, 4.4, 9]], R.bone, { bias: -0.02 });
    for (const d of [-1, 1]) { P.poly([[d * 8, -17 - h], [d * 15, -19 - h], [d * 17, -26 - h], [d * 12.4, -22 - h], [d * 7, -20 - h]], (_x, y) => (y < -22 - h ? R.bone[5] : R.bone[3])); eye(P, d * 5.6, -16.6 - h, 2.4); brow(P, d * 5.6, -16.4 - h, 2.8, d, R.red[1]); P.px(d * 2 - 0.5, -8.6 - h, C.ink, 1.4, 1.4); }
    P.ell(0, -5.4 - h, 2, 1.8, R.gold[3]); P.ell(0, -5.8 - h, 1, 0.9, R.bone[2]);
    if (a) for (const d of [-1, 1]) P.vol([[d * (6 + f * 2), -7, 2.4, 1.6, 1]], R.white); return fin(P, 0x3a0c28);
  },
  slime(f, a, s) { return slime(f, a, s, 1); },
  mini(f, a, s) { return slime(f, a, s, 0.62); },
  bomb(f, a, s) { // Sapo-Bomba
    const P = new Pix(32, 36, 16, 28, s), h = f === 1 ? 2 : 0, r = a && f & 1 ? R.red : R.dark;
    for (const d of [-1, 1]) P.vol([[d * 5, -0.8, 3.4, 1.6, 2]], R.orange);
    P.vol([[0, -9 - h, 9 + a, 8.6 + a, 8]], r, { bias: 0.06 }); P.ell(-3.6, -13.4 - h, 1.8, 1.3, mix(r[5], 0xffffff, 0.5));
    P.px(-2, -20 - h, R.stone[3], 4.4, 2.6); P.line(0, -20 - h, 3, -23 - h, R.bone[3]); P.ell(4 + W4[f] * 0.5, -24 - h, 2 + (f & 1), 2, C.orange); P.ell(4, -24 - h, 1, 1, 0xfff08c);
    for (const d of [-1, 1]) { eye(P, d * 3.6 + 0.6, -10 - h, 2.6); brow(P, d * 3.6 + 0.6, -10 - h, 2.8, d, r[1]); } P.px(-2.4, -5.6 - h, C.white, 5.6, 1.6); P.px(-0.6, -5.6 - h, C.ink, 0.8, 1.6); P.px(1.4, -5.6 - h, C.ink, 0.8, 1.6); return fin(P);
  },
  plant(f, a, s) { // Planta Carnívora
    const P = new Pix(40, 42, 20, 35, s), w = W4[f];
    for (const d of [-1, 1]) P.vol([[d * 8, -2, 7, 2.6, 2], [d * 5, -4, 4, 2.4, 2]], R.green, { bias: d < 0 ? 0.04 : -0.08 });
    P.line(0, -2, w * 0.6, -12, R.green[2], 3); P.line(-1, -2, w * 0.6 - 1, -12, R.green[3]);
    const y = -19; P.vol([[w, y, 10, 8.4, 8]], R.red, { bias: 0.02 });
    for (const [x, z] of [[-6, -4], [5, -5], [0, -7], [-7, 1]]) P.vol([[w + x, y + z, 1.8, 1.4, 1]], R.pink, { only: true });
    const o = a ? 5 : 2.6; P.ell(w, y + 2.6, 8, o, 0x4a0c28); P.ell(w, y + 3 + o * 0.4, 5, o * 0.45, 0xf47c90);
    for (let i = -3; i <= 3; i++) { P.poly([[w + i * 2.2 - 1, y + 2.6 - o * 0.9], [w + i * 2.2 + 1, y + 2.6 - o * 0.9], [w + i * 2.2, y + 4.4 - o * 0.6]], 0xffffec); if (a) P.poly([[w + i * 2 - 1, y + 7], [w + i * 2 + 1, y + 7], [w + i * 2, y + 5]], 0xffffec); }
    return fin(P, 0x12363c);
  },
  snake(f, a, s) { // Cobrinha do Canal
    const P = new Pix(44, 30, 20, 23, s);
    for (let i = 7; i >= 0; i--) { const x = 8 - i * 3.2, y = -4 + Math.sin(i * 1.05 + f * 1.57) * 2.4, r = i > 5 ? 2 : 3.4; P.vol([[x, y, r, r * 0.9, 3, -i * 0.3]], i % 2 ? R.gold : R.teal, { bias: -0.04 }); }
    P.vol([[9, -7, 5.4, 4.2, 5]], R.teal); eye(P, 8, -9.4, 2, C.ink); eye(P, 12, -9.2, 1.8, C.ink); if (f & 1 || a) { P.line(14, -5.6, 19, -5.6, 0xf04060); P.px(19, -7, 0xf04060); P.px(19, -4.4, 0xf04060); }
    return fin(P, 0x0c2a40);
  },
  ghost(f, a, s) { // Fantasminha
    const P = new Pix(32, 38, 16, 30, s), w = W4[f];
    P.vol([[0, -15, 9, 9, 8], [0, -9, 9, 7, 7]], R.ghost, { bias: 0.04 }); for (let i = -2; i <= 2; i++) P.vol([[i * 3.8 + w * 0.6, -3 + ((i + f) & 1 ? 1.4 : -0.4), 2.2, 3, 3]], R.ghost, { bias: -0.08 });
    for (const d of [-1, 1]) { P.ell(d * 3.6 + 0.6, -16, 2.1, a ? 3.2 : 2.6, 0x1c2c50); P.px(d * 3.6, -18, C.white); P.px(d * 6 - 0.6, -12, 0xff9ab8, 2, 1.2); } P.ell(0.6, -10.6, a ? 3 : 1.4, a ? 3 : 1.2, 0x1c2c50);
    return fin(P, 0x4a7c9c);
  },
  spider(f, a, s) { // Aranha Peludinha
    const P = new Pix(44, 30, 22, 23, s);
    for (const d of [-1, 1]) for (let i = 0; i < 4; i++) { const k = (i + f) & 1 ? 2 : 0, x = 9 + i * 1.4, y = -14 + i * 3.6 - k; P.line(d * 4, -8, d * x, y, R.purple[1], 1.4); P.line(d * x, y, d * (x + 4 - i), 0 - (k ? 1.6 : 0) - (3 - i) * 1.4, R.purple[2], 1.2); }
    P.vol([[0, -8, 7.6, 6.6, 7]], R.purple, { dither: 1.2, bias: -0.06 }); P.vol([[0, -13, 5, 3, 4]], R.purple, { dither: 1.2, bias: 0.05 });
    for (const [x, y, r] of [[-3, -9, 2.4], [3.2, -9, 2.4], [-1.4, -12.6, 1.4], [1.8, -12.6, 1.4], [-5.4, -12, 1], [5.6, -12, 1]]) { P.ell(x, y, r, r, a ? 0xff5a6a : 0xf4f8ff); P.ell(x + 0.4, y + 0.3, r * 0.5, r * 0.5, C.ink); }
    P.px(-1.6, -4.6, C.white, 1, 1.8); P.px(1.2, -4.6, C.white, 1, 1.8); return fin(P, 0x261442);
  },
  snail(f, a, s) { // Caracol Blindado
    const P = new Pix(42, 36, 21, 29, s), w = W4[f] * 0.6;
    P.vol([[-1 + w, -2.4, 13, 3, 4], [9 + w, -5, 4.4, 4.4, 4]], R.teal);
    P.vol([[-3, -11, 10, 9.4, 9]], R.orange, { bias: a ? 0.12 : -0.02 }); P.ell(-3, -10.4, 6, 5.6, R.orange[1], true); P.vol([[-3, -10.4, 5, 4.6, 5]], R.gold); P.ell(-3, -10.2, 2.4, 2.2, R.orange[1]); P.ell(-3, -10.4, 1.2, 1.2, R.gold[4]);
    if (!a) for (const x of [8, 12]) { P.line(x + w, -8, x + 1 + w, -13, R.teal[3], 1.2); eye(P, x + 1 + w, -14, 2); } else { P.line(7, -8, 12, -8, C.ink); }
    P.px(10 + w, -4, 0x12505a, 3, 0.9); return fin(P, 0x4a1428);
  },
  rat(f, a, s) { // Ratazana do Esgoto
    const P = new Pix(44, 32, 21, 25, s), h = f === 1 ? 1.6 : 0;
    P.line(-9, -4, -15, -6 - W4[f], R.flesh[3], 1.4); P.line(-15, -6 - W4[f], -19, -3, R.flesh[3], 1.2);
    P.vol([[-3, -6 - h, 8, 6, 6], [5, -8 - h, 6, 5, 5, 2]], R.slate, { bias: -0.08 }); for (const x of [-6, -1, 5]) P.px(x + (f & 1), -0.6, R.flesh[3], 2.6, 1.4);
    for (const x of [2, 7]) { P.vol([[x, -14 - h, 3, 3, 2]], R.slate); P.ell(x, -13.8 - h, 1.7, 1.8, R.flesh[4]); }
    eye(P, 5, -9.4 - h, 1.7, 0xc01020, 0.4, 0xfff0a0); eye(P, 9, -9.4 - h, 1.5, 0xc01020, 0.4, 0xfff0a0); P.ell(11.6, -6.6 - h, 1.3, 1.1, R.flesh[3]); P.px(8.6, -4.6 - h, C.white, 1.8, 1.8 + a);
    P.vol([[-6, -13 - h, 4.6, 2.8, 2]], R.stone); P.px(-7, -14 - h, R.stone[1], 3, 0.8); return fin(P, 0x161628);
  },
  bat(f, a, s) { // Morcego de Caverna
    const P = new Pix(42, 32, 21, 26, s), u = [-5, -1, 4, 0][f];
    for (const d of [-1, 1]) P.poly([[d * 3, -14], [d * 11, -17 + u], [d * 18, -13 + u], [d * 15, -9 + u], [d * 12, -11 + u], [d * 9, -7 + u * 0.6], [d * 6, -9], [d * 3, -7]], (x, y) => (y < -13 + u * 0.6 ? R.blue[1] : Math.abs(x) > 10 ? R.blue[0] : R.navy[1]));
    P.vol([[0, -10, 5.6, 5.4, 5]], R.blue, { bias: -0.08 }); for (const d of [-1, 1]) { P.poly([[d * 1.6, -13], [d * 5, -19], [d * 5, -12]], R.blue[2]); P.ell(d * 2.4, -11, 1.8, 1.9, a ? 0xff5060 : 0x9affea); P.px(d * 2.4 - 0.4, -11, C.ink, 1, 1); }
    P.px(-1.6, -7.4, C.white, 1, 1.6); P.px(1, -7.4, C.white, 1, 1.6); return fin(P, 0x1a2458);
  },
  totem(f, a, s) { // Totem Dedo-Duro
    const P = new Pix(32, 48, 16, 41, s), rr = R.stone;
    for (let i = 0; i < 3; i++) { const y = -1 - i * 11, wd = 9 - i * 0.6; P.vol([[0, y - 5, wd * 1.25, 7.4, 6]], i === 1 ? R.jade : rr, { dither: 0.7 }); P.px(-wd, y, rr[1], wd * 2, 1.2); }
    for (let i = 0; i < 3; i++) { const y = -6 - i * 11, on = a && i === 2 - (f % 3); const c = on || a ? 0xff5030 : 0xffc83c; for (const d of [-1, 1]) { P.px(d * 4 - 1.4, y - 2, 0x1c1e30, 3.4, 2.6); P.px(d * 4 - 0.4, y - 1.6, c, 1.8, 1.8); } P.px(-3, y + 1.6, 0x1c1e30, 6.4, 1.6); if (i === 1) for (const x of [-2.4, 0, 2]) P.px(x, y + 1.6, R.bone[4], 1, 1); }
    for (const d of [-1, 1]) P.poly([[d * 7, -27], [d * 13, -32], [d * 8, -23]], R.gold[3]); P.vol([[2, -34.6, 6, 1.6, 2]], R.green); return fin(P, 0x1c1e30);
  },
  skull(f, a, s) { // Caveirinha Flamejante
    const P = new Pix(32, 38, 16, 30, s);
    for (const [x, h] of [[-5, 6], [-1.6, 10], [2, 8], [5.4, 5]]) P.vol([[x + W4[(f + x * 3) & 3] * 0.8, -16 - h * 0.5, 2.6, h * 0.75, 2]], R.orange, { bias: 0.1 });
    P.vol([[0, -13, 8, 7, 7], [0, -7, 5, 4, 5, 2]], R.bone); for (const d of [-1, 1]) { P.ell(d * 3.4, -12, 2.4, 2.6, 0x3a0c1c); P.ell(d * 3.4, -12, 1.1 + a * 0.6, 1.2 + a * 0.6, 0xff7a1c); }
    P.px(-0.6, -9.4, 0x3a0c1c, 1.4, 1.6); for (const x of [-3, -1, 1, 3]) P.px(x - 0.3, -6, 0x7c6a64, 0.7, 2.6); return fin(P, 0x4a1428);
  },
  tad(f, a, s) { // Girino (aliado e do chefe)
    const P = new Pix(26, 18, 14, 11, s), w = W4[f]; void a;
    P.vol([[-6, -1 + w * 0.7, 3, 1.4, 1], [-9, -1 - w, 2.4, 1.2, 1]], R.teal, { bias: 0.1 }); P.vol([[0, -1, 4.8, 4, 4]], R.teal, { bias: 0.06 }); eye(P, 1.8, -2.2, 1.8); return fin(P, 0x0c2a40);
  },
  mush(f, a, s) { // Cogumelo de estimação
    const P = new Pix(24, 26, 12, 21, s), q = f & 1 ? 0.8 : 0; P.vol([[0, -4, 4, 4.6, 4]], R.cream); P.vol([[0, -10 + q, 8 + q, 5, 5]], R.purple, { bias: 0.06 });
    for (const [x, y] of [[-4, -11], [1, -13], [4.6, -9.6]]) P.ell(x, y + q, 1.4, 1.1, 0xffe8ff); P.px(-2, -4.6, C.ink, 1, 1.8); P.px(1.6, -4.6, C.ink, 1, 1.8); if (a) P.ell(0.3, -2, 1, 1, C.ink); return fin(P, 0x261442);
  },
};
function slime(f: number, a: number, s: number, k: number): Pix {
  const P = new Pix(40 * k + 4, 34 * k + 4, 20 * k + 2, 27 * k + 2, s), q = W4[f] * 1.2 * k;
  P.vol([[0, -8 * k + q * 0.5, 12 * k + q, 9 * k - q, 9], [0, -3 * k, 14 * k + q, 4 * k, 6]], R.lime, { bias: -0.06 });
  P.ell(-5 * k, -12 * k + q, 2.6 * k, 1.8 * k, 0xfcffe0); P.ell(5 * k, -4 * k, 1.6 * k, 1.2 * k, R.lime[4]); P.ell(-7 * k, -3 * k, 1.2 * k, 1 * k, R.lime[4]);
  for (const d of [-1, 1]) { eye(P, d * 4 * k + 1, -8 * k + q * 0.6, 2.4 * (0.6 + k * 0.4)); if (a) brow(P, d * 4 * k + 1, -8 * k + q * 0.6, 2.4, d, R.lime[1]); }
  P.line(-1.4, -3.6 * k + q * 0.5, 2.6, -3.6 * k + q * 0.5, R.lime[0]); return fin(P, 0x1c4a3a);
}
export const mob = (k: string, f = 0, a = 0, s = 1): Sprite => cached(`mob${k}|${f & 3}|${a}|${s}`, () => MOB_ART[k](f & 3, a, s));

// ---------------------------------------------------------------- CHEFES
const rampShift = (r: Ramp, c: number, t: number): Ramp => r.map((v) => mix(v, c, t));
export const BOSS_ART: Record<string, Draw> = {
  B0(f, a, s) { // Rei Sapo-Boi. a: 0 normal, 1 boca aberta, 2 no ar
    const P = new Pix(112, 100, 56, 84, s), b = W4[f], up = a === 2 ? 8 : 0, G = R.jade;
    for (const d of [-1, 1]) {
      P.vol([[d * 30, -12 + up * 0.4, 15, 13 + up * 0.4, 13]], G, { bias: -0.1 }); P.vol([[d * 33, -2 + up, 13, 4, 6]], G, { bias: 0.02 });
      for (const k of [-5, 0, 5]) P.ell(d * 34 + k, 0 + up, 1.4, 1.2, R.bone[4]);
    }
    P.vol([[0, -25 - b * 0.5, 33 + b, 25, 24], [0, -42 - b, 29, 18, 22, 3], [-17, -58 - b, 11, 10.4, 10, 12], [17, -58 - b, 11, 10.4, 10, 12]], (x, y) => (((x / 23) ** 2 + ((y + 16) / 16) ** 2) < 1 ? R.cream : G), { bias: 0.01 });
    for (const [x, y, r] of [[-26, -38, 4], [-29, -30, 2.6], [26, -42, 3.6], [28, -26, 3], [0, -58, 3.4], [-8, -56, 2]]) P.vol([[x, y - b, r, r * 0.8, 2]], R.teal, { only: true });
    for (const d of [-1, 1]) {
      P.ell(d * 17, -59 - b, 8, 8, 0xfff8e0); P.ell(d * 16 + 1, -58 - b, 3.8, 5, a ? 0xc01828 : 0x2a1020); P.px(d * 16 - 2, -62 - b, C.white, 2.4, 2.4);
      P.poly([[d * 8, -58 - b], [d * 8, -68 - b], [d * 27, -70 - b], [d * 27, -64 - b]], G[2], true);
    }
    const o = a === 1 ? 10 : 0;
    if (o) { P.ell(0, -36 - b, 21, o, 0x3a0c28); P.ell(0, -30 - b, 13, 4.4, 0xf47c90); for (const x of [-12, 12]) P.poly([[x - 3, -45 - b], [x + 3, -45 - b], [x, -38 - b]], C.white); }
    else { for (let x = -22; x <= 22; x += 0.5) P.px(x, -36 - b - (Math.abs(x) / 22) ** 3 * -5, G[0], 1, 1.6); for (const x of [-15, 14]) P.poly([[x - 2.4, -36 - b], [x + 2.4, -36 - b], [x, -42 - b]], C.white); }
    P.px(-4, -46 - b, G[1], 2, 1.6); P.px(3, -46 - b, G[1], 2, 1.6);
    for (const d of [-1, 1]) { P.vol([[d * 17, -9 + up, 6, 10, 7, 8]], G, { bias: 0.04 }); P.vol([[d * 18, -0.6 + up, 8.4, 3.4, 5, 8]], G, { bias: 0.12 }); }
    // coroa e manto
    const cy = -66 - b; P.poly([[-13, cy], [-16, cy - 14], [-8, cy - 7], [0, cy - 18], [8, cy - 7], [16, cy - 14], [13, cy]], (x, y) => (y > cy - 3 ? R.gold[1] : x < -4 ? R.gold[4] : x < 6 ? R.gold[3] : R.gold[2]));
    P.ell(0, cy - 5, 2.6, 2.6, 0xe02838); P.px(-1, cy - 6.6, 0xffa0a0); P.ell(-9, cy - 4, 1.6, 1.6, 0x40c0ff); P.ell(9, cy - 4, 1.6, 1.6, 0x40c0ff);
    for (const [x, y] of [[-16, cy - 14], [0, cy - 18], [16, cy - 14]]) P.ell(x, y, 2, 2, R.gold[5]);
    return fin(P, 0x0c2a34).outline(C.ink);
  },
  B1(f, a, s) { // Rainha Vespeiro
    const P = new Pix(116, 104, 58, 84, s), u = f & 1;
    for (const d of [-1, 1]) { P.vol([[d * 32, -56 - (u ? 8 : -2), 21, u ? 9 : 7, 3], [d * 27, -40 - (u ? 3 : -4), 15, 6, 3]], R.ghost, { bias: 0.06 }); P.line(d * 10, -44, d * 48, -58 - (u ? 9 : -2), R.ghost[1]); P.line(d * 10, -42, d * 40, -50 - (u ? 6 : -2), R.ghost[2]); }
    P.vol([[0, -18, 17, 18, 16], [0, -6, 9, 10, 9]], (_x, y) => (Math.floor((y + 40) / 6) & 1 ? R.dark : R.gold)); P.poly([[-3, 1], [3, 1], [0, 13 + a * 3]], R.bone[4]);
    P.vol([[0, -38, 12, 10, 11, 4]], R.orange); P.vol([[-9, -37, 7, 5, 6, 8], [9, -37, 7, 5, 6, 8], [0, -34, 8, 5, 6, 8]], R.cream, { dither: 1 });
    for (const d of [-1, 1]) { P.line(d * 10, -34, d * 20, -26, R.dark[2], 2.4); P.line(d * 20, -26, d * 17 + a * d * 4, -16, R.dark[2], 2); }
    P.vol([[0, -54, 15, 13, 12, 6]], R.gold);
    for (const d of [-1, 1]) { P.vol([[d * 9, -54, 7, 8.4, 5, 14]], a ? R.red : R.purple); P.ell(d * 9 - 2.4, -58, 2, 2, C.white); P.line(d * 3, -50, d * 14, -62, R.gold[1], 1.6); P.line(d * 5, -65, d * 13, -76, R.dark[2], 1.6); P.ell(d * 13, -77, 2.4, 2.4, R.gold[4]); }
    P.ell(0, -45, a ? 5 : 3.4, a ? 3.6 : 1.4, 0x5a1028); P.px(-3, -46, C.white, 1.6, 2.4); P.px(2, -46, C.white, 1.6, 2.4);
    P.poly([[-8, -65], [-10, -74], [-4, -69], [0, -77], [4, -69], [10, -74], [8, -65]], (x) => (x < 0 ? 0xffe8f8 : 0xf8a0d0)); P.ell(0, -68, 1.8, 1.8, 0xe02878);
    return fin(P, 0x4a2418).outline(C.ink);
  },
  B2(f, a, s) { // Leviatã: cabeça
    const P = new Pix(84, 76, 42, 52, s), b = W4[f];
    for (const d of [-1, 1]) { P.poly([[d * 18, -26], [d * 36, -40 + b * 2], [d * 32, -24 + b], [d * 38, -14 - b], [d * 20, -8]], (x, y) => ((Math.floor((Math.abs(x) + y) / 4) & 1) ? 0xf46a90 : 0xc83a70)); }
    P.vol([[0, -18, 23, 18, 18], [0, -6, 18, 13, 16, 3], [-12, -32, 8, 8, 8, 10], [12, -32, 8, 8, 8, 10]], R.blue, { bias: 0.02 });
    P.vol([[0, 0, 14, 7, 12, 10]], R.white, { bias: -0.06 });
    for (const [x, y] of [[-15, -14], [15, -16], [0, -30], [-6, -24], [8, -25]]) P.vol([[x, y, 2.6, 2, 2]], R.teal, { only: true });
    for (const d of [-1, 1]) { P.ell(d * 12, -32, 6, 6, 0xf4ffb0); P.ell(d * 12 + 0.4, -31.6, 1.9, 5, a ? 0xd01030 : 0x0c2040); P.px(d * 12 - 3, -35, C.white, 2, 2); P.line(d * 5, -34, d * 19, -41, R.blue[1], 2.6); P.px(d * 4 - 0.6, -13, R.blue[0], 2, 1.6); }
    const o = a ? 9 : 2.4; P.ell(0, -3, 15, o, 0x2c0c30); if (a) P.ell(0, 1, 9, 4, 0xf47c90);
    for (let i = -3; i <= 3; i++) P.poly([[i * 4 - 1.6, -3 - o * 0.85], [i * 4 + 1.6, -3 - o * 0.85], [i * 4, -3 - o * 0.85 + 5]], C.white);
    P.poly([[-4, -38], [0, -51 + b], [4, -38]], 0xf46a90); return fin(P, 0x1a2458).outline(C.ink);
  },
  B2s(f, a, s) { // Leviatã: anel do corpo (a = índice da cor)
    const P = new Pix(52, 52, 26, 34, s), r = a > 1 ? 13 : a ? 16 : 18; P.poly([[-5, -r - 6], [0, -r - 16 + W4[f]], [5, -r - 6]], 0xf46a90);
    P.vol([[0, -10, r, r * 0.92, r]], a % 2 ? R.blue : R.navy); P.ell(0, -10, r * 0.6, r * 0.5, R.blue[a % 2 ? 4 : 3], true); P.ell(0, -8.6, r * 0.6, r * 0.5, R.blue[a % 2 ? 3 : 2], true); return fin(P, 0x1a2458);
  },
  B3(f, a, s) { // Golem de Jade: a = 1 braços erguidos, 2 = laser
    const P = new Pix(128, 112, 64, 96, s), b = W4[f] * 0.8, S = R.stone, J = R.jade, arm = a === 1 ? -26 : 0;
    for (const d of [-1, 1]) { P.vol([[d * 16, -8, 11, 10, 9]], S, { dither: 0.8, bias: -0.06 }); P.px(d * 16 - 11, -2, S[1], 23, 3); }
    P.vol([[0, -40 + b, 33, 26, 22], [0, -24 + b, 24, 14, 18]], S, { dither: 0.8 });
    for (const [x0, y0, x1, y1] of [[-24, -50, -14, -38], [-14, -38, -20, -26], [22, -52, 14, -44], [14, -44, 24, -30]]) P.line(x0, y0 + b, x1, y1 + b, 0x5af0a0, 1.6);
    P.vol([[0, -34 + b, 11, 11, 8, 24]], J, { bias: 0.1 }); P.ell(0, -34 + b, 6, 6, a ? 0xfffbc0 : 0xb8ffcc); P.ell(-2, -36 + b, 2, 2, C.white);
    for (const d of [-1, 1]) { P.vol([[d * 37, -52 + b, 13, 12, 12]], J, { dither: 0.6 }); P.vol([[d * 45, -34 + b + arm, 8, 13, 8]], S, { dither: 0.8, bias: -0.05 }); P.vol([[d * 46, -16 + b + arm * 1.6, 14, 13, 12, 4]], S, { dither: 0.8 }); for (const k of [-6, 0, 6]) P.px(d * 46 + k - 0.6, -10 + b + arm * 1.6, S[1], 1.4, 6); P.vol([[d * 37, -63 + b, 8, 3, 3]], R.green); }
    P.vol([[0, -68 + b, 19, 14, 14, 4]], S, { dither: 0.7, bias: 0.04 }); P.px(-19, -72 + b, J[1], 38, 3);
    for (const d of [-1, 1]) { P.px(d * 9 - 5, -69 + b, 0x101424, 10.4, 6.4); P.px(d * 9 - 3, -68 + b, a === 2 ? 0xff5030 : 0x5affa0, 6, 4); P.px(d * 9 - 2, -67.4 + b, C.white, 2, 1.6); }
    P.px(-9, -59 + b, 0x101424, 18.4, 3.6); for (const x of [-6, -1, 4]) P.px(x, -59 + b, S[4], 2.6, 2);
    P.vol([[-6, -82 + b, 12, 4, 4], [8, -81 + b, 9, 3.4, 4]], R.green); P.line(4, -84 + b, 5, -91 + b, R.green[2], 1.4); P.ell(5, -92 + b, 3, 2.6, C.pink); P.ell(5, -92 + b, 1, 1, C.yellow);
    return fin(P, 0x1c1e30).outline(C.ink);
  },
  B4(f, a, s) { // O Grande Ancião. a: 0 sonolento, 1 bravo, 2 chorando, 3 feliz
    const P = new Pix(140, 124, 70, 104, s), b = W4[f] * 0.8, G = a === 1 ? rampShift(R.purple, 0xc02040, 0.35) : R.purple, D = R.dark;
    for (const d of [-1, 1]) { P.vol([[d * 40, -14, 20, 16, 16]], G, { bias: -0.14 }); P.vol([[d * 44, -2, 17, 5, 7]], G, { bias: -0.03 }); for (const k of [-7, 0, 7]) P.ell(d * 45 + k, 0, 1.8, 1.6, R.bone[3]); }
    P.vol([[0, -30 + b, 43, 30, 30], [0, -52 + b, 38, 22, 27, 4], [-22, -72 + b, 14, 13, 13, 16], [22, -72 + b, 14, 13, 13, 16]], (x, y) => (((x / 30) ** 2 + ((y + 20) / 20) ** 2) < 1 ? R.slate : G));
    for (const [x, y, r] of [[-34, -46, 5], [-38, -34, 3.4], [34, -50, 4.6], [37, -36, 3.6], [-10, -70, 3], [8, -72, 4], [0, -64, 2.4]]) { P.vol([[x, y + b, r, r * 0.8, 2]], D, { only: true, bias: 0.05 }); P.px(x - 1, y + b - 1, 0x8ae8ff, 1.6, 1.6); }
    for (const d of [-1, 1]) {
      const ex = d * 22, ey = -73 + b; P.ell(ex, ey, 10, 10, 0xfff4d0);
      if (a === 3) { P.ell(ex, ey, 10.4, 10.4, G[3]); P.line(ex - 7, ey + 3, ex, ey - 4, C.ink, 2.4); P.line(ex, ey - 4, ex + 7, ey + 3, C.ink, 2.4); continue; }
      P.ell(ex + 0.6, ey + 1, 5.4, 6, a === 1 ? 0xe02030 : 0x30206a); P.ell(ex + 0.6, ey + 1, 2.8, 4, 0x100820); P.px(ex - 4, ey - 4, C.white, 3, 3); P.px(ex + 2, ey + 4, 0xb0c8ff, 1.6, 1.6);
      if (a === 0) { P.poly([[ex - 14, ey - 14], [ex + 14, ey - 14], [ex + 14, ey + (d < 0 ? -1 : 1)], [ex - 14, ey + (d < 0 ? 1 : -1)]], G[2], true); P.line(ex - 9, ey + (d < 0 ? 1 : -1), ex + 9, ey + (d < 0 ? -1 : 1), G[0], 1.4); P.ell(ex, ey + 11, 7, 2, G[1], true); }
      if (a === 1) P.poly([[ex - 14, ey - 14], [ex + 14, ey - 14], [ex + 14, ey + (d < 0 ? 0 : -7)], [ex - 14, ey + (d < 0 ? -7 : 0)]], G[1], true);
      if (a === 2) { P.poly([[ex - 14, ey - 14], [ex + 14, ey - 14], [ex + 14, ey + (d < 0 ? -7 : -1)], [ex - 14, ey + (d < 0 ? -1 : -7)]], G[2], true); P.vol([[ex + d * 4, ey + 13 + f * 2, 3, 5, 2]], R.blue, { bias: 0.15 }); }
    }
    const my = -46 + b;
    if (a === 1) { P.ell(0, my, 24, 11, 0x240c30); P.ell(0, my + 6, 15, 5, 0xe04878); for (const x of [-17, -10, 10, 17]) P.poly([[x - 3, my - 9], [x + 3, my - 9], [x, my - 1]], R.bone[4]); }
    else if (a === 2) { for (let x = -18; x <= 18; x += 0.5) P.px(x, my + (Math.abs(x) / 18) ** 2 * 6 + Math.sin(x + f * 2) * 0.8, G[0], 1, 2.4); }
    else for (let x = -24; x <= 24; x += 0.5) P.px(x, my + 2 - (Math.abs(x) / 24) ** 3 * (a === 3 ? 9 : 4), G[0], 1, 2);
    // barbona de musgo e touca de dormir
    P.vol([[-18, -34 + b, 7, 6, 4, 26], [18, -34 + b, 7, 6, 4, 26], [-8, -30 + b, 8, 8, 4, 28], [8, -30 + b, 8, 8, 4, 28], [0, -24 + b, 7, 10, 4, 28]], R.ghost, { bias: -0.08 });
    for (const d of [-1, 1]) { P.vol([[d * 26, -10, 8, 12, 8, 14]], G, { bias: 0.02 }); P.vol([[d * 28, -1, 11, 4.4, 6, 14]], G, { bias: 0.1 }); }
    P.poly([[-17, -78 + b], [-10, -92 + b], [6, -100 + b], [24, -94 + b], [36, -84 + b], [34, -80 + b], [20, -86 + b], [16, -78 + b]], (x, y) => (Math.floor((x - y * 0.6) / 6) & 1 ? 0x3c5ac0 : 0x6c8cf0)); P.vol([[0, -78 + b, 20, 4, 6]], R.white); P.vol([[36, -80 + b, 5, 5, 5]], R.white);
    return fin(P, 0x261442).outline(C.ink);
  },
};
export const boss = (k: string, f = 0, a = 0, s = 1): Sprite => cached(`boss${k}|${f & 3}|${a}|${s}`, () => BOSS_ART[k](f & 3, a, s));
