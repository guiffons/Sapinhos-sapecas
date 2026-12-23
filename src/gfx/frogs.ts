import { Pix, cached, type Part, type Sprite } from './pix.ts';
import { C, R, mix, type Ramp } from './pal.ts';
import { COSTUME, type Ctx, type Skin } from './costumes.ts';

export interface Pose {
  /** -3 esticado … 3 amassado (menus; em jogo o amassado é contínuo) */ sq?: number;
  /** 0 fechada, 1 falando, 2 escancarada */ mouth?: number;
  blink?: number;
  /** giro do corpo, sempre virado pra direita (quem desenha espelha): 0 frente, 1 diagonal, 2 de lado, 3 diagonal de costas, 4 costas */ dir?: number;
  /** 0 sentado, 1 no ar, 2/3 passo de um lado e do outro, 4 esticado no pulinho */ legs?: number;
  /** 1 braço pra cima, 2 mão no rosto */ arm?: number;
  throat?: number;
  /** olhos: 0 normal, 1 bravo, 2 feliz, 3 morto, 4 assustado */ eyes?: number;
  /** pra onde o rosto aponta: x de -2 a 2, y de -1 a 1 */ lx?: number; ly?: number;
  /** quadro das asas e afins */ flap?: number;
}
type Pupil = 'v' | 'h' | 'x' | 'o';
/** pálpebra: malandro, bravo, sono (um olho mais fechado que o outro) */
type Lid = 'smug' | 'mad' | 'doze';
type Grin = 'smirk' | 'joy' | 'tusk' | 'fang' | 'blep' | 'buck' | 'gum' | 'flat' | 'none';
export interface Look {
  skin: Ramp; belly: Ramp; /** largura da cabeça, do corpo e tamanho do olho */ hw: number; bw: number; eye: number; /** cor da íris e formato da pupila, como na espécie */ iris: number; pup: Pupil; acc: string; lid?: Lid; /** boca em repouso */ grin: Grin; /** anda em vez de saltitar */ walks?: boolean;
  /** cor de mãos e pés; dedos com ventosa (pererecas) */ toes?: Ramp; pads?: boolean; /** pele: devolve outra cor em certas regiões */ pat?: (x: number, y: number, head: boolean) => Ramp | null; warts?: boolean;
}
const blot = (x: number, y: number, L: number[][]) => L.some(([a, b, r, q]) => ((Math.abs(x) - a) / r) ** 2 + ((y - b) / (q ?? r)) ** 2 < 1);
const asym = (x: number, y: number, L: number[][]) => L.some(([a, b, r, q]) => ((x - a) / r) ** 2 + ((y - b) / (q ?? r)) ** 2 < 1);
const OLIVE: Ramp = [0x1c2418, 0x33401f, 0x55642c, 0x7c8a3c, 0xa8b058, 0xd4d68c], GLASS: Ramp = [0x1c5a5c, 0x2f8480, 0x56b09c, 0x8cd6b4, 0xbcf0d0, 0xecfff0], MILK: Ramp = [0x2c3440, 0x4a5664, 0x748492, 0xa4b4ba, 0xccd8d6, 0xf4f8f0], COAL: Ramp = [0x12141c, 0x1c2028, 0x2a3038, 0x3c444c, 0x59636a, 0x8a969a], PLUM: Ramp = [0x20142c, 0x382244, 0x54365e, 0x744e7c, 0x98709c, 0xc8a4c4], DROP: Ramp = [0x5a1c0c, 0x9a3a0c, 0xd8640c, 0xf89020, 0xffbc48, 0xffe494], TOMATO: Ramp = [0x4c100c, 0x80200f, 0xb83a18, 0xe05a24, 0xf6843c, 0xffc07c], CURURU: Ramp = [0x261a12, 0x44301c, 0x68502c, 0x8c7040, 0xb4965c, 0xdcc48c];
/** Cada sapinho é uma espécie de verdade; o exagero fica por conta das mutações. */
export const LOOKS: Look[] = [
  // perereca-de-olhos-vermelhos
  { skin: R.green, belly: R.cream, hw: 0.94, bw: 0.92, eye: 1.02, iris: 0xe8281c, pup: 'v', acc: 'croak', lid: 'smug', grin: 'smirk', toes: R.orange, pads: true, pat: (x, y, h) => (h || Math.abs(x) < 6 || y < -11 ? null : (Math.floor(y + 40) & 3) === 0 ? R.gold : R.navy) },
  // perereca-de-vidro
  { skin: GLASS, belly: R.white, hw: 0.9, bw: 0.88, eye: 0.98, iris: 0xf2c03c, pup: 'h', acc: 'glass', grin: 'joy', pads: true },
  // sapo-de-chifre
  { skin: OLIVE, belly: R.cream, hw: 1.24, bw: 1.26, eye: 0.84, iris: 0xd89a34, pup: 'h', acc: 'horns', lid: 'mad', grin: 'tusk', walks: true, pat: (x, y) => (asym(x, y, [[-9, -17, 3.6, 2.6], [5, -20, 3.4, 2], [12, -14, 3, 2.6], [-13, -5, 3, 3], [13, -6, 2.6, 2]]) ? R.brown : null) },
  // sapo-garimpeiro azul
  { skin: R.navy, belly: R.blue, hw: 0.88, bw: 0.84, eye: 0.88, iris: 0x14181f, pup: 'o', acc: 'band', lid: 'mad', grin: 'fang', pat: (x, y) => (asym(x, y, [[-8, -14, 1.9, 1.6], [7.6, -16, 2.1, 1.7], [-3, -21, 1.8, 1.2], [10, -11, 1.4], [-10.6, -5, 1.9], [11, -4.6, 1.6, 2], [3, -20, 1.2], [-6, -10.4, 1.3, 1]]) ? COAL : null) },
  // sapo-roxo
  { skin: PLUM, belly: R.slate, hw: 0.9, bw: 1.2, eye: 0.7, iris: 0x1a1220, pup: 'o', acc: 'shroom', lid: 'doze', grin: 'blep', walks: true },
  // perereca-leiteira da Amazônia
  { skin: MILK, belly: R.white, hw: 0.98, bw: 0.94, eye: 1.06, iris: 0xe8b83c, pup: 'x', acc: 'nerd', grin: 'buck', pads: true, toes: R.teal, pat: (x, y, h) => ((h ? blot(x, y, [[0, -21, 4.4, 3.2], [12, -14.5, 3.6, 3]]) : Math.abs(y + 6) < 1.7 && Math.abs(x) > 6) ? R.brown : null) },
  // sapinho-pingo-de-ouro
  { skin: DROP, belly: R.gold, hw: 0.84, bw: 0.8, eye: 0.92, iris: 0x15100e, pup: 'o', acc: 'elder', lid: 'smug', grin: 'gum', walks: true },
  // NPCs: sapo-cururu, sapo-tomate e sapo-arlequim
  { skin: CURURU, belly: R.cream, hw: 1.08, bw: 1.1, eye: 0.88, iris: 0xe0a83c, pup: 'h', acc: 'shaman', lid: 'smug', grin: 'none', warts: true },
  { skin: TOMATO, belly: R.gold, hw: 1.12, bw: 1.16, eye: 0.88, iris: 0xe8b444, pup: 'h', acc: 'merchant', lid: 'smug', grin: 'smirk' },
  { skin: COAL, belly: R.pink, hw: 0.92, bw: 0.86, eye: 0.92, iris: 0x15131c, pup: 'o', acc: 'witch', lid: 'smug', grin: 'fang', toes: R.pink, pat: (x, y, h) => (Math.sin(x * 0.9 + Math.sin(y * 0.9) * 1.6) > (h ? -0.1 : 0.2) ? R.pink : null) },
];
export const NPC = { shaman: 7, merchant: 8, witch: 9 } as const;
/** Mutações vestidas, na ordem em que foram pegas. */
export type Part_ = string;
export const HAT_IDS = ['', 'straw', 'party', 'top', 'chef', 'pan', 'cone', 'duck', 'halo', 'crown'] as const;

const CW = 76, CH = 92, OX = 38, OY = 78;
export interface FrogLayers { back: Sprite; body: Sprite; head: Sprite }
interface FrogOpt { s?: number; hat?: string; parts?: Part_[] }
interface Built { back: Pix; body: Pix; head: Pix }

type Lay = 'back' | 'body' | 'head';
/** Como cada lugar do corpo acompanha o giro: enrola na pele, anda preso como um objeto, segue o olho ou fica parado. */
type Turn = 'cyl' | 'rig' | 'eye' | 'fix';
const TURN: Record<string, Turn> = { back: 'rig', bk: 'rig', hback: 'rig', head: 'rig', feet: 'rig', body: 'cyl', skin: 'cyl', face: 'cyl', eye: 'eye' };
/** Profundidade de cada lugar: positivo é pra frente do bicho. */
const DEEP: Record<string, number> = { back: -10, bk: -9, hback: 1, head: 4, feet: 7 };
const HZ = 3.5, BZ = -1;
function build(i: number, p: Pose, s: number, hat: string, parts: Part_[], only?: Lay): Built {
  const L = LOOKS[i], has = (k: string) => parts.includes(k), dir = p.dir ?? 0, back = dir === 4, plain = dir === 0 || back, th = (dir * Math.PI) / 4, c = [1, 0.7071, 0, -0.7071, -1][dir], n = [0, 0.7071, 1, 0.7071, 0][dir], legs = p.legs ?? 0, e = p.eyes ?? 0, arm = p.arm ?? 0;
  let skin: Skin = { skin: L.skin, belly: L.belly }; for (const k of parts) skin = COSTUME[k]?.skin?.(skin, L) ?? skin;
  const recol = skin.skin !== L.skin, K = skin.skin, ink = mix(C.ink, K[0], 0.3), hw = L.hw, bw = L.bw * (has('guloso') ? 1.18 : 1), er = 3.7 * L.eye, ex = 8.6 * hw, DY = 2, ey = -22.5, lift = has('patas') && legs !== 1 ? 3 : 0;
  const q: Ctx = { P: null as unknown as Pix, i, hw, bw: bw * 1.08, ex, ey, er: er + 0.9, lx: 0, ly: 0, fx: 0, fy: 0, back, legs, lift, top: -24.6, skin: K, belly: skin.belly, ink, has, flap: p.flap ?? 0, s, mouth: p.mouth ?? 0, e };
  /** Ponto 3D do corpo → tela. Devolve também a profundidade (maior = mais perto de quem vê). */
  const at = (x: number, y: number, z: number): [number, number, number] => { const d = z * c - x * n; return [x * c + z * n, y + (d - z) * 0.09 * (plain ? 0 : 1), d]; };
  /** Meia largura aparente de um volume de raios rx (lado) e rz (frente). */
  const wide = (rx: number, rz: number) => Math.hypot(rx * c, rz * n);
  const HR = 12.4 * hw, HV = wide(HR, 9.6), BR = 9 * bw, BV = wide(BR, 11);
  /** Desenrola um x da tela pra coordenada da vista de frente (ou de costas). */
  const unroll = (x: number, head: boolean): [number, boolean] => { const R = head ? HR : BR, v = head ? HV : BV, o = (head ? HZ : BZ) * n, a = Math.asin(Math.max(-1, Math.min(1, (x - o) / v))) - th, f = Math.cos(a) > 0; return [R * Math.sin(f ? a : a + Math.PI), f]; };
  /** Pele com o padrão da espécie. Mutação que recolore apaga o desenho natural. */
  const half = parts.map((k) => COSTUME[k]?.half).find(Boolean), hide = (head: boolean) => (x: number, y: number) => { const X = plain ? x : unroll(x, head)[0]; return half && head && X > 0 ? half : recol ? K : (L.pat?.(X, y, head) ?? K); };
  const pix = (dy = 0, dx = 0) => new Pix(CW, CH, OX + dx, OY + dy, s), edge = (P: Pix, k = ink) => { P.outline(k); if (s > 1.7) P.outline(k); return P; };
  const over = (T: Pix, N: Pix) => { for (let k = 0; k < N.d.length; k++) if (N.d[k] >= 0) T.d[k] = N.d[k]; };
  const B = pix(), D = pix(), H = pix(), out = { back: B, body: D, head: H };
  const raw = (T: Pix, fn: (c: Ctx) => void, bk = back, dx = 0) => { const N = pix(T === H ? DY : 0, dx); fn({ ...q, back: bk, P: N }); return N; };
  /** Cada peça é desenhada à parte e ganha o próprio contorno: nada se mistura com o que está embaixo. */
  const piece = (T: Pix, fn: (c: Ctx) => void, k: number | null = ink, dx = 0) => { const N = raw(T, fn, back, dx); if (k !== null) edge(N, k); over(T, N); };

  // ------------------------------------------------------------ roupas acompanhando o giro
  const col = (x: number) => Math.round(x * s + OX * s);
  /** Enrola um desenho de frente (A) e um de costas (Z) em volta do corpo e mostra o lado que aparece. */
  const roll = (A: Pix, Z: Pix | null, head: boolean) => {
    const N = pix(), w = N.w, h = N.h, v0 = head ? HV : BV, R0 = head ? HR : BR, o = (head ? HZ : BZ) * n; let R = R0; for (const M of [A, Z]) if (M) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (M.d[y * w + x] >= 0) R = Math.max(R, Math.abs(x + 0.5 - OX * s) / s); const v = v0 + (R - R0) * 0.8;
    for (let X = col(o - v); X <= col(o + v); X++) { const u = (X + 0.5 - OX * s) / s - o; if (Math.abs(u) > v || X < 0 || X >= w) continue; const a = Math.asin(u / v) - th, f = Math.cos(a) > 0, M = f ? A : Z; if (!M) continue; const x = Math.floor(R * Math.sin(f ? a : a + Math.PI) * s + OX * s); if (x < 0 || x >= w) continue; for (let y = 0; y < h; y++) N.d[y * w + X] = M.d[y * w + x]; }
    return N;
  };
  /** Objetos presos: cada pedaço solto anda inteiro, sem deformar. sel escolhe os que ficam atrás ou na frente. */
  const move = (A: Pix, z: number, zc: number, sel: 'behind' | 'front' | 'all', skipMid = false, hd = false, top = false) => {
    const N = pix(), { w, h } = N, seen = new Uint8Array(w * h), L2: { px: number[]; dx: number; dy: number; k: number; cx: number; d: number }[] = [];
    for (let i0 = 0; i0 < A.d.length; i0++) { if (A.d[i0] < 0 || seen[i0]) continue; const px = [i0]; seen[i0] = 1; let x0 = w, x1 = 0, ys = 0; for (let j0 = 0; j0 < px.length; j0++) { const k = px[j0], x = k % w; x0 = Math.min(x0, x); x1 = Math.max(x1, x); ys += Math.floor(k / w); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const m = k + a + b * w; if (m >= 0 && m < seen.length && !seen[m] && A.d[m] >= 0 && Math.abs((m % w) - x) < 2) { seen[m] = 1; px.push(m); } } }
      const cx = ((x0 + x1 + 1) / 2 - OX * s) / s, wd = (x1 - x0) / s, mid = Math.abs(cx) < 4, zz = mid && z === 7 ? 1 : z, d = mid && top ? 1 : z * c - cx * n - zc * c; if (mid && skipMid) continue; if (sel !== 'all' && (d > 0.3) !== (sel === 'front')) continue;
      L2.push({ px, cx: cx * s + OX * s, dx: (cx * c + zz * n - cx + (!mid && d < 0 ? 1.6 * n : 0) - (hd && !mid && d > 0 && ys / px.length < (ey + 4 + OY + DY) * s ? 7 * n : 0)) * s, dy: mid ? 0 : d * 0.12 * s, k: mid && wd > 11 ? Math.hypot(c, 0.62 * n) : 1, d }); }
    L2.sort((a, b) => a.d - b.d); for (const m of L2) { if (m.k > 0.98) for (const k of m.px) N.raw((k % w) + Math.round(m.dx), Math.floor(k / w) + Math.round(m.dy), A.d[k]); else { const on = new Set(m.px), r = Math.ceil(m.k * 30 * s); for (let u = -r; u <= r; u++) { const sx = Math.floor(m.cx + u / m.k); if (sx < 0 || sx >= w) continue; for (let y = 0; y < h; y++) if (on.has(y * w + sx)) N.raw(Math.round(m.cx + u + m.dx), y + Math.round(m.dy), A.d[y * w + sx]); } } }
    return N;
  };
  /** Olhos na tela: posição, se aparecem e pra que lado da bola a íris foi. */
  const eyes = ([1, -1] as const).map((d) => { const [x, y, z] = at(d * ex, ey, 2.4), near = d < 0; return { d, x: x + (dir === 2 && !near ? 2 : 0), y: y - (dir === 2 && !near ? 0.6 : 0), z, see: dir < 2 || (dir < 4 && near), ox: dir === 1 ? (near ? 0.24 : 0.36) : dir === 2 ? 0.2 : dir === 3 ? 0.62 : 0, w: dir === 1 && !near ? 0.86 : dir === 3 ? 0.5 : 1 }; });
  /** Coisas presas nos olhos: cada metade vai com o seu olho. */
  const spec = (A: Pix) => { const N = pix(), { w, h } = N, gap = dir === 1 ? Math.abs(eyes[0].x - eyes[1].x) / 2 : er + 3.4; for (const E of eyes) if (E.see) for (let k = 0; k < A.d.length; k++) { if (A.d[k] < 0) continue; const x = ((k % w) + 0.5 - OX * s) / s; if (x * E.d < ex - gap) continue; const X = (k % w) + Math.round((E.x - E.d * ex) * s); if (dir === 3 && X < (E.x + OX + 0.6) * s) continue; N.raw(X, Math.floor(k / w) + Math.round((E.y - ey) * s), A.d[k]); } void h; return N; };
  type Wear = NonNullable<(typeof COSTUME)[string]['w']>[number];
  const put = (T: Pix, w: Wear, sel: 'behind' | 'front' | 'all', skipMid = false) => {
    if (w.front && dir > 2) return; const o = w.o === undefined ? ink : w.o, t = w.m ?? TURN[w.z]; if (plain || t === 'fix') { if (sel === 'front' && !plain) return; return piece(T, w.d, o); }
    if (w.snout !== undefined && (dir === 2 || (dir === 1 && w.snout < 0))) { if (sel === 'behind') return; const A = raw(T, w.d, false), M = pix(), X = Math.round((HZ + HV - Math.abs(w.snout)) * n * s); for (let k = 0; k < A.d.length; k++) if (A.d[k] >= 0) M.raw((k % A.w) + X, Math.floor(k / A.w), A.d[k]); if (o !== null) edge(M, o); over(T, M); return; }
    const hd = T === H, mir = (A: Pix) => { if (w.near && dir > 1) { const B = A.d.slice(), m = Math.round(OX * s) * 2 - 1; A.d.fill(-1); for (let y = 0; y < A.h; y++) for (let x = 0; x < A.w; x++) { const c = B[y * A.w + x]; if (c >= 0) A.raw(m - x, y, c); } } return A; }, N = t === 'cyl' ? (sel === 'behind' ? null : roll(raw(T, w.d, false), w.z === 'face' || w.front ? null : raw(T, w.d, true), hd)) : t === 'eye' ? spec(mir(raw(T, w.d, false))) : move(mir(raw(T, w.d, dir > 2)), w.dz ?? DEEP[w.z] ?? 0, w.z === 'back' || w.z === 'bk' ? -2 : hd ? 3 : 0, sel, skipMid, hd, w.z === 'head'); if (!N) return; if (o !== null) edge(N, o); over(T, N);
  };
  const own = COSTUME['#' + L.acc]?.w ?? [], wear = (T: Pix, z: string, sel: 'behind' | 'front' | 'all' = 'all', skip = false) => { for (const w of own) if (w.z === z) put(T, w, sel); for (const k of parts) { const W = COSTUME[k]?.w ?? []; for (const w of W) if (w.z === z) { const bk = skip && W.some((u) => u.z === 'bk'); if (!(bk && plain)) put(T, w, sel, bk); } } };
  // ------------------------------------------------------------ atrás de tudo
  if (!only || only === 'back') { if (!back) wear(B, 'back', plain ? 'all' : 'behind'); if (only) return out; }
  // ------------------------------------------------------------ corpinho
  if (!only || only === 'body') {
    const up = lift, F = recol ? K : (L.toes ?? K), air = legs === 1, leap = legs === 4, crouch = 0;
    const toes = (P: Pix, x: number, y: number, z: number, r: number, d: number) => { const [X, Y] = at(x, y, z), v = Math.hypot(r * c, (r + 0.7) * n); P.vol([[X + n * 0.9, Y, v, 1.3]], F); for (const k of [-1, 0, 1]) { const a = k * 0.62 + d * 0.16, tx = X + (Math.sin(a) * c + Math.cos(a) * n) * (r + 0.8), ty = Y + 0.9 + (Math.cos(a) * c - Math.sin(a) * n) * 0.35 - (plain ? Math.abs(k) * 0.3 : 0.3); if (plain) P.ell(X + k * r * 0.95 + d * 0.5, Y + 0.9 - Math.abs(k) * 0.3, L.pads ? 1.15 : 0.8, 0.95, F[L.pads ? 4 : 3]); else P.ell(tx, ty, L.pads ? 1.15 : 0.85, 0.95, F[L.pads ? 4 : 3]); } };
    const seg = (P: Pix, a: number[], b: number[], k: number, t: number) => { const [x0, y0] = at(a[0], a[1], a[2]), [x1, y1] = at(b[0], b[1], b[2]); P.line(x0, y0, x1, y1, K[k], t); };
    const limbs: { z: number; f: () => void }[] = [];
    for (const d of [-1, 1]) {
      // pernas de trás: dobradas quando senta, esticadas pra trás quando salta
      limbs.push({ z: back ? 9 : plain ? -9 : at(d * 10.6 * bw, 0, -3)[2], f: () => piece(D, ({ P }) => {
        if (air || leap) { const y1 = air ? -1.5 : -3.6, y2 = air ? (dir === 0 || dir === 4 ? 4 : 0.6) : -0.6, k = air ? 1 : 0.9; seg(P, [d * 6 * bw, -5.4, -5], [d * 11.5 * bw, y1, -9 * k], 3, 4.4); seg(P, [d * 11.5 * bw, y1, -9 * k], [d * 9.4 * bw, y2, -15 * k], 2, 3); toes(P, d * 9.6 * bw, y2 + 1, -16 * k, 2.5, d); }
        else { const st = legs === (d < 0 ? 2 : 3) ? 2 : 0, [X, Y] = at(d * 10.6 * bw, -5.2 - st * 0.6, -3.4 + st * 1.4); toes(P, d * 12.6 * bw, -0.9 - st, 0.6 + st * 2, 2.8, d); P.vol([[X, Y, wide(4.7, 6.2), 4.9]], hide(false), { bias: 0.02 }); if (!plain && d < 0) P.line(X - 3.4 * n, Y + 3.2, X + 4.4 * n, Y + 2.6, K[1], 0.9); }
      }) });
      // braços
      limbs.push({ z: back ? -9 : plain ? 9 : at(d * 7 * bw, 0, 6)[2], f: () => {
        if (arm === 1 && d < 0) { const w = p.flap ? 1.4 : 0; piece(D, ({ P }) => { seg(P, [d * 7 * bw, -8 - up, 4], [d * 13.4 * bw, -10 - up, 5], 3, 2.7); seg(P, [d * 13.4 * bw, -10 - up, 5], [d * (16 * bw + w), -16.4 - up, 5], 3, 2.4); const [X, Y] = at(d * (16.2 * bw + w), -18 - up, 5); P.vol([[X, Y, 2, 1.8]], F); for (const k of [-1, 0, 1]) P.ell(X + k * 1.8, Y - 1.9 + Math.abs(k) * 0.7, 0.9, 1, F[4]); }); return; }
        if (arm === 2 && d < 0) return;
        piece(D, ({ P }) => { if (air) { seg(P, [d * 7 * bw, -8, 5], [d * 10 * bw, -5.4, 10], 3, 2.6); toes(P, d * 11 * bw, -4.6, 11, 1.8, d); return; } if (leap) { seg(P, [d * 7 * bw, -7.4, 5], [d * 6.4 * bw, -2.4, 11], 3, 2.7); toes(P, d * 6.4 * bw, -1.2, 12, 2, 0); return; }
          const st = legs === (d < 0 ? 3 : 2) ? 1.6 : 0, x = d * 5.8 * bw; seg(P, [d * 7.2 * bw, -7.4 - up, 5], [x + d * 0.6, -1.4 - up - st, 7.4 + st], 3, 2.7); if (plain) P.line(d * 7.8 * bw, -7 - up, x + d * 1.3, -1.6 - up - st, K[4], 0.9); toes(P, x, -0.7 - up - st, 8 + st, 2, 0); });
      } });
    }
    const torso = () => { const bod: Part[] = plain ? [[0, -7 - up, BR, 6.8]] : [[-5 * n, -6.4 - up, wide(8.6 * bw, 7), 6, 7, 0], [n, -8.2 - up, wide(8.8 * bw, 7.4), 6.8, 7, 0.4], [-1.6 * n, -12 - up, wide(7.6 * bw, 6.4), 5, 6, 0]];
      piece(D, ({ P }) => P.vol(bod, (x, y) => { const [X, f] = plain ? [x, !back] : unroll(x, false), a = X / (6 * bw), b = (y + up + 5.4) / 6; return f && a * a + b * b < 1 ? skin.belly : hide(false)(x, y); }));
      if (i === 1 && dir < 2 && !recol) { const h = (p.flap ?? 0) ? 1.7 : 1.35, o = dir * 5; D.ell(o - 1.2, -5.6 - up, h, h, 0xe0405a); D.ell(o + 1.8, -3.8 - up, 2, 1.4, 0xf0a878); D.ell(o + 1.2, -6.6 - up, 1.2, 0.8, 0x7ac09a); } };
    limbs.push({ z: plain ? 0 : -2 * c - 2, f: torso }); void crouch;
    limbs.sort((a, b) => a.z - b.z).forEach((l) => l.f()); if (dir === 0 && !air && !leap) for (const d of [-1, 1]) D.line(d * 9.4 * bw, -2.2, d * 11.8 * bw, -5, K[1], 0.9);
    wear(D, 'feet'); if (back) wear(D, 'back', 'all', true); wear(D, 'body'); if (!plain) wear(D, 'back', 'front', dir === 3); if (dir > 2) wear(D, 'bk'); if (only) return out;
  }
  // ------------------------------------------------------------ cabeça: larga, achatada, sem pescoço
  const beh = plain ? 'all' : 'behind'; wear(H, 'hback', beh); if (!plain) wear(H, 'head', 'behind');
  const big = has('gigante') ? 1 : 0, nose = i === 4 ? 0.8 : 1, hx = HZ * n;
  const head: Part[] = [[hx - n, -15.4, wide(11 * hw, 9), 6.6 * nose + 0.2, 9], [hx + n * 0.6, -13, wide((12.6 + big * 2) * hw, 9.6 + big), 5, 8, 0.4]], orbs: Part[] = eyes.map((E) => [E.x, E.y, er + 1.1, er + 0.9, er + 1, 5 + E.z * 0.4]);
  /** Pontos da pele da cabeça (vista de frente e de trás) que aparecem neste giro. */
  const spots = (L0: number[][], f: (x: number, y: number) => void) => { for (const [x, y] of L0) for (const o of plain ? [th] : [0, Math.PI]) { const a = Math.asin(Math.max(-1, Math.min(1, x / HR))) + (plain ? 0 : th + o); if (Math.cos(a) > 0.12) f(hx + HV * 0.94 * Math.sin(a), y); } };
  { // o queixo termina em sombra de pele, não em traço preto: cabeça e corpo são uma coisa só
    const N = pix(DY); N.vol([...head, ...orbs], hide(true)); if (big) for (const d of [-1, 1]) { const [x, y, z] = at(d * 11.6 * hw, -11.6, 3); if (z > -9) N.vol([[x, y, 4, 4]], K, { bias: 0.1 }); }
    for (let x = -HV; x <= HV; x += 0.4) { const [X, f] = plain ? [x, !back] : unroll(x + hx, true); if (!f || Math.abs(X) > 9 * hw) continue; for (let y = -10.6; y < -7; y += 0.4) { const xx = plain ? x : x + hx; if (N.at(Math.round((xx + OX) * s), Math.round((y + OY + DY) * s)) >= 0 && y > -10.2 + Math.abs(X / 9) * 0.6) N.px(xx, y, skin.belly[y < -8.6 ? 3 : 2], 0.5, 0.5); } }
    if (L.warts || i === 2) spots([[-7, -17.4], [-3.4, -19.4], [4, -18.6], [8, -16.4], [-10, -14.6], [10.4, -13.6], [0.6, -20.4]], (x, y) => { N.ell(x, y, 1, 0.8, K[4], true); N.px(x - 0.2, y + 0.6, K[2]); });
    if (L.warts) for (const d of [-1, 1]) { const [x, y, z] = at(d * 11.4 * hw, -17, 0); if (z > -6) N.vol([[x, y, 2, 3]], K, { bias: 0.16 }); }
    else for (const d of [-1, 1]) { const [x, y, z] = at(d * 10.6 * hw, -14.8, 0.6); if (dir < 4 && z > -1) { const k = dir === 2 ? 1.5 : 1; N.ell(x, y, 1.5 * k, 1.5 * k, K[2], true); N.ell(x, y, 0.7 * k, 0.7 * k, K[3], true); } }
    if (dir > 2) for (const x of [0, -5, 5]) { const a = Math.asin(x / HR) + (dir - 4) * 0.785; if (Math.cos(a) > 0.2) { const X = hx + HV * 0.9 * Math.sin(a), t = N.d.slice(); N.line(X, x ? -19 : -21, X + Math.sign(x) * 1.6, -10, K[2], 0.9); for (let k = 0; k < t.length; k++) if (t[k] < 0) N.d[k] = -1; } }
    if (p.throat && dir < 3) { const t = p.throat; N.vol([[n * 9, -7.6, 5 + t * 1.8, 2.2 + t * 1.8]], skin.belly, { bias: 0.1 }); }
    const base = N.d.slice(); edge(N); const cut = Math.round((-10.6 + DY + OY) * s), lo = (BZ * n - BV * 0.93 + OX) * s, hi = (BZ * n + BV * 0.93 + OX) * s; for (let y = cut; y < N.h; y++) for (let x = Math.round(lo); x < hi; x++) { const k = y * N.w + x; if (base[k] < 0 && N.d[k] >= 0) N.d[k] = K[1]; }
    over(H, N);
  }
  wear(H, 'skin');
  if (dir < 4) {
    const F = pix(DY), style = [...parts].reverse().map((k) => COSTUME[k]?.eyes).find(Boolean), thin = s > 1.7 ? 1.2 : 1, mad = e === 1 || has('pistola') || has('f_cururu');
    for (const E of eyes) {
      if (!E.see) continue; const r = er, near = E.d < 0, w = E.w, cx = E.x + E.ox * r, cy = E.y;
      if (p.blink || e === 2) { const a = dir === 3 ? cx - 1 : E.x - r * 0.9, b = dir === 3 ? cx + 1.4 : E.x + r * 0.9; F.ell(E.x, cy, r, r, (half && E.d > 0 ? half : K)[3]); if (e === 2) { F.line(a, cy + 1, (a + b) / 2, cy - 1.2, ink, thin); F.line((a + b) / 2, cy - 1.2, b, cy + 1, ink, thin); } else F.line(a, cy + 0.8, b, cy + 0.8, ink, thin); continue; }
      if (e === 3) { F.ell(cx, cy, r * w, r, 0xe8e4d0); F.line(cx - 1.8 * w, cy - 1.8, cx + 1.8 * w, cy + 1.8, ink); F.line(cx + 1.8 * w, cy - 1.8, cx - 1.8 * w, cy + 1.8, ink); continue; }
      const LK = half && E.d > 0 ? half : K, derp = L.lid === 'doze' ? (near ? [-0.9, 0.6] : [0.9, -0.5]) : [0, 0], px = cx + derp[0], py = cy + derp[1];
      if (style && dir < 3) { F.ell(cx, cy, (r + 0.5) * w, r + 0.5, 0xfdfff6); style({ ...q, P: F }, cx, cy, r + 0.4, cx + (dir ? 0.8 : 0), cy, E.d); }
      else {
        F.ell(cx, cy, (r + 0.3) * w, r + 0.3, mix(L.iris, C.ink, 0.45)); F.ell(cx, cy, (r - 0.35) * w, r - 0.35, L.iris); if (L.pup !== 'o' && dir < 3) F.ell(cx - 0.4, cy - r * 0.45, r * 0.6 * w, r * 0.34, mix(L.iris, 0xffffff, 0.35));
        const z = e === 4 ? 0.5 : 1, pk = 0x120c14; if (L.pup === 'v') F.ell(px + E.ox, py, 1.05 * z, r * 0.86, pk); else if (L.pup === 'h') F.ell(px, py, r * 0.72 * w, 1.25 * z, pk); else if (L.pup === 'x') { F.ell(px, py, 1.5 * z * w, 1.4 * z, pk); F.px(px - r * 0.8 * w, py - 0.4, pk, r * 1.6 * w, 0.9); F.px(px - 0.45, py - r * 0.8, pk, 0.9, r * 1.6); }
        F.px(px - 1.6 * w, py - 1.7, C.white, L.pup === 'o' ? 1.8 * w : 1.1, L.pup === 'o' ? 1.6 : 1.1);
      }
      // pálpebra: é ela que dá a cara de cada um
      if ((L.lid || mad) && e !== 4 && !(style && !mad)) { const kd = mad ? 'mad' : L.lid, R0 = r + 0.75, ln = (u: number) => (kd === 'mad' ? cy - 0.9 + (dir > 1 ? u * 0.4 : u * -E.d * 0.42) : kd === 'doze' ? cy - (near ? 0.2 : 1.3) : cy - (near ? 0.5 : 1.5));
        for (let x = -R0; x <= R0; x += 0.5 / Math.max(1, s * 0.6)) { const t = cy - Math.sqrt(Math.max(0, R0 * R0 - x * x)), b = ln(x); if (dir === 3 && E.x + x < cx - r * w) continue; for (let y = t; y < b; y += 0.5 / Math.max(1, s * 0.6)) F.px(E.x + x - 0.4, y, y < t + 1.6 ? LK[4] : LK[3], 0.7, 0.7); F.px(E.x + x - 0.4, b - 0.2, ink, 0.8, 1); } }
    }
    // boca comprida seguindo a mandíbula, desenhada de frente e enrolada no focinho
    const G = pix(DY), my = -11.6, m = p.mouth ?? 0, mw = (i === 2 ? 11 : 9.2) * hw, shape = [...parts].reverse().map((k) => COSTUME[k]?.mouth).find(Boolean), gr = L.grin;
    G.px(-1.9, my - 3.7, K[1]); G.px(0.9, my - 3.7, K[1]);
    const maw = (rw: number, ry: number, y0: number, tg = true) => { G.ell(0, y0, rw, ry, ink); G.ell(0, y0 + 0.1, rw - 1, ry - 0.9, 0x7a1432); if (tg) G.ell(0, y0 + ry * 0.5, rw * 0.6, ry * 0.42, 0xf4607c); };
    if (!shape && m) { maw(mw * (m === 2 ? 0.86 : 0.7), m === 2 ? 4 : 1.9, my + 0.8); if (m === 2) { if (gr === 'buck') G.px(-1.6, my - 2.6, C.white, 3.4, 1.8); else if (gr === 'fang' || gr === 'smirk') { G.px(-4.4, my - 2.2, C.white, 1.4, 1.8); if (gr === 'fang') G.px(3.4, my - 2.2, C.white, 1.4, 1.8); } else if (gr === 'tusk') for (const d of [-1, 1]) G.poly([[d * 6.6 - 1.4, my + 3.6], [d * 6.6 + 1.4, my + 3.6], [d * 6.6, my - 0.6]], R.bone[5]); } }
    else if (!shape && gr !== 'none') {
      const Y = (x: number) => { const u = Math.abs(x) / mw; return gr === 'tusk' ? my + 0.2 + u ** 2 * 1.6 : gr === 'gum' ? my + 0.2 + u ** 2 * 2 : gr === 'smirk' ? my + 0.9 - u ** 3 * (x > 0 ? 3.6 : 0.6) : gr === 'fang' ? my + 0.2 + (u > 0.8 ? 0.7 : 0) : my + 0.6 - u ** 3 * 1.7; }, w = gr === 'gum' ? mw * 0.72 : gr === 'fang' ? mw * 0.82 : mw;
      if (gr === 'joy') { for (let x = -5.4 * hw; x <= 5.4 * hw; x += 0.4) { const h = 3 * Math.sqrt(1 - (x / (5.5 * hw)) ** 2); G.px(x - 0.5, my + 0.3, h > 1.2 ? 0x7a1432 : ink, 0.9, h); G.px(x - 0.5, my + 0.3 + h, ink); } G.ell(0, my + 2.5, 2.8, 0.9, 0xf4607c); }
      for (let x = -w; x <= w; x += 0.4) G.px(x - 0.5, Y(x), ink);
      if (gr === 'smirk') { G.px(3.2, my + 1.2, C.white, 1.6, 1.8); G.px(mw - 1, Y(mw) - 0.8, K[1], 0.9, 1.6); } if (gr === 'fang') G.poly([[2.4, my + 1], [4.6, my + 1], [3.5, my + 3.2]], C.white); if (gr === 'buck') { G.px(-2, my + 1.2, C.white, 4, 2.2); G.px(-0.4, my + 1.2, 0xb8b0a8, 0.7, 2.2); }
      if (gr === 'tusk') for (const d of [-1, 1]) G.poly([[d * 5.8 - 1.5, my + 1.1], [d * 5.8 + 1.5, my + 1.1], [d * 6.4, my - 2.8]], R.bone[5]); if (gr === 'blep') { G.px(-3.6, my + 1, 0xf4607c, 3, 2); G.ell(-2.2, my + 3, 1.6, 1, 0xf4607c); G.px(-2.4, my + 1, 0xc83a5c, 0.8, 1.8); }
    }
    const O = plain ? G : roll(G, null, true); for (let k = 0; k < O.d.length; k++) if (O.d[k] >= 0 && H.d[k] >= 0) H.d[k] = O.d[k]; over(H, F);
    if (shape) { const f = (z: Ctx) => shape(z, 0, my, m); if (plain) piece(H, f); else { const N = roll(raw(H, f, false), null, true); edge(N); over(H, N); } }
    wear(H, 'face'); wear(H, 'eye');
  }
  if (!plain) wear(H, 'hback', 'front'); wear(H, 'head', plain ? 'all' : 'front');
  if (arm === 2 && dir < 3) piece(H, ({ P }) => { const F = recol ? K : (L.toes ?? K), E = eyes[1], x = E.x - 2.6, y = E.y + 5.4 - (p.flap ? 0.8 : 0), [sx, sy] = at(-8 * bw, -7 - DY - lift, 6); P.line(sx - 2, sy, x - 1.4, y + 1.4, K[3], 2.7); P.vol([[x, y, 2, 1.7]], F); for (const k of [-1, 0, 1]) P.ell(x + 0.6 + k * 1.6, y - 1.8 + Math.abs(k) * 0.5, 0.85, 1, F[4]); });
  // torre de coisas na cabeça: cada uma sabe a própria altura, então empilham sem se atravessar
  const base = hat ? '@' + hat : (L.acc === 'shroom' && has('mamae')) ? '' : '#' + L.acc, tower = [...(COSTUME[base]?.top ? [base] : []), ...parts.filter((k) => COSTUME[k]?.top)].sort((a, b) => (COSTUME[a].top!.o ?? 5) - (COSTUME[b].top!.o ?? 5)).slice(-4);
  let y = q.top - 3 * n; for (const k of tower) { const t = COSTUME[k].top!; if (t.wide) y = Math.min(y, -26.6 - (L.eye - 1) * 3); const yy = y; piece(H, (z) => t.d(z, yy), ink, 2.4 * n); y -= t.h; }
  return out;
}
const squash = (P: Pix, sq: number) => { if (!sq) return P; const N = new Pix(1, 1); N.w = P.w; N.h = P.h; N.ox = P.ox; N.oy = P.oy; N.s = P.s; N.d = new Int32Array(P.d.length).fill(-1); const kx = 1 + sq * 0.05, ky = 1 - sq * 0.065; for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) N.raw(x, y, P.at(Math.floor((x + 0.5 - P.ox) / kx + P.ox), Math.floor((y + 0.5 - P.oy) / ky + P.oy))); return N; };
const key = (i: number, p: Pose, s: number, hat: string, parts: string[]) => `${i}|${p.sq ?? 0}|${p.mouth ?? 0}|${p.blink ?? 0}|${p.dir ?? 0}|${p.arm ?? 0}|${p.legs ?? 0}|${p.throat ?? 0}|${p.eyes ?? 0}|${p.flap ?? 0}|${s}|${hat}|${parts.join()}`;
/** Sapo inteiro num sprite só (menus, NPCs, retratos). */
export function frog(i: number, p: Pose = {}, o: FrogOpt = {}): Sprite {
  const s = o.s ?? 1, hat = o.hat ?? '', parts = o.parts ?? [];
  return cached('sapo' + key(i, p, s, hat, parts), () => { const b = build(i, p, s, hat, parts), T = b.back; for (const L of [b.body, b.head]) for (let k = 0; k < T.d.length; k++) if (L.d[k] >= 0) T.d[k] = L.d[k]; return squash(T, p.sq ?? 0); });
}
/** Peças separadas, pro jogo animar a cabeça com mola em cima do corpo (e virar uma sem a outra). Cada camada só depende do que muda nela. */
const LC = new Map<string, Sprite>();
export function frogLayers(i: number, p: Pose, hd = p.dir ?? 0, o: FrogOpt = {}): FrogLayers {
  const hat = o.hat ?? '', parts = o.parts ?? [], air = p.legs === 1 ? 1 : 0, arm = p.arm ?? 0;
  const get = (l: Lay, q: Pose) => { const k = l + key(i, q, 1, hat, parts); let s = LC.get(k); if (!s) { if (LC.size > 1400) LC.clear(); LC.set(k, (s = build(i, q, 1, hat, parts, l)[l].sprite())); } return s; };
  return { back: get('back', { dir: p.dir, legs: air, flap: p.flap }), body: get('body', { dir: p.dir, legs: p.legs, flap: p.flap, arm }), head: get('head', { dir: hd, mouth: p.mouth, blink: p.blink, eyes: p.eyes, throat: p.throat, flap: p.flap, arm: arm === 2 ? 2 : 0 }) };
}
