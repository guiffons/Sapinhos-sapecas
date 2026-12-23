// Folha de sprites pra revisar a arte: http://localhost:3000/sheet.html#frogs
import { frog, LOOKS, HAT_IDS } from '../src/gfx/frogs.ts';
import { mob, boss, MOB_ART } from '../src/gfx/mobs.ts';
import { icon, ICON_IDS } from '../src/gfx/icons.ts';
import { prop } from '../src/gfx/props.ts';
import { paintRoom, BIOMES } from '../src/gfx/tiles.ts';
import { spr } from '../src/gfx/pix.ts';
import { text } from '../src/gfx/text.ts';
const cv = document.getElementById('c') as HTMLCanvasElement, K = 3;
cv.width = 420; cv.height = 300; cv.style.width = cv.width * K + 'px';
const g = cv.getContext('2d')!;
const page = location.hash.slice(1) || 'frogs';
const pages: Record<string, () => void | Promise<void>> = {
  frogs() {
    LOOKS.forEach((_, i) => spr(g, frog(i), 24 + i * 41, 50));
    LOOKS.forEach((_, i) => spr(g, frog(i, { back: true, sq: 1 }), 24 + i * 41, 98));
    [{ sq: 2 }, { sq: -2, legs: 1 }, { mouth: 2 }, { mouth: 1 }, { throat: 2 }, { eyes: 1 }, { eyes: 2 }, { eyes: 3 }, { eyes: 4 }, { blink: 1 }].forEach((p, i) => spr(g, frog(0, p), 24 + i * 41, 146));
    HAT_IDS.forEach((h, i) => spr(g, frog(0, {}, { hat: h }), 24 + i * 41, 198));
    (['f_cururu', 'asas', 'olho', 'dente', 'f_lesma', 'esporos', 'baba', 'pulochoque', 'coroa', 'casca'] as const).forEach((h, i) => spr(g, frog(0, {}, { parts: [h] }), 24 + i * 41, 246));
    text(g, 'Olá! Ação, coração, ÊXITO às 3h: *R$ 5,00* (50%) "é" jpqgy ♥★▲ Íí Üü', 6, 262, { hi: 0xffd21c });
    text(g, 'SAPINHOS à solta! Ação 123', 6, 280, { f: 'big', out: 0x1a1020 }); text(g, 'pequenininho: ação é tudo +1', 230, 284, { f: 'tiny' });
  },
  icons() { ICON_IDS.forEach((k, i) => { const x = 20 + (i % 13) * 31, y = 18 + ((i / 13) | 0) * 40; spr(g, icon(k), x, y); text(g, k.slice(0, 8), x, y + 14, { f: 'tiny', al: 'c' }); }); },
  props() { const L: [string, number][] = [['rock', 0], ['rock', 2], ['rock', 4], ['stump', 0], ['pot', 0], ['crate', 0], ['barrel', 0], ['tnt', 0], ['crystal', 0], ['bigshroom', 0], ['pillar', 0], ['statue', 0], ['bones', 0], ['torch', 0], ['lantern', 0], ['chest', 0], ['chest', 1], ['chest', 2], ['chest', 3], ['well', 0], ['cauldron', 1], ['dummy', 0], ['runestone', 0], ['mirror', 0], ['board', 0], ['fire', 0], ['tent', 0], ['shrine', 0], ['gate', 0], ['gate', 3], ['hole', 0], ['stall', 0], ['heart', 0], ['gold', 1], ['larva', 0], ['dna', 0], ['web', 0], ['spike', 1], ['spike', 2], ['moon', 0]]; let x = 6, y = 66, m = 0; for (const [k, v] of L) { const s = prop(k, 1, v); if (x + s.c.width > 416) { x = 6; y += 72; } spr(g, s, x + s.ox, y); x += s.c.width + 3; m = Math.max(m, y); } },
  ...Object.fromEntries(BIOMES.map((b, bi) => ['room' + bi, () => { const gw = 42, gh = 28, G = new Uint8Array(gw * gh); for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { let t = x < 3 || y < 4 || x > gw - 4 || y > gh - 4 ? 1 : 0; if (x > 8 && x < 14 && y > 8 && y < 12) t = 2; if (x > 18 && x < 22 && y > 6 && y < 10) t = 1; if (x > 14 && x < 21 && y > 13 && y < 17) t = 2; G[y * gw + x] = t; } const t0 = performance.now(); const r = paintRoom(b, G, gw, gh, 77 + bi); console.log('sala', bi, Math.round(performance.now() - t0) + 'ms'); g.drawImage(r.c, 0, 0); spr(g, frog(bi), 120, 200); b.props.forEach((p, i) => spr(g, prop(p, 0, bi), 180 + i * 50, 230)); }])),
  mobs() { Object.keys(MOB_ART).forEach((k, i) => { const x = 24 + (i % 9) * 45, y = 44 + ((i / 9) | 0) * 140; spr(g, mob(k, 0), x, y); spr(g, mob(k, 1, 0), x, y + 44); spr(g, mob(k, 1, 1), x, y + 88); text(g, k, x, y + 92, { f: 'tiny', al: 'c' }); }); },
  boss1() { spr(g, boss('B0', 0, 0), 70, 100); spr(g, boss('B0', 1, 1), 200, 100); spr(g, boss('B1', 0, 0), 330, 100); spr(g, boss('B1', 1, 1), 70, 230); spr(g, boss('B2', 0, 0), 190, 220); spr(g, boss('B2', 0, 1), 280, 220); spr(g, boss('B2s', 0, 0), 340, 200); spr(g, boss('B2s', 0, 1), 385, 200); },
  boss2() { spr(g, boss('B3', 0, 0), 70, 110); spr(g, boss('B3', 0, 1), 210, 110); spr(g, boss('B4', 0, 0), 345, 125); spr(g, boss('B4', 0, 1), 75, 260); spr(g, boss('B4', 0, 2), 215, 260); spr(g, boss('B4', 0, 3), 350, 260); },
  big() { [0, 2, 4, 7].forEach((l, i) => spr(g, frog(l, {}, { s: 2.6 }), 60 + i * 100, 130)); [1, 3, 5, 6].forEach((l, i) => spr(g, frog(l, { mouth: i % 3 }, { s: 2.6 }), 60 + i * 100, 270)); },
};
await pages[page]?.();
document.title = 'ok';
