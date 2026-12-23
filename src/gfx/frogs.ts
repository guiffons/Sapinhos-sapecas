import { Pix, cached, type Part, type Sprite } from './pix.ts';
import { C, R, mix, type Ramp } from './pal.ts';

export interface Pose {
  /** -2 esticado … 3 amassado */ sq?: number;
  /** 0 fechada, 1 falando, 2 escancarada */ mouth?: number;
  blink?: number;
  /** de costas (mirando pra cima) */ back?: boolean;
  /** 0 parado, 1 no ar, 2 agachado */ legs?: number;
  throat?: number;
  /** olhos: 0 normal, 1 bravo, 2 feliz, 3 morto, 4 assustado */ eyes?: number;
}
export interface Look { skin: Ramp; belly: Ramp; bw: number; bh: number; eye: number; spots: number; sc: Ramp; iris: number; acc?: string; brow?: number }

export const LOOKS: Look[] = [
  { skin: R.green, belly: R.cream, bw: 1, bh: 1, eye: 1, spots: 1, sc: R.teal, iris: C.ink, acc: 'sprout' },
  { skin: R.blue, belly: R.white, bw: 0.93, bh: 1.02, eye: 1.08, spots: 2, sc: R.white, iris: 0x14243c, acc: 'cap' },
  { skin: R.brown, belly: R.bone, bw: 1.24, bh: 1.08, eye: 0.88, spots: 3, sc: R.mud, iris: C.ink, acc: 'horns', brow: 1 },
  { skin: R.navy, belly: R.red, bw: 0.86, bh: 0.98, eye: 1, spots: 4, sc: R.dark, iris: C.ink, acc: 'band' },
  { skin: R.purple, belly: R.pink, bw: 1.02, bh: 0.98, eye: 1, spots: 1, sc: R.pink, iris: 0x261442, acc: 'shroom' },
  { skin: R.slate, belly: R.purple, bw: 1.06, bh: 1, eye: 1.25, spots: 0, sc: R.dark, iris: 0xd040e0, acc: 'spiral' },
  { skin: R.bone, belly: R.gold, bw: 0.98, bh: 1, eye: 1.05, spots: 5, sc: R.gold, iris: 0x4a2418, acc: 'moon' },
  // NPCs
  { skin: R.jade, belly: R.cream, bw: 1.1, bh: 1, eye: 0.85, spots: 3, sc: R.teal, iris: C.ink, acc: 'shaman', brow: 2 },
  { skin: R.orange, belly: R.cream, bw: 1.2, bh: 0.95, eye: 0.95, spots: 1, sc: R.red, iris: C.ink, acc: 'merchant' },
  { skin: R.pink, belly: R.white, bw: 0.95, bh: 1, eye: 1.1, spots: 2, sc: R.red, iris: C.ink, acc: 'witch' },
];
export const NPC = { shaman: 7, merchant: 8, witch: 9 } as const;

/** Partes de mutação que aparecem no corpo. */
export type Part_ = 'horn' | 'wings' | 'eye3' | 'fangs' | 'spikes' | 'shroom' | 'drip' | 'zap' | 'crown' | 'scar' | 'mega' | 'shell';

function drawFrog(i: number, p: Pose, s: number, hat: string, parts: Part_[]): Pix {
  const L = LOOKS[i], P = new Pix(52, 56, 26, 48, s);
  const sq = p.sq ?? 0, sx = (1 + sq * 0.06) * L.bw, sy = (1 - sq * 0.075) * L.bh, legs = p.legs ?? 0, back = !!p.back, f = back ? 0 : 1.6;
  const X = (x: number) => x * sx, Y = (y: number) => y * sy, up = legs === 1 ? 3 : 0, dark = L.skin[0], mid = L.skin[2];
  const has = (k: Part_) => parts.includes(k);
  const seg = (x: number, y: number, rx: number, ry: number, rz?: number, z?: number): Part => [X(x), Y(y) - up, rx * sx, ry * sy, rz, z];

  if (has('wings')) for (const d of [-1, 1]) {
    P.vol([[X(d * 13), Y(-17) - up, 7, 3.4, 2], [X(d * 12), Y(-11) - up, 5, 2.6, 2]], R.ghost, { bias: 0.1 });
    P.line(X(d * 7), Y(-14) - up, X(d * 17), Y(-18) - up, R.ghost[1]);
  }
  if (has('spikes')) for (const [x, y] of [[-12, -8], [12, -8], [-11, -14], [11, -14]])
    P.poly([[X(x), Y(y - 2) - up], [X(x * 1.36), Y(y - 2.5) - up], [X(x), Y(y + 2) - up]], R.bone[3]);
  // pernas traseiras e pés
  if (legs === 1) {
    for (const d of [-1, 1]) {
      P.vol([[X(d * 8), -6, 3.6, 3, 3], [X(d * 9.5), -2.5, 2.4, 3.4, 2]], L.skin, { bias: -0.1 });
      P.vol([[X(d * 10), 0.2, 3.6, 1.5, 2]], L.skin, { bias: 0.05 });
    }
  } else for (const d of [-1, 1]) {
    P.vol([[X(d * 10), Y(-4.6), 5 * L.bw, 4.6 * sy, 5]], L.skin, { bias: -0.07 });
    P.vol([[X(d * 11), -0.4, 4.6, 1.8, 3]], L.skin, { bias: 0.06 });
    P.px(X(d * 11) + (d > 0 ? 1.6 : -2.6), 0, dark); P.px(X(d * 11) + (d > 0 ? -0.6 : -0.4), 0, dark);
  }
  if (has('shell')) P.vol([seg(0, -11, 12.6, 10)], R.stone, { bias: -0.05 });
  // corpo e cabeça num volume só; barriga clara
  const er = 4.5 * (0.5 + L.eye / 2);
  const body: Part[] = [seg(0, -8.6, 10.4, 8.2, 8), seg(0, -13.2, 10.8, 6.8, 7.5, 0.6)];
  const eyesB: Part[] = [seg(-6.4 + f * 0.5, -19, er, er, er, 3), seg(6.4 + f * 0.5, -19, er, er, er, 3)];
  const bel = (x: number, y: number) => {
    if (back) return false;
    const a = (x - X(f * 0.8)) / (7.8 * sx), b = (y + up - Y(-5.2)) / (6 * sy); return a * a + b * b < 1;
  };
  P.vol([...body, ...eyesB], (x, y) => (bel(x, y) ? L.belly : L.skin));
  // manchas
  const sp = (x: number, y: number, r: number) => { if (!bel(X(x), Y(y) - up)) P.vol([[X(x), Y(y) - up, r, r * 0.8, 1]], L.sc, { only: true, bias: -0.06 }); };
  if (L.spots === 1) { sp(-8, -16, 1.8); sp(9, -14.5, 1.5); sp(0, -20.5, 1.6); if (back) { sp(-4, -10, 2.4); sp(5, -7, 2); sp(3, -14, 1.6); } }
  if (L.spots === 2 && back) { sp(-5, -9, 2); sp(5, -11, 2.4); }
  if (L.spots === 3) { sp(-9, -13, 1.5); sp(-7, -16, 1.2); sp(9.5, -12, 1.6); sp(8, -8, 1.3); if (back) { sp(-3, -12, 2); sp(3, -8, 2); } }
  if (L.spots === 4) { for (const [x, y, r] of [[-9, -14, 1.9], [9.5, -15, 1.7], [-8.5, -8, 1.6], [0, -20, 1.6], [9, -8, 1.4]]) sp(x, y, r); if (back) { sp(-3, -12, 2.6); sp(4, -8, 2.4); sp(3, -15, 1.6); } }
  if (L.spots === 5) { sp(-8, -15, 2); sp(9, -9, 1.6); if (back) { sp(-3, -8, 2.8); sp(4, -13, 2); } }
  // papo inflado (coaxando)
  if (p.throat && !back) { const t = p.throat; P.vol([[X(f), Y(-7), 3.5 + t * 2, 2.6 + t * 1.8, 6]], L.belly, { bias: 0.08 }); }

  const ey = Y(-19) - up;
  if (!back) {
    // olhos
    const e = p.eyes ?? 0, r = 3.5 * L.eye;
    for (const d of [-1, 1]) {
      const cx = X(d * 6.4) + f * 0.5, cy = ey - 0.3;
      if (p.blink || e === 2) {
        P.ell(cx, cy, r * 0.95, r * 0.95, L.skin[3]);
        if (e === 2) { P.line(cx - 2.4, cy + 1, cx, cy - 1, C.ink); P.line(cx, cy - 1, cx + 2.4, cy + 1, C.ink); }
        else P.line(cx - 2.4, cy + 0.8, cx + 2, cy + 0.8, dark);
        continue;
      }
      P.ell(cx, cy, r, r, 0xf4f8f0); P.ell(cx - 0.4, cy - 0.5, r * 0.8, r * 0.75, C.white);
      if (e === 3) { P.line(cx - 2, cy - 2, cx + 1.4, cy + 1.6, C.ink); P.line(cx + 1.4, cy - 2, cx - 2, cy + 1.6, C.ink); continue; }
      if (L.acc === 'spiral') {
        P.ell(cx, cy, r * 0.82, r * 0.82, C.purple); P.ell(cx, cy, r * 0.55, r * 0.55, 0xffc8ff); P.ell(cx + 0.2, cy, r * 0.3, r * 0.34, 0x4a1060); continue;
      }
      const pr = e === 4 ? 1.1 : 2.1 * L.eye;
      P.ell(cx + f * 0.55, cy + 0.2, pr, pr * 1.2, L.iris);
      P.px(cx + f * 0.55 - 1.4, cy - 1.8, C.white, s > 1.5 ? 1.2 : 1, s > 1.5 ? 1.2 : 1);
      if (s > 1.5) P.px(cx + f * 0.55 + 0.5, cy + 0.8, 0xc8dce0, 0.7, 0.7);
      if (e === 1 || L.brow === 1) P.poly([[cx - 4, cy - 4.6], [cx + 4, cy - 4.6], [cx + 4, cy - (d < 0 ? 0.8 : 2.6)], [cx - 4, cy - (d < 0 ? 2.6 : 0.8)]], L.skin[2], true);
    }
    // boca, narinas, bochechas
    const my = Y(-12) - up, m = p.mouth ?? 0;
    if (m) {
      const mr = m === 2 ? 4.6 : 2.4;
      P.ell(X(f), my + 0.8, 6.8 * sx * (m === 2 ? 1 : 0.8), mr, dark);
      P.ell(X(f), my + 1, 5.8 * sx * (m === 2 ? 1 : 0.8), mr - 1, 0x6a1430);
      P.ell(X(f), my + 1 + mr * 0.45, 3.8 * sx, mr * 0.42, 0xf4607c);
    } else {
      const w = 7.2, f2 = f * 0.6;
      for (let x = -w; x <= w; x += 0.3) P.px(X(x + f2), my + 1.4 - Math.pow(Math.abs(x) / w, 2.4) * 2.8, dark);
      P.px(X(-w + f2) - 0.6, my - 2, dark); P.px(X(w + f2) + 0.2, my - 2, dark);
    }
    if (has('fangs')) for (const d of [-1, 1]) { P.px(X(d * 4 + f) - 0.5, my + 1, C.white, 1.4, 1.2); P.px(X(d * 4 + f), my + 2, C.white, 1, 1.5); }
    P.px(X(-1.4 + f), Y(-15.6) - up, mid); P.px(X(1.2 + f), Y(-15.6) - up, mid);
    const ch = mix(0xff6a8a, L.skin[3], 0.15);
    P.px(X(-9.6 + f * 0.3), Y(-12) - up, ch, 2, 1.4); P.px(X(8.9 + f * 0.3), Y(-12) - up, ch, 1.6, 1.4);
    if (has('scar')) { P.line(X(-9), Y(-17) - up, X(-5), Y(-10) - up, 0xd0304a); P.px(X(-9), Y(-13) - up, 0xd0304a, 3, 1); }
  }
  // bracinhos
  if (legs !== 1) for (const d of [-1, 1]) {
    P.vol([[X(d * 6.2 + f * 0.4), Y(-3.4), 1.9, 3.4 * sy, 2.5]], L.skin, { bias: 0.02 });
    P.vol([[X(d * 6.4 + f * 0.4), -0.1, 2.7, 1.3, 2]], L.skin, { bias: 0.12 });
  } else for (const d of [-1, 1]) P.vol([[X(d * 10), Y(-9) - up, 3.2, 1.7, 2]], L.skin, { bias: 0.08 });

  if (has('drip')) for (const [x, h] of [[-5, 3], [0, 4.4], [6, 2.4]]) { P.px(X(x + f), Y(-10) - up, 0xa8f040, 1.4, h); P.px(X(x + f), Y(-10) - up + h, 0xe4ff8c, 1.4, 1); }
  const top = Y(-19.6) - up;
  if (has('shroom')) for (const [x, y, r] of [[-10, -15, 2.6], [10.5, -16, 2], [4, -21, 2.2]]) { P.px(X(x) - 0.5, Y(y) - up - 1, R.cream[3], 1.6, 3); P.vol([[X(x), Y(y) - up - 2, r + 0.6, r * 0.75, 2]], R.red, { bias: 0.05 }); P.px(X(x) - 1, Y(y) - up - 3, C.white); }
  if (has('eye3')) { P.ell(X(f * 0.4), top + 1, 2.8, 2.4, 0xfff0a0); P.ell(X(f * 0.4), top + 1, 1, 2, 0xd02878); }
  if (has('horn')) for (const d of [-1, 1]) P.poly([[X(d * 9.6), top - 0.5], [X(d * 14), top - 7], [X(d * 11.4), top + 3]], (x) => (x * d > 12 ? R.bone[4] : R.bone[2]));
  if (has('zap')) for (const d of [-1, 1]) { P.line(X(d * 4), top + 1, X(d * 5), top - 6, R.slate[3]); P.ell(X(d * 5), top - 7, 1.7, 1.7, 0xffe85c); }
  if (has('mega')) P.poly([[X(9), Y(-13) - up], [X(16), Y(-18) - up], [X(16), Y(-8) - up], [X(9), Y(-10.5) - up]], (_x, y) => (y < Y(-14) - up ? R.orange[4] : R.orange[3]));
  drawHat(P, hat || L.acc || '', X, top, s, back, f);
  if (has('crown')) crown(P, 0, top - (hat ? 9 : 4));
  P.outline(mix(C.ink, dark, 0.25));
  if (s > 1.5) P.outline(mix(C.ink, dark, 0.25));
  return P;
}
function crown(P: Pix, x: number, y: number) {
  P.poly([[x - 6, y + 3], [x - 7, y - 4], [x - 3, y - 1], [x, y - 6], [x + 3, y - 1], [x + 7, y - 4], [x + 6, y + 3]], (a, b) => (b > y + 1 ? R.gold[2] : a < x ? R.gold[4] : R.gold[3]));
  P.px(x - 0.5, y, C.red, 1.6, 1.6); P.px(x - 4, y + 0.6, 0x40c0ff); P.px(x + 3.4, y + 0.6, 0x40e080);
}
/** Chapéus (cosméticos) e acessórios próprios de cada sapinho. */
const RAISE: Record<string, number> = { cap: 3, shroom: 3.4, shaman: 4, merchant: 4.4, witch: 2.4, straw: 3.4, chef: 1, pan: 3, duck: 1.6, party: 1, top: 1, cone: 1 };
function drawHat(P: Pix, k: string, X: (n: number) => number, t: number, s: number, back: boolean, f: number) {
  t -= RAISE[k] ?? 0;
  switch (k) {
    case 'sprout':
      P.line(0, t, 0.4, t - 4, R.green[2]); P.vol([[-2.8, t - 5, 3, 1.7, 1], [3.4, t - 6, 3.2, 1.9, 1]], R.lime); break;
    case 'cap': // touca de natação
      P.vol([[0, t + 1.6, X(6), 4.4, 6]], (x) => (Math.abs(x) < 1.4 ? R.white : R.red), { bias: 0.04 }); P.px(X(-6), t + 3.6, R.white[3], X(12), 1); break;
    case 'horns':
      for (const d of [-1, 1]) P.poly([[X(d * 8), t + 1], [X(d * 13), t - 1], [X(d * 13.4), t - 6.5], [X(d * 10.6), t - 3], [X(d * 7), t - 2.4]], (_x, y) => (y < t - 3.4 ? R.bone[4] : R.bone[2]));
      if (!back) { P.ell(f, t + 7, 1.7, 1.9, R.gold[3]); P.ell(f, t + 6.6, 0.8, 0.9, R.brown[1]); } break;
    case 'band': // faixa ninja
      P.px(X(-3), t + 1.4, C.red, X(6.4), 2.4); P.px(X(-3), t + 1.4, 0xff7a6a, X(6.4), 0.8);
      P.poly([[X(9), t + 1], [X(15), t - 3], [X(14), t + 1], [X(16.4), t + 3], [X(9), t + 3]], C.red); break;
    case 'shroom':
      P.px(-2.4, t - 1, R.cream[3], 5, 4); P.vol([[0, t - 2.6, 9.4, 5, 6]], R.red, { bias: 0.06 });
      for (const [x, y, r] of [[-4.6, -3.6, 1.6], [1, -5.6, 1.7], [5.6, -2.8, 1.3]]) P.ell(x, t + y, r, r * 0.8, 0xfff4e0); P.px(-7, t + 1, R.red[0], 14, 0.8); break;
    case 'spiral':
      P.ell(0, t - 5, 6.4, 1.9, 0xf0c0ff); P.ell(0, t - 5, 4.8, 0.9, -1); break;
    case 'moon':
      P.ell(0, t - 4, 4.4, 4.4, 0xffe45c); P.ell(-0.6, t - 4.6, 3.4, 3.4, 0xfff8c0); P.ell(2, t - 5.4, 3.4, 3.4, -1); break;
    case 'shaman':
      P.vol([[0, t - 0.6, 9.6, 4.6, 5]], R.brown); P.px(-9, t + 2, R.gold[3], 18, 1.4);
      for (const [x, h, c] of [[-6, 7, 0xe84a34], [-2, 10, 0xffd21c], [2.4, 9, 0x3cbc94], [6.4, 6, 0x4cb4ee]]) { P.vol([[x, t - 2 - h * 0.6, 1.9, h * 0.62, 1]], [mix(c, 0, 0.5), c, mix(c, 0xffffff, 0.4)]); }
      if (!back) { P.vol([[f, t + 17.4, 6.4, 4.4, 4], [f, t + 21, 3.4, 3.6, 3]], R.white); P.px(f - 3, t + 14.6, 0x6a1430, 6, 1.2);
        for (const d of [-1, 1]) P.px(X(d * 6.4) - 3, t + 3.6, C.white, 6.6, 1.6); } break;
    case 'merchant':
      P.vol([[0, t + 0.4, 8.6, 5, 6]], R.purple); P.vol([[0, t + 2.6, 12.6, 1.8, 4]], R.purple, { bias: 0.1 }); P.px(-7, t + 0.8, R.gold[3], 14, 1.2);
      if (!back) { P.poly([[f - 7, t + 13], [f, t + 10.6], [f + 7, t + 13], [f + 4, t + 13.4], [f, t + 12.2], [f - 4, t + 13.4]], R.brown[0]); } break;
    case 'witch':
      P.poly([[-6, t + 1], [1, t - 15], [6, t - 12], [3.4, t - 10], [6.6, t + 1]], (x, y) => (x > 2 ? R.purple[1] : y < t - 7 ? R.purple[3] : R.purple[2]));
      P.vol([[0, t + 1.4, 12, 2.2, 4]], R.purple); P.px(-6, t - 1.6, R.gold[3], 12.4, 1.6); break;
    // --- chapéus destraváveis ---
    case 'straw': P.vol([[0, t, 6.4, 4.4, 5]], R.gold); P.vol([[0, t + 2, 12.6, 2.2, 4]], R.gold, { bias: 0.08 }); P.px(-6, t + 0.2, C.red, 12.4, 1.4); break;
    case 'top': P.poly([[-5.4, t + 1], [-6, t - 10], [6, t - 10], [5.4, t + 1]], (x) => (x < -2 ? R.dark[4] : R.dark[2])); P.px(-9, t + 1, R.dark[3], 18, 1.6); P.px(-5.6, t - 2, C.red, 11.4, 2); break;
    case 'party': P.poly([[-5.4, t + 2], [0, t - 11], [5.4, t + 2]], (x, y) => ((Math.floor((x + y) / 2.4) & 1) ? 0x40c0f0 : 0xffd21c)); P.ell(0, t - 11, 2.2, 2.2, 0xff5a8a); break;
    case 'chef': P.vol([[-4.4, t - 5, 4, 4, 3], [4.4, t - 5, 4, 4, 3], [0, t - 7, 4.6, 4.4, 4]], R.white); P.px(-5.4, t - 2.4, R.white[3], 11, 4.4); break;
    case 'pan': P.vol([[0, t, 8, 4.6, 5]], R.stone); P.px(-8, t + 2, R.stone[4], 16.4, 1); P.line(8, t + 1, 16, t - 1, R.brown[3], 2); break;
    case 'duck': P.vol([[0, t - 2.4, 6, 3.8, 4], [3.4, t - 7, 3.4, 3.2, 4]], R.gold); P.px(6.4, t - 7, C.orange, 2.6, 1.6); P.px(4, t - 8.4, C.ink, 1.2, 1.2); break;
    case 'cone': P.poly([[-5, t + 1.4], [-1, t - 12], [1.4, t - 12], [5.4, t + 1.4]], (_x, y) => (y > t - 8 && y < t - 5 ? C.white : y > t - 3 && y < t - 0.6 ? C.white : C.orange)); P.px(-8, t + 1.4, C.flame, 16.4, 1.8); break;
    case 'crown': crown(P, 0, t - 1); break;
    case 'halo': P.ell(0, t - 7, 7, 2.4, 0xffe45c); P.ell(0, t - 7, 5.2, 1.2, -1); break;
  }
  void s;
}
export const HAT_IDS = ['', 'straw', 'party', 'top', 'chef', 'pan', 'cone', 'duck', 'halo', 'crown'] as const;

export function frog(i: number, p: Pose = {}, o: { s?: number; hat?: string; parts?: Part_[] } = {}): Sprite {
  const s = o.s ?? 1, hat = o.hat ?? '', parts = o.parts ?? [];
  const k = `frog${i}|${p.sq ?? 0}|${p.mouth ?? 0}|${p.blink ?? 0}|${p.back ? 1 : 0}|${p.legs ?? 0}|${p.throat ?? 0}|${p.eyes ?? 0}|${s}|${hat}|${parts.join('')}`;
  return cached(k, () => drawFrog(i, p, s, hat, parts));
}
