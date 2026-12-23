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
import { disc, fireflies, mist, pond, reeds, trunk } from '../gfx/scenery.ts';
import { text, tw } from '../gfx/text.ts';
import { box, dim, H, Nav, U, W, type G } from '../ui/kit.ts';
import { Dex, Options } from '../ui/meta.ts';
import { CoopMenu } from '../ui/coop.ts';
import { startCamp, resumeRun } from './play.ts';
import { Story } from './story.ts';
import { isDesktop, quitApp, toggleFull } from '../platform.ts';

class Credits { t = 0; muffle = false; frame(g: G, dt: number) { this.t += dt; dim(g, 0.82); CREDITS.forEach((l, i) => { const y = H - this.t * 26 + i * 18; if (y > -20 && y < H + 10) text(g, l, W / 2, y, { al: 'c', c: C.cream, hi: C.lime, f: i ? 'body' : 'big', out: C.ink }); }); return this.t > 24 || ((menu.ok || menu.back || mouse.click) && this.t > 0.4); } }

const X0 = 46, FX = 492, FY = 318, FS = 6;
/** Sapinhos de tocaia: só os olhos pra fora d'água. */
const PEEK = [[322, 236, 1.5], [390, 250, 1.7], [448, 232, 1.2], [246, 304, 2.1], [352, 324, 2.5], [288, 268, 1.8]] as const;
interface Item { s: string; sub?: string; f: () => void }
/** Marola em volta de quem está com o corpo na água. */
const ripple = (g: G, x: number, y: number, r: number, t: number) => { for (let i = 0; i < 3; i++) { const q = (t * 0.35 + i / 3) % 1, R = r + q * r * 0.7; g.globalAlpha = (1 - q) * 0.5; g.fillStyle = css(0x8ad0cc); for (let a = 0; a < 40; a++) { const A = (a / 40) * 6.283; if (Math.sin(A) > -0.35 && (a + i) % 5) g.fillRect(rp(x + Math.cos(A) * R), rp(y + Math.sin(A) * R * 0.22), 3, 1); } } g.globalAlpha = 1; };

export const title_: Scene & { nav: Nav; started: boolean; t: number; dip: number[]; tg: { x: number; y: number; k: number; hit: number }; go: null | (() => void); gt: number; poke: number; items(): Item[] } = {
  k: 'title', wide: true, nav: new Nav(), started: false, t: 0, dip: [0, 0, 0, 0, 0, 0], tg: { x: 0, y: 0, k: 0, hit: 0 }, go: null, gt: 0, poke: 0,
  enter() { music('title'); this.t = 0; this.nav = new Nav(); app.world = null; this.go = null; this.tg.k = 0; },
  frame(g, dt) {
    const top = !app.modals.length; this.t += dt; const t = app.t, px = (mouse.x / W - 0.5) * -14, won = S.st.wins > 0, bt = beat(), me = S.frog, sing = bt < 0.45; pond(g, t, { moon: won, sign: !won, px, mx: 372, my: 66 }); mist(g, t, 216);
    // plateia: um pra cada sapinho que não é o seu
    const L = FROGS.map((_, i) => i).filter((i) => i !== me);
    PEEK.forEach(([x, y, s], j) => {
      const i = L[j], open = frogOpen(i), X = x + px * (0.6 + s * 0.3), hov = top && Math.abs(mouse.x - X) < 14 * s && Math.abs(mouse.y - y + 8 * s) < 12 * s; if (hov && mouse.click && this.dip[j] <= 0) { this.dip[j] = 1.6; voice(FROGS[i].voice); sfx('splash'); } this.dip[j] = Math.max(0, this.dip[j] - dt);
      const d = this.dip[j], down = d > 0 ? Math.min(1, (1.6 - d) * 6, d * 3) : 0, up = (9 + Math.sin(t * 1.1 + j * 2) * 1.4 + (open && sing && Math.floor(t * 2 + j) % 6 === 0 ? 3 : 0)) * s * (1 - down) + 1; ripple(g, X, y, 13 * s, t + j * 0.4);
      const dir = mouse.x < X - 60 ? { dir: 1, flip: true } : mouse.x > X + 60 ? { dir: 1, flip: false } : { dir: 0, flip: false }; g.save(); g.beginPath(); g.rect(X - 60, y - 90, 120, 90); g.clip(); spr(g, frog(i, { dir: dir.dir, blink: open && (t * 0.31 + j * 0.27) % 1 < 0.03 ? 1 : 0 }, { s }), X, y + 28.5 * s - up - 4 * s, open ? { flip: dir.flip } : { flip: dir.flip, tint: '#071420', tintA: 1 });
      if (!open && down < 0.5 && (t * 0.23 + j * 0.31) % 1 > 0.05) { g.fillStyle = css(0xffe45c); for (const q of [-1, 1]) g.fillRect(rp(X + q * 8.4 * s - s), rp(y - up + 2.4 * s), rp(2.2 * s), rp(1.4 * s)); } g.restore(); g.globalAlpha = 0.5; g.fillStyle = css(0xa8e0d8); g.fillRect(rp(X - 12 * s), y, rp(24 * s), 1); g.globalAlpha = 1;
    });
    trunk(g, t, 1, px); fireflies(g, t);
    // o seu sapinho, enorme, com a boca apontada pro menu
    const wake = Math.min(1, this.t * 1.4), it = this.items(), n = this.nav, tg = this.tg; this.poke -= dt; n.off = !top || !!this.go; const y0 = S.run ? 160 : 172, bw = 172, st = 22;
    const look = !this.started || !top ? (mouse.x < FX - 70 ? 1 : 0) : 1, rise = (1 - (1 - wake) ** 3) * 1, chew = this.gt > 0, bob = Math.sin(t * 1.4) * 1.5 + (sing ? -2 : 0), fy = FY + 34 + (1 - rise) * 130 + bob, fx = FX + px * 1.6; ripple(g, fx, FY, 88, t);
    const open = (this.started && tg.k > 0.02) || this.poke > 0; g.save(); g.beginPath(); g.rect(fx - 200, -40, 400, FY + 40); g.clip(); spr(g, frog(me, { dir: look, mouth: open ? 2 : 0, blink: !open && t % 3.7 < 0.13 ? 1 : 0, eyes: this.poke > 0 ? 2 : 0 }, { s: FS, hat: S.hat }), fx, fy, { flip: look === 1, sy: 1 + Math.sin(t * 2.8) * 0.008 }); g.restore();
    g.globalAlpha = 0.55; g.fillStyle = css(0xa8e0d8); g.fillRect(rp(fx - 84), FY, 168, 1); g.globalAlpha = 0.24; for (let i = 0; i < 12; i++) { const w = 74 - i * 4 + Math.sin(t * 2 + i) * 6; g.fillStyle = css(0x0a1c28); g.fillRect(rp(fx - w), FY + 1 + i * 2, rp(w * 2), 1); } g.globalAlpha = 1;
    if (top && mouse.click && Math.hypot(mouse.x - fx, (mouse.y - FY + 70) * 0.9) < 72 && this.poke <= 0) { this.poke = 0.5; voice(FROGS[me].voice); sfx('croak'); }
    reeds(g, t, 1); reeds(g, t, -1); drawLogo(g, X0 - 14, 26, t, mouse.x, mouse.y, Math.min(1, this.t * 0.9));
    if (!this.started) { if (Math.sin(t * 4) > -0.5) text(g, input.device === 'touch' ? 'Toque pra começar' : 'Aperte qualquer coisa', X0, 168, { f: 'big', c: C.cream, out: C.ink }); text(g, 'Melhor com som. E com um amigo.', X0, 192, { c: U.soft, out: C.ink }); if (menu.any && this.t > 0.3) { this.started = true; sfx('croak'); n.lock = 0.25; tg.k = 0; music(''); music('title'); } return; }
    if (!top) { n.its = n.prev = []; tg.k = Math.max(0, tg.k - dt * 7); return; } n.begin(dt);
    // língua: solta o item antigo, dispara no novo
    const sel = Math.min(n.sel, it.length - 1), ty = y0 + sel * st + 9, tx = X0 + Math.max(96, tw(it[sel].s, 'big') + 20 + (it[sel].sub ? tw(it[sel].sub!, 'tiny') + 8 : 0)); if (tg.y !== ty) { tg.y = ty; tg.x = tx; tg.k = 0.35; tg.hit = 0; } if (this.go) { this.gt += dt; } else { const k = tg.k; tg.k = Math.min(1, tg.k + dt * 9); if (k < 1 && tg.k >= 1) tg.hit = 1; } tg.hit = Math.max(0, tg.hit - dt * 5);
    const pull = this.go ? Math.min(1, this.gt / 0.26) ** 2 : 0, mxx = fx - 54, myy = fy - 47, dx = pull * (mxx - tx + 40);
    it.forEach((o, i) => { const y = y0 + i * st, q = n.add(X0 - 14, y - 2, bw + 20, st), hot = i === sel, wob = hot ? tg.hit * Math.sin(this.t * 60) * 2 : 0; if (hot) { const w = tx - X0 + 12, X = X0 - 8 + dx + wob, Y = y - 2 + pull * (myy - y - 8); g.save(); g.translate(rp(X), rp(Y)); if (pull) { const z = 1 - pull * 0.75; g.scale(z, z); } box(g, -1, -1, w + 2, 24, C.ink, 4); box(g, 0, 0, w, 20, C.cream, 4); text(g, o.s, 8, 4, { f: 'big', c: C.ink }); if (o.sub) text(g, o.sub, 14 + tw(o.s, 'big'), 7, { f: 'tiny', c: 0x7a6a60 }); g.restore(); } else { text(g, o.s, X0, y + 2, { f: 'big', c: C.cream, out: C.ink, a: this.go ? 1 - pull : 1 }); if (o.sub) text(g, o.sub, X0 + 6 + tw(o.s, 'big'), y + 5, { f: 'tiny', c: U.soft, out: C.ink }); } if (q.hit && !this.go) { sfx('tongue'); this.go = o.f; this.gt = 0; } });
    const ex = mxx + (tx + 4 - mxx) * tg.k + dx * (pull ? 1 : 0), ey = myy + (ty - myy) * (tg.k < 1 ? tg.k ** 0.7 : 1) * (1 - pull), sag = (1 - pull) * (10 + Math.sin(t * 3) * 3) * tg.k; for (const [r, c] of [[5, C.ink], [3.6, U.tongueD], [3, U.tongue]] as const) { g.fillStyle = css(c); const N = 70; for (let i = 0; i <= N; i++) { const q = i / N, X = mxx + (ex - mxx) * q, Y = myy + (ey - myy) * q + Math.sin(q * Math.PI) * sag, z = r * (1 - 0.25 * Math.sin(q * Math.PI)) + Math.max(0, 0.14 - q) * 16; g.fillRect(rp(X - z), rp(Y - z), rp(z * 2), rp(z * 2)); } disc(g, ex, ey, r + 3 + tg.hit); } g.fillStyle = css(0xffb0c0); g.fillRect(rp(ex - 3), rp(ey - 4), 4, 2);
    if (this.go && this.gt > 0.3) { const f = this.go; this.go = null; this.gt = 0; tg.k = 0; sfx('gulp'); f(); } void chew;
    text(g, 'v1.1', W + V.x - 6, H - 11, { al: 'r', f: 'tiny', c: 0x6a9098 });
  },
  items(): Item[] {
    const nw = S.achNew.length, L: Item[] = [{ s: S.intro ? 'Acampamento' : 'Jogar', f: () => (S.intro ? startCamp() : app.to(new Story('intro', () => startCamp()))) }, { s: 'Com um Amigo', f: () => void app.push(new CoopMenu()) }, { s: 'Brejopédia', sub: nw ? `${nw} novidade${nw > 1 ? 's' : ''}` : undefined, f: () => void app.push(new Dex(nw ? 0 : 1)) }, { s: 'Opções', f: () => void app.push(new Options(toggleFull)) }, { s: 'Créditos', f: () => void app.push(new Credits()) }, isDesktop ? { s: 'Sair', f: quitApp } : { s: 'Tela cheia', f: toggleFull }];
    if (S.run) L.unshift({ s: 'Continuar', sub: `${FROGS[S.run.frog].n} · andar ${S.run.floor + 1}`, f: () => app.to({ k: 'x', frame() {}, enter: resumeRun }) }); return L;
  },
} as Scene & { nav: Nav; started: boolean; t: number; dip: number[]; tg: { x: number; y: number; k: number; hit: number }; go: null | (() => void); gt: number; poke: number; items(): Item[] };
