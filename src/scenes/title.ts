import { app, type Scene } from '../app.ts';
import { beat, music, sfx, voice } from '../core/audio.ts';
import { input, menu, mouse } from '../core/input.ts';
import { S } from '../core/save.ts';
import { rp, V } from '../core/view.ts';
import { FROGS } from '../data/frogs.ts';
import { CREDITS } from '../data/story.ts';
import { frogOpen } from '../game/progress.ts';
import { frog } from '../gfx/frogs.ts';
import { drawLogo } from '../gfx/logo.ts';
import { C, css } from '../gfx/pal.ts';
import { spr } from '../gfx/pix.ts';
import { bigTree, ferns, HZ, lantern, lily, log, LOGX, LOGY, OF } from '../gfx/brejo.ts';
import { beam, board, gear, hand, notes, portraitBig, trinket, village } from '../gfx/capa.ts';
import { disc, fireflies, mist, pond, reeds } from '../gfx/scenery.ts';
import { text, tw } from '../gfx/text.ts';
import { dim, H, Nav, U, W, type G } from '../ui/kit.ts';
import { Dex, Options } from '../ui/meta.ts';
import { CoopMenu } from '../ui/coop.ts';
import { startCamp, resumeRun } from './play.ts';
import { Story } from './story.ts';
import { isDesktop, quitApp, toggleFull } from '../platform.ts';

class Credits { t = 0; muffle = false; frame(g: G, dt: number) { this.t += dt; dim(g, 0.82); CREDITS.forEach((l, i) => { const y = H - this.t * 26 + i * 18; if (y > -20 && y < H + 10) text(g, l, W / 2, y, { al: 'c', c: C.cream, hi: C.lime, f: i ? 'body' : 'big', out: C.ink }); }); return this.t > 24 || ((menu.ok || menu.back || mouse.click) && this.t > 0.4); } }

const X0 = 46, FX = 500, FY = LOGY, FS = 6, WELL = 338;
/** A banda do brejo. Quem ainda não foi liberado só espia. */
const PEEK = [[300, 286, 1.8], [240, 262, 1.4], [398, 262, 1.5], [276, 334, 2.2], [194, 336, 2], [214, 238, 1.1]] as const;
interface Item { s: string; sub?: string; k: string; f: () => void }
/** Marola em volta de quem está com o corpo na água. */
const ripple = (g: G, x: number, y: number, r: number, t: number) => { for (let i = 0; i < 3; i++) { const q = (t * 0.35 + i / 3) % 1, R = r + q * r * 0.7; g.globalAlpha = (1 - q) * 0.5; g.fillStyle = css(0x8ad0cc); for (let a = 0; a < 40; a++) { const A = (a / 40) * 6.283; if (Math.sin(A) > -0.35 && (a + i) % 5) g.fillRect(rp(x + Math.cos(A) * R), rp(y + Math.sin(A) * R * 0.22), 3, 1); } } g.globalAlpha = 1; };
const fleck = (g: G, x: number, y: number, w: number, h: number, c: number) => { g.fillStyle = css(c); g.fillRect(rp(x), rp(y), w, h); };
const back = (q: number) => 1 + 2.7 * (q - 1) ** 3 + 1.7 * (q - 1) ** 2;

interface St { nav: Nav; started: boolean; t: number; dip: number[]; tg: { x: number; y: number; k: number; hit: number }; go: null | (() => void); gt: number; poke: number; hunt: number; fed: number; still: number; kind: string; kt: number; sl: number; tilt: number; items(): Item[] }
export const title_: Scene & St = {
  k: 'title', wide: true, nav: new Nav(), started: false, t: 0, dip: [0, 0, 0, 0, 0, 0], tg: { x: 0, y: 0, k: 0, hit: 0 }, go: null, gt: 0, poke: 0, hunt: -1, fed: 0, still: 0, kind: '', kt: 0, sl: 0, tilt: 1,
  enter() { music('title'); this.t = 0; this.nav = new Nav(); app.world = null; this.go = null; this.tg.k = 0; this.hunt = -1; this.still = 0; this.kind = ''; if (this.started) this.tilt = 0.35; },
  frame(g, dt) {
    const top = !app.modals.length; this.t += dt; const t = app.t, px = (mouse.x / W - 0.5) * -12, won = S.st.wins > 0, bt = beat(), me = S.frog, pulse = Math.max(0, 1 - bt * 1.6), it = this.items(), n = this.nav, tg = this.tg;
    // câmera começa no céu e desce até a lagoa
    this.tilt = Math.max(0, this.tilt - dt / (this.started ? 0.9 : 2.4)); const ez = this.tilt * this.tilt * (3 - 2 * this.tilt), cy = ez * 150, fg = ez * 250;
    const sel = Math.max(0, Math.min(n.sel, it.length - 1)), kind = this.started ? it[sel].k : ''; if (kind !== this.kind) { this.kind = kind; this.kt = 0; } this.kt += dt; const play = kind === 'mochila';
    const pc = t % 17, peek = won ? 0 : pc < 1 ? pc : pc < 4 ? 1 : pc < 4.6 ? (4.6 - pc) / 0.6 : 0;
    pond(g, t, { moon: won, sign: !won, px, cy, mx: WELL, my: 62, mid: (b) => { village(b, t, px, cy, { well: won ? 0 : WELL, glow: play ? 1.7 : 1, peek }); if (!won) beam(b, t, OF + WELL + px * 0.8, HZ + cy + 4, 24 + cy * 0.2, (play ? 1.5 : 0.95) + pulse * 0.25); } });
    mist(g, t, 220 + cy); bats(g, t, cy);
    // peixe pula, faz arco e some
    { const q = (t + 3) % 6.4, k = Math.floor((t + 3) / 6.4), x0 = 150 + ((k * 97) % 210), y0 = 250 + ((k * 41) % 50), d = k & 1 ? -1 : 1; if (q < 1) { const X = x0 + d * q * 44, Y = y0 - Math.sin(q * Math.PI) * 34, a = Math.cos(q * Math.PI) * -1; for (let i = -7; i < 7; i++) { const h = i < -4 ? 3 - Math.abs(i + 6) + 1 : Math.round(3.4 * Math.sqrt(1 - ((i - 1) / 6.2) ** 2)), xx = X + i * d, yy = Y + i * a * 0.8; fleck(g, xx, yy - h - 1, 1, h * 2 + 2, C.ink); fleck(g, xx, yy - h, 1, h, 0x9ad4e8); fleck(g, xx, yy, 1, h, 0xf47c80); } fleck(g, X + 3 * d, Y + 3 * a * 0.8 - 2, 2, 2, C.ink); } if (q < 1.7) for (const [T0, X] of [[0, x0], [0.95, x0 + d * 44]] as const) { const u = (q - T0) / 0.7; if (u > 0 && u < 1) { ripple(g, X, y0, 6 + u * 14, t); for (let i = 0; i < 7; i++) fleck(g, X + (i - 3) * u * 7, y0 - Math.sin(u * 3.14) * (10 + ((i * 5) % 9)), 2, 2, i & 1 ? 0xdcfaff : 0x8ad0cc); } } }
    const L = FROGS.map((_, i) => i).filter((i) => i !== me);
    [5, 1, 2, 0, 3, 4].forEach((j) => {
      const [x, y0, s] = PEEK[j], i = L[j], y = y0 + cy * (0.9 + s * 0.35), open = frogOpen(i), X = x + px * (0.6 + s * 0.3), hov = top && Math.abs(mouse.x - X) < 14 * s && Math.abs(mouse.y - y + 14 * s) < 16 * s; if (y > H + 60) return; if (hov && mouse.click && this.dip[j] <= 0) { this.dip[j] = 1.6; voice(FROGS[i].voice); sfx('splash'); } this.dip[j] = Math.max(0, this.dip[j] - dt); const d = this.dip[j];
      if (open) { // músico em cima da vitória-régia (menos quem foi fazer dupla)
        if (kind === 'amigo' && i === (me === 0 ? 1 : 0)) { spr(g, lily(Math.round(17 * s), j % 3 === 0 ? 1 : 0), X, y + Math.sin(t * 1.4 + j)); return; }
        const b = Math.sin(t * 1.4 + j) * 1, ly = lily(Math.round(17 * s), j % 3 === 0 ? 1 : 0), f = (Math.floor(t * 3.4 + j) & 1), jump = d > 0 ? Math.abs(Math.sin((1.6 - d) * 5.9)) * 16 * Math.min(1, d) : 0, sing = Math.floor(t * 1.7 + j) % 4 === 0; ripple(g, X, y + 3, 17 * s, t + j * 0.4); spr(g, ly, X, y + b); spr(g, frog(i, { dir: 0, blink: (t * 0.31 + j * 0.27) % 1 < 0.03 ? 1 : 0, mouth: sing && i !== 1 && i !== 3 ? 1 : 0, throat: sing ? 1 : 0, sq: f }, { s }), X, y + b - jump); spr(g, gear(i, f, s), X + 5 * s, y + b - 2 * s - jump); if (sing) notes(g, t + j * 0.7, X, y - 30 * s, s * 0.8, [0xffe45c, 0x8fe0fa, 0xb8ea5a, 0xffb0c4][j % 4]); return;
      }
      const down = d > 0 ? Math.min(1, (1.6 - d) * 6, d * 3) : 0, up = (9 + Math.sin(t * 1.1 + j * 2) * 1.4) * s * (1 - down) + 1; ripple(g, X, y, 13 * s, t + j * 0.4); g.save(); g.beginPath(); g.rect(X - 60, y - 90, 120, 90); g.clip(); spr(g, frog(i, { dir: 0 }, { s }), X, y + 28.5 * s - up - 4 * s, { tint: '#0a1230', tintA: 1 });
      if (down < 0.5 && (t * 0.23 + j * 0.31) % 1 > 0.05) for (const q of [-1, 1]) { fleck(g, X + q * 8.4 * s - s, y - up + 2.4 * s, rp(2.4 * s), rp(1.6 * s), 0xffe45c); fleck(g, X + q * 8.4 * s - 0.4 * s, y - up + 2.4 * s, 1, rp(1.6 * s), 0x3a1c28); } g.restore(); g.globalAlpha = 0.5; fleck(g, X - 12 * s, y, rp(24 * s), 1, 0xa8e0d8); g.globalAlpha = 1;
    });
    fireflies(g, t);
    // arvorona, folhas caindo e o lampião balançando
    const tx0 = W + V.x - 52 + px * 1.3, ty0 = -4 + ez * 40; spr(g, bigTree(), tx0, ty0); const ow = t % 9; if (ow > 2 && ow < 7.4) { const o = ow < 2.2 || ow > 7.2 || (ow > 4.4 && ow < 4.52) ? 1 : 5; for (const e of [-4, 4]) { fleck(g, tx0 + 47 + e - 2, ty0 + 194 - o / 2, 4, o, 0xffb81c); if (o > 1) fleck(g, tx0 + 47 + e - (mouse.x < tx0 ? 2 : 0), ty0 + 193 - o / 2 + 1, 2, 3, C.ink); } }
    const wind = Math.sin(t * 1.1) * 0.09 + Math.sin(t * 2.7) * 0.03, lx = tx0 - 72, ly = ty0 + 66, lr = 24; for (let k = 0; k < lr; k += 1) fleck(g, lx + Math.sin(wind) * k, ly + k, 1, 1, 0x584450); const LX = lx + Math.sin(wind) * lr, LY = ly + lr, fl = 0.9 + Math.sin(t * 9) * 0.05 + Math.sin(t * 23) * 0.04; g.globalCompositeOperation = 'lighter'; for (const [r, a] of [[74, 0.05], [48, 0.07], [26, 0.12]]) { g.globalAlpha = a * fl; g.fillStyle = css(0xffa850); disc(g, LX, LY + 16, r); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; spr(g, lantern(), LX, LY, { rot: -wind }); for (let i = 0; i < 2; i++) { const a = t * (3.4 + i) + i * 2, mx = LX + Math.cos(a) * (15 + i * 6), my = LY + 16 + Math.sin(a * 1.3) * 11; fleck(g, mx - 1, my, 3, 1, 0xfff4d4); fleck(g, mx, my + 1, 1, 1, 0xc89468); }
    for (let i = 0; i < 7; i++) { const q = (t * 0.07 + i * 0.143) % 1, X = tx0 - 150 + i * 37 + Math.sin(q * 15 + i) * 15 - q * 34, Y = 24 + q * 300 + ez * 90; g.globalAlpha = Math.min(1, (1 - q) * 6); fleck(g, X, Y, Math.sin(q * 30 + i) > 0 ? 4 : 2, 2, i & 1 ? 0x5c9a5c : 0xb87440); } g.globalAlpha = 1;
    // o seu sapinho, enorme, debruçado no tronco
    this.poke -= dt; n.off = !top || !!this.go || this.tilt > 0.4; const y0 = S.run ? 160 : 172, st = 23, fx = FX + px * 1.6, lg = fg, hunting = this.hunt >= 0, sing = !hunting && bt < 0.4 && Math.floor(t * 0.42) % 3 === 0, brth = Math.sin(t * 1.7), open = (this.started && tg.k > 0.02 && !(hunting && this.hunt > 0.62 && this.hunt < 0.95)) || this.poke > 0, wow = this.poke > 0 || kind === 'tela', gulp = hunting && this.hunt > 0.62 && this.hunt < 0.95;
    const F = portraitBig(me, { mouth: open ? 2 : 0, blink: gulp || (!open && t % 3.7 < 0.13) ? 1 : 0, eyes: wow ? 2 : 0, throat: gulp ? 1 : sing && !open ? 2 : !open && brth > 0.75 ? 1 : 0 }, S.hat, FS), fy = FY + 32 + lg, hb = Math.round(brth * 1.4 - (sing ? 1 : 0) - (gulp ? Math.sin((this.hunt - 0.62) * 20) * 2 : 0)), cut = Math.round(F.c.height - 14 * FS);
    // respira: o corpo fica, a cabeça sobe e desce
    g.save(); g.beginPath(); g.rect(fx - 210, -60, 420, FY + 74 + lg); g.clip(); g.drawImage(F.c, rp(fx - F.ox), rp(fy - F.oy)); if (hb < 0) g.drawImage(F.c, 0, 0, F.c.width, cut, rp(fx - F.ox), rp(fy - F.oy) + hb, F.c.width, cut); g.restore();
    if (top && mouse.click && Math.hypot(mouse.x - fx, (mouse.y - FY + 70) * 0.9) < 72 && this.poke <= 0) { this.poke = 0.5; voice(FROGS[me].voice); sfx('croak'); }
    { const lgx = LOGX + px * 1.6; spr(g, log(), lgx, FY + lg); if (V.x) g.drawImage(log().c, 200, 0, 200, 100, rp(lgx + 398), rp(FY + lg - 34), 200, 100); for (const d of [-1, 1]) spr(g, hand(me), fx + d * 58 + (d > 0 ? 2 : 4), FY + 7 + lg + (hb < 0 ? 0 : 0.5), { flip: d > 0 }); // lesminha que não tem pressa
      const sq = (t * 2.2) % 260, sx = lgx + 336 - sq, sy = FY + 1 + lg + Math.sin((sx - lgx) * 0.021) * 3, shy = Math.abs(mouse.x - sx) < 26 && Math.abs(mouse.y - sy) < 26; if (sx > lgx + 250 || sx < lgx + 90) { for (const [r, c] of [[6, C.ink], [5, 0xc8566c]] as const) { g.fillStyle = css(c); disc(g, sx + 2, sy - 5, r); } fleck(g, sx, sy - 7, 3, 3, 0xff9aa4); fleck(g, sx + 3, sy - 4, 2, 2, 0x74162e); if (!shy) { const z = Math.round(Math.sin(t * 4)); fleck(g, sx - 10 - z, sy - 4, 16 + z, 5, C.ink); fleck(g, sx - 9 - z, sy - 3, 14 + z, 3, 0xf0d8a0); for (const e of [-8, -5]) { fleck(g, sx + e - z, sy - 9, 1, 6, 0xf0d8a0); fleck(g, sx + e - z - 1, sy - 11, 3, 3, C.ink); fleck(g, sx + e - z, sy - 10, 1, 1, C.white); } } } }
    // a mosca que ronda o sapo até virar lanche
    this.fed -= dt; const flx = fx - 118 + Math.sin(t * 1.3) * 40 + Math.sin(t * 5.1) * 5, fly = 222 + Math.sin(t * 1.9 + 1) * 20 + Math.cos(t * 6.3) * 4 + fg; if (this.fed <= 0 && !(hunting && this.hunt > 0.34)) { const f = Math.floor(t * 30) & 1; g.globalAlpha = 0.8; fleck(g, flx - 5, fly - 4 + f * 2, 4, 3 - f, 0xdcfaff); fleck(g, flx + 2, fly - 4 + f * 2, 4, 3 - f, 0xdcfaff); g.globalAlpha = 1; fleck(g, flx - 3, fly - 2, 6, 5, C.ink); fleck(g, flx - 2, fly - 1, 4, 3, 0x4a4470); fleck(g, flx - 2, fly - 1, 1, 1, 0xff5a4a); fleck(g, flx + 1, fly - 1, 1, 1, 0xff5a4a); }
    if (ez < 1) { g.save(); g.translate(0, fg * 1.1); reeds(g, t, -1); spr(g, ferns(), -V.x - 6 + px * 2.2, H + 6 + Math.sin(t * 0.8), { rot: Math.sin(t * 0.8) * 0.012 }); g.restore(); }
    drawLogo(g, X0 - 14, 26, t, mouse.x, mouse.y, Math.min(1, Math.max(0, (this.t - (this.started ? 0 : 1.1)) * 0.9)), pulse);
    if (!this.started) { if (this.t > 2.2 && Math.sin(t * 4) > -0.5) text(g, input.device === 'touch' ? 'Toque pra começar' : 'Aperte qualquer coisa', X0, 168, { f: 'big', c: C.cream, out: C.ink }); if (this.t > 2.2) text(g, 'Melhor com som. E com um amigo.', X0, 192, { c: U.soft, out: C.ink }); if (menu.any) { this.started = true; this.tilt = Math.min(this.tilt, 0.38); sfx('croak'); n.lock = 0.25; tg.k = 0; music(''); music('title'); } return; }
    if (!top) { n.its = n.prev = []; tg.k = Math.max(0, tg.k - dt * 7); this.hunt = -1; if (tg.k <= 0) return; } else n.begin(dt); const slide = Math.min(1, this.sl += dt * 2.2);
    // língua: solta a placa antiga, dispara na nova. De vez em quando larga tudo pra caçar a mosca
    const S2 = Math.min(n.sel, it.length - 1), ty = y0 + S2 * st + 9, bwid = Math.max(112, tw(it[S2].s, 'big') + 30 + (it[S2].sub ? tw(it[S2].sub!, 'tiny') + 8 : 0)), tx = X0 - 8 + bwid; if (tg.y !== ty) { tg.y = ty; tg.x = tx; tg.k = 0.3; tg.hit = 0; this.still = 0; this.hunt = -1; } this.still += dt;
    if (hunting) { const h0 = this.hunt; this.hunt += dt; if (h0 < 0.22 && this.hunt >= 0.22) sfx('tongue'); if (h0 < 0.62 && this.hunt >= 0.62) { sfx('gulp'); this.fed = 5; } if (this.hunt > 1.15) { this.hunt = -1; this.still = 0; tg.k = 1; tg.hit = 1; } } else if (top && !this.go && this.still > 6 && this.fed <= 0) this.hunt = 0;
    if (this.go) this.gt += dt; else if (top) { const k = tg.k; tg.k = Math.min(1, tg.k + dt * 7); if (k < 1 && tg.k >= 1) tg.hit = 1; } tg.hit = Math.max(0, tg.hit - dt * 4);
    const pull = this.go ? Math.min(1, this.gt / 0.3) ** 2 : 0, mxx = fx, myy = fy - 53 + (hb < 0 ? hb : 0), dx = pull * (mxx - tx + 40);
    if (top) it.forEach((o, i) => { const y = y0 + i * st, q = n.add(X0 - 14, y - 2, 192, st), hot = i === S2, u = Math.max(0, Math.min(1, slide * 2 - i * 0.14)), ox = (1 - back(u)) * -240, wob = hot ? tg.hit * Math.sin(this.t * 55) * 2.4 : 0; if (hot) { g.save(); g.translate(rp(X0 - 8 + dx + wob + ox), rp(y - 3 + pull * (myy - y - 8))); if (pull) { const z = 1 - pull * 0.75; g.scale(z, z); } spr(g, board(bwid), 0, 0, { rot: tg.hit * Math.sin(this.t * 40) * 0.02 }); text(g, o.s, 15, 6, { f: 'big', c: 0x54282c }); text(g, o.s, 15, 5, { f: 'big', c: 0xfff6d8, out: 0x3a1828 }); if (o.sub) text(g, o.sub, 21 + tw(o.s, 'big'), 8, { f: 'tiny', c: 0xffe45c, out: 0x3a1828 }); g.restore(); } else { const bob = Math.sin(t * 2 + i) * 0.5; text(g, o.s, X0 + ox, y + 2 + bob, { f: 'big', c: C.cream, out: C.ink, a: this.go ? 1 - pull : 1 }); if (o.sub) text(g, o.sub, X0 + 6 + tw(o.s, 'big') + ox, y + 5, { f: 'tiny', c: U.soft, out: C.ink }); } if (q.hit && !this.go) { sfx('tongue'); this.go = o.f; this.gt = 0; this.hunt = -1; } });
    let ax = tx + 2, ay = ty, k = tg.k; if (hunting) { const h = this.hunt; if (h < 0.22) k = 1 - h / 0.22; else if (h < 0.34) { ax = flx; ay = fly; k = (h - 0.22) / 0.12; } else if (h < 0.62) { ax = flx; ay = fly; k = Math.max(0, 1 - (h - 0.34) / 0.2); } else if (h < 0.95) k = 0; else k = (h - 0.95) / 0.2; }
    if (k > 0.01) { const ex = mxx + (ax - mxx) * k + dx * (pull ? 1 : 0), ey = myy + (ay - myy) * (k < 1 ? k ** 0.7 : 1) * (1 - pull), sag = (1 - pull) * (10 + Math.sin(t * 3) * 3) * k + tg.hit * Math.sin(this.t * 50) * 4; tongue(g, mxx, myy, ex, ey, sag, tg.hit, t); if (hunting && this.hunt > 0.34 && this.hunt < 0.6) { fleck(g, ex - 3, ey - 6, 6, 5, C.ink); fleck(g, ex - 2, ey - 5, 1, 1, 0xff5a4a); fleck(g, ex + 1, ey - 5, 1, 1, 0xff5a4a); } }
    if (kind === 'amigo' && top && !this.go) { const q = Math.min(1, this.kt * 3.4), o = me === 0 ? 1 : 0, s = portraitBig(o, { eyes: 2, mouth: Math.floor(t * 5) % 7 < 2 ? 1 : 0, blink: t % 2.9 < 0.12 ? 1 : 0 }, '', 3); g.save(); g.beginPath(); g.rect(LOGX - 40, -40, 200, FY + 45); g.clip(); spr(g, s, LOGX + 42 + px * 1.6, FY + 26 + (1 - back(q)) * 80 + Math.sin(t * 3) * 1.4 + lg); g.restore(); }
    // o treco de cada opção pula em cima do tronco
    if (kind && kind !== 'amigo' && top && !this.go) { const q = Math.min(1, this.kt * 3.6), f = kind === 'livro' ? (this.kt % 2.6 < 0.4 ? 1 + Math.min(3, Math.floor((this.kt % 2.6) * 10)) : 0) : Math.floor(t * (kind === 'radio' ? 6 : 3)) & 1, TX = LOGX + 44 + px * 1.6, TY = FY + 3 + lg + (1 - back(q)) * 46 - (q >= 1 && kind === 'radio' ? f : 0); g.save(); g.beginPath(); g.rect(TX - 60, -40, 120, FY + 44); g.clip(); spr(g, trinket(kind, f), TX, TY, { sx: 1 + Math.sin(q * 3.14) * 0.1, sy: 1 - Math.sin(q * 3.14) * 0.1 }); g.restore(); if (kind === 'radio') notes(g, t, TX, TY - 40, 1, 0xffe45c); if (kind === 'pipoca') for (let i = 0; i < 4; i++) { const u = (t * 1.1 + i * 0.25) % 1; fleck(g, TX + (i - 1.5) * u * 18, TY - 42 - Math.sin(u * 3.14) * 17, 4, 3, 0xffe9a8); fleck(g, TX + (i - 1.5) * u * 18, TY - 42 - Math.sin(u * 3.14) * 17, 2, 2, 0xffffff); } }
    if (this.go && this.gt > 0.34) { const f = this.go; this.go = null; this.gt = 0; tg.k = 0; sfx('gulp'); f(); }
    text(g, 'v1.3', W + V.x - 6, H - 11, { al: 'r', f: 'tiny', c: 0xb08870, out: C.ink });
  },
  items(): Item[] {
    const nw = S.achNew.length, L: Item[] = [{ k: 'mochila', s: S.intro ? 'Acampamento' : 'Jogar', f: () => (S.intro ? startCamp() : app.to(new Story('intro', () => startCamp()))) }, { k: 'amigo', s: 'Com um Amigo', f: () => void app.push(new CoopMenu()) }, { k: 'livro', s: 'Brejopédia', sub: nw ? `${nw} novidade${nw > 1 ? 's' : ''}` : undefined, f: () => void app.push(new Dex(nw ? 0 : 1)) }, { k: 'radio', s: 'Opções', f: () => void app.push(new Options(toggleFull)) }, { k: 'pipoca', s: 'Créditos', f: () => void app.push(new Credits()) }, isDesktop ? { k: 'mala', s: 'Sair', f: quitApp } : { k: 'tela', s: 'Tela cheia', f: toggleFull }];
    if (S.run) L.unshift({ k: 'mochila', s: 'Continuar', sub: `${FROGS[S.run.frog].n} · andar ${S.run.floor + 1}`, f: () => app.to({ k: 'x', frame() {}, enter: resumeRun }) }); return L;
  },
};
/** Língua com volume: contorno, sombra, brilho, papilas e ponta em gota. */
function tongue(g: G, x0: number, y0: number, x1: number, y1: number, sag: number, hit: number, t: number) {
  const N = Math.max(12, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2)), P: [number, number, number][] = []; for (let i = 0; i <= N; i++) { const q = i / N; P.push([x0 + (x1 - x0) * q, y0 + (y1 - y0) * q + Math.sin(q * Math.PI) * sag, 3.6 * (1 - 0.3 * Math.sin(q * Math.PI)) + Math.max(0, 0.2 - q) * 14 + Math.max(0, q - 0.93) * 34]); }
  for (const [d, c, oy] of [[1.6, C.ink, 0], [0, U.tongueD, 0], [-0.9, U.tongue, -0.7]] as const) { g.fillStyle = css(c); for (let i = 0; i < P.length; i++) { const [x, y, r] = P[i]; /* a raiz se funde com a língua de dentro da boca, sem corte */ if (d > 1 ? i < 7 : i < 3) continue; const z = Math.max(1, r + d); g.fillRect(rp(x - z), rp(y - z + oy), rp(z * 2), rp(z * 2)); } disc(g, x1, y1 + oy, 6.5 + d + hit); if (d <= 0) { disc(g, x0 - 2, y0 + 1 + oy, 6.5 + d); disc(g, x0 + 2, y0 + 5 + oy, 8 + d); } }
  g.fillStyle = css(0xffa4b4); P.forEach(([x, y, r], i) => { if ((i + Math.floor(t * 6)) % 9 < 5) g.fillRect(rp(x), rp(y - r * 0.6), 2, 1); }); g.fillStyle = css(0x8a2448); P.forEach(([x, y, r], i) => { if (i % 5 === 2) g.fillRect(rp(x), rp(y + r * 0.2), 1, 1); }); fleck(g, x1 - 4, y1 - 5, 4, 2, 0xffd4dc); fleck(g, x1 - 4, y1 - 3, 2, 2, 0xffb0c0);
}
const bats = (g: G, t: number, cy: number) => { for (let i = 0; i < 5; i++) { const x = ((t * (15 + i * 3) + i * 190) % 900) - 130, y = 96 + i * 13 + Math.sin(t * 1.4 + i * 2) * 11 + cy * 0.3, u = Math.sin(t * 13 + i) > 0 ? 1 : -1; g.fillStyle = css(0x07061a); g.fillRect(rp(x - 1), rp(y - 1), 3, 3); for (const d of [-1, 1]) for (let k = 1; k < 6; k++) g.fillRect(rp(x + d * k), rp(y - (k < 3 ? k : 5 - k) * u), 1, 2); } };
