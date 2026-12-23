import { FONTS, type FontData } from './fontdata.ts';
import { mk } from './pix.ts';
import { C, css } from './pal.ts';

// Fonte "body" desenhada à mão pro jogo: 5x7, linhas em hexa, bit 0x10 = coluna da esquerda.
const HAND: Record<string, string> = {
  A: '0E11111F111111', B: '1E11111E11111E', C: '0E11101010110E', D: '1E11111111111E', E: '1F10101E10101F', F: '1F10101E101010',
  G: '0E11101711110F', H: '1111111F111111', I: '1C08080808081C', J: '0702020202120C', K: '11121418141211', L: '1010101010101F',
  M: '111B1515111111', N: '11191915131311', O: '0E11111111110E', P: '1E11111E101010', Q: '0E11111115120D', R: '1E11111E141211',
  S: '0F10100E01011E', T: '1F040404040404', U: '1111111111110E', V: '11111111110A04', W: '1111111515150A', X: '11110A040A1111',
  Y: '11110A04040404', Z: '1F01020408101F',
  0: '0E11131519110E', 1: '0818080808081C', 2: '0E11010608101F', 3: '0E11010601110E', 4: '02060A121F0202', 5: '1F101E0101110E',
  6: '0608101E11110E', 7: '1F010204080808', 8: '0E11110E11110E', 9: '0E11110F01020C',
  a: '00000C020E120E', b: '10101C1212121C', c: '00000E1010100E', d: '02020E1212120E', e: '00000C121E100E', f: '0C101C10101010',
  g: '00000E1212120E020C', h: '10101C12121212', i: '10001010101010', j: '0800080808080808' + '10', k: '10101214181412', l: '10101010101008',
  m: '00001A15151515', n: '00001C12121212', o: '00000C1212120C', p: '00001C1212121C1010', q: '00000E1212120E0202', r: '00001418101010',
  s: '00000E100C021C', t: '10101C1010100C', u: '0000121212120E', v: '00001111110A04', w: '0000111115150A', x: '000012120C1212',
  y: '0000121212120E020C', z: '00001E0408101E', 'ı': '00001010101010',
  '.': '00000000000010', ',': '0000000000080810', '!': '10101010100010', '?': '0E110106040004', ':': '00001000001000', ';': '0000080000080810',
  '-': '0000001C000000', '+': '0004041F040400', '/': '02020404081010', '(': '08101010101008', ')': '10080808080810', '[': '18101010101018',
  ']': '18080808080818', "'": '10100000000000', '"': '14140000000000', '%': '191A020408 0B13'.replace(' ', ''), '*': '000A041F040A00', '=': '00001C001C0000',
  '<': '00040810080400', '>': '00100804081000', _: '0000000000001F', '#': '0A1F0A0A1F0A00', '&': '0C12140815120D', $: '040F140E051E04',
  '·': '00000010000000', '•': '00001818000000', '…': '00000000000015', '–': '0000001E000000', '—': '0000001F000000', '×': '00110A040A1100',
  '°': '08140800000000', 'º': '0C12120C001E00', 'ª': '0E120E001E0000', '“': '0A141400000000', '”': '0A0A1400000000', '‘': '08100000000000', '’': '08081000000000', '~': '00000815020000', '|': '10101010101010',
  '^': '040A1100000000', '@': '0E11171517100E', '♥': '000A1F1F0E0400', '★': '04041F0E1B1100', '▲': '00040E0E1F0000', '▼': '00001F0E0E0400', '►': '00181C1E1C1800', '◄': '00060E1E0E0600',
  '¿': '0400040810110E', '¡': '10001010101010',
};
const ACC: Record<string, [number, number]> = { '´': [0x04, 0x08], '`': [0x08, 0x04], '~': [0x0a, 0x14], '^': [0x04, 0x0a], '¨': [0x00, 0x0a] };
const COMPOSE = 'á´aà`aâ^aã~aé´eê^eí´ıó´oô^oõ~oú´uü¨uñ~nÁ´AÀ`AÂ^AÃ~AÉ´EÊ^EÍ´IÓ´OÔ^OÕ~OÚ´UÜ¨UÑ~N';

function buildBody(): FontData {
  const gl: FontData['gl'] = { ' ': [3, 0, ''] };
  const add = (ch: string, rows: number[]) => { // rows: 12 linhas (3 acima + 7 + 2 abaixo)
    let or = 0; rows.forEach((r) => (or |= r));
    let l = 0, r = 4; while (!((or >> (4 - l)) & 1)) l++; while (!((or >> (4 - r)) & 1)) r--;
    const w = r - l + 1;
    gl[ch] = [w + 1, 0, rows.map((v) => { let o = 0; for (let i = 0; i < w; i++) if ((v >> (4 - l - i)) & 1) o |= 1 << i; return o.toString(36); }).join(',')];
  };
  const rowsOf = (ch: string) => {
    const h = HAND[ch], r = [0, 0, 0]; for (let i = 0; i < 9; i++) r.push(parseInt(h.slice(i * 2, i * 2 + 2) || '0', 16)); return r;
  };
  for (const ch in HAND) add(ch, rowsOf(ch));
  for (let i = 0; i < COMPOSE.length; i += 3) {
    const [ch, ac, b] = COMPOSE.slice(i, i + 3), r = rowsOf(b), up = b === b.toUpperCase() && b !== 'ı';
    let [p, q] = ACC[ac]; if (b === 'ı') { p = 8; q = 0x10; } else if (b === 'I') { p = 4; q = 8; } else if (!up && ac === '^') { p = 0x08; q = 0x14; }
    r[up ? 0 : 2] |= p; r[up ? 1 : 3] |= q; add(ch, r);
  }
  for (const [ch, b] of [['ç', 'c'], ['Ç', 'C']]) { const r = rowsOf(b); r[10] = 4; r[11] = 8; add(ch, r); }
  return { h: 12, base: 10, gl };
}

export type FontName = 'tiny' | 'body' | 'big';
const F: Record<FontName, FontData> = { tiny: FONTS.tiny, big: FONTS.big, body: buildBody() };

interface Atlas { c: HTMLCanvasElement; pos: Map<string, number>; cell: number; h: number }
const atlases = new Map<string, Atlas>();
/** Atlas por cor; com contorno opcional já assado. */
function atlas(f: FontName, col: number, out: number): Atlas {
  const k = f + col + '|' + out; let a = atlases.get(k); if (a) return a;
  const fd = F[f], ks = Object.keys(fd.gl), cell = f === 'big' ? 22 : 12, h = fd.h + 3;
  const [c, g] = mk(ks.length * cell, h), pos = new Map<string, number>();
  ks.forEach((ch, i) => {
    pos.set(ch, i * cell); const bits = fd.gl[ch][2]; if (!bits) return;
    const pts: number[][] = [];
    bits.split(',').forEach((r, y) => { const v = parseInt(r, 36); for (let x = 0; x < 21; x++) if ((v >> x) & 1) pts.push([x, y]); });
    if (out >= 0) {
      g.fillStyle = css(out);
      for (const [x, y] of pts) g.fillRect(i * cell + x, y, 3, f === 'tiny' ? 3 : 4);
    }
    g.fillStyle = css(col); for (const [x, y] of pts) g.fillRect(i * cell + x + 1, y + 1, 1, 1);
  });
  atlases.set(k, (a = { c, pos, cell, h })); return a;
}

export interface TextOpt { f?: FontName; c?: number; out?: number; al?: 'l' | 'c' | 'r'; hi?: number; a?: number; wave?: number; t?: number; sp?: number }
const DEF = '?';
export function tw(s: string, f: FontName = 'body', sp = 0): number {
  let w = 0; const gl = F[f].gl; for (const ch of s) if (ch !== '*') w += (gl[ch] ?? gl[DEF])[0] + sp; return w - (f === 'big' ? 0 : 1);
}
export const lh = (f: FontName = 'body') => (f === 'big' ? 19 : f === 'body' ? 11 : 8);

/** Escreve texto. y = topo das maiúsculas. *asteriscos* pintam com a cor `hi`. */
export function text(g: CanvasRenderingContext2D, s: string, x: number, y: number, o: TextOpt = {}) {
  const f = o.f ?? 'body', fd = F[f], sp = o.sp ?? 0;
  if (o.al === 'c') x -= tw(s, f, sp) / 2; else if (o.al === 'r') x -= tw(s, f, sp);
  x = Math.round(x); y = Math.round(y) - (f === 'body' ? 3 : f === 'big' ? 5 : 3);
  const A = atlas(f, o.c ?? C.white, o.out ?? -1), B = o.hi !== undefined ? atlas(f, o.hi, o.out ?? -1) : A;
  const a0 = g.globalAlpha; if (o.a !== undefined) g.globalAlpha = a0 * o.a;
  let hi = false, i = 0;
  for (const ch of s) {
    if (ch === '*') { hi = !hi; continue; }
    const at = hi ? B : A, k = fd.gl[ch] ? ch : DEF, q = fd.gl[k], w = Math.min(at.cell, q[0] + 5);
    const dy = o.wave ? Math.round(Math.sin((o.t ?? 0) * 5 + i * 0.6) * o.wave) : 0;
    if (q[2]) g.drawImage(at.c, at.pos.get(k)!, 0, w, at.h, x + q[1] - 1, y - 1 + dy, w, at.h);
    x += q[0] + sp; i++;
  }
  g.globalAlpha = a0;
}
export function wrap(s: string, w: number, f: FontName = 'body'): string[] {
  const out: string[] = [];
  for (const par of s.split('\n')) {
    let l = '';
    for (const word of par.split(' ')) {
      const t = l ? l + ' ' + word : word;
      if (l && tw(t, f) > w) { out.push(l); l = word; } else l = t;
    }
    out.push(l);
  }
  let open = false; // mantém *destaque* aberto entre linhas
  return out.map((l) => { let r = open ? '*' + l : l; if ((l.match(/\*/g)?.length ?? 0) % 2) open = !open; if (open) r += '*'; return r; });
}
export function para(g: CanvasRenderingContext2D, s: string, x: number, y: number, w: number, o: TextOpt = {}): number {
  const ls = wrap(s, w, o.f); ls.forEach((l, i) => text(g, l, x, y + i * lh(o.f), o)); return ls.length * lh(o.f);
}
