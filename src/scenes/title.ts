import { app, type Scene } from '../app.ts';
import { beat, music, sfx, voice } from '../core/audio.ts';
import { input, menu, mouse } from '../core/input.ts';
import { S } from '../core/save.ts';
import { FROGS } from '../data/frogs.ts';
import { CREDITS } from '../data/story.ts';
import { frogOpen } from '../game/progress.ts';
import { frog } from '../gfx/frogs.ts';
import logoUrl from '../gfx/logo.png';
import { C } from '../gfx/pal.ts';
import { spr } from '../gfx/pix.ts';
import { fireflies, pad, pond, reeds } from '../gfx/scenery.ts';
import { text } from '../gfx/text.ts';
import { button, dim, H, Nav, title, W, type G } from '../ui/kit.ts';
import { Dex, Options } from '../ui/meta.ts';
import { CoopMenu } from '../ui/coop.ts';
import { startCamp, resumeRun } from './play.ts';
import { Story } from './story.ts';
import { isDesktop, quitApp, toggleFull } from '../platform.ts';

const logo = new Image(); logo.src = logoUrl;
const SPOT = [[352, 262, 1.5], [430, 288, 1.7], [520, 268, 1.5], [596, 292, 1.6], [392, 326, 1.9], [500, 334, 2]] as const;
class Credits { t = 0; muffle = false; frame(g: G, dt: number) { this.t += dt; dim(g, 0.82); CREDITS.forEach((l, i) => { const y = H - this.t * 26 + i * 18; if (y > -20 && y < H + 10) text(g, l, W / 2, y, { al: 'c', c: C.cream, hi: C.yellow, f: i ? 'body' : 'big', out: C.ink }); }); return this.t > 24 || ((menu.ok || menu.back || mouse.click) && this.t > 0.4); } }
export const title_: Scene & { nav: Nav; started: boolean; t: number; poke: number[] } = {
  k: 'title', nav: new Nav(), started: false, t: 0, poke: [0, 0, 0, 0, 0, 0],
  enter() { music('title'); this.t = 0; this.nav = new Nav(); app.world = null; },
  frame(g, dt) {
    const top = !app.modals.length; this.t += dt; const t = app.t, px = (mouse.x / W - 0.5) * -14, won = S.st.wins > 0; pond(g, t, { moon: won, sign: !won, px, mx: 486 }); const bt = beat();
    [0, 2, 1, 3, 4, 5].forEach((i) => { const [x, y, s] = SPOT[i]; const X = x + px * (0.8 + s * 0.3), b = pad(g, X, y, 24 * s * 0.62, t, i), me = Math.floor(t * 1.73 + i * 0.5) % 6 === i || i === 0, sing = bt < 0.45 && me && this.started; this.poke[i] = Math.max(0, this.poke[i] - dt); const pk = this.poke[i] > 0, hopp = pk ? Math.sin((this.poke[i] / 0.6) * Math.PI) * 26 : 0, open = frogOpen(i); spr(g, frog(i, { throat: sing ? 2 : 0, mouth: sing ? 1 : 0, sq: sing ? 1 : pk ? -2 : Math.sin(t * 2.4 + i) > 0.6 ? 1 : 0, blink: (t * 0.31 + i * 0.27) % 1 < 0.025 ? 1 : 0, eyes: pk ? 4 : 0, legs: pk ? 1 : 0 }, { s: s * 0.86, hat: i === S.frog ? S.hat : '' }), X, y + b - hopp + 2, open ? { flip: i % 2 === 1 } : { flip: i % 2 === 1, tint: '#0c1c2c', tintA: 0.72 });
      if (top && mouse.click && Math.abs(mouse.x - X) < 18 * s && mouse.y < y + 4 && mouse.y > y - 34 * s && !pk) { this.poke[i] = 0.6; voice(FROGS[i].voice); sfx('croak'); } });
    fireflies(g, t); reeds(g, t, 1); reeds(g, t, -1);
    const k = Math.min(1, this.t * 1.6), by = Math.round(Math.sin(t * 1.6) * 2 - (1 - k) ** 3 * 180); if (logo.complete && logo.naturalWidth) g.drawImage(logo, 20, 8 + by);
    if (!this.started) { if (Math.sin(t * 4) > -0.4) text(g, input.device === 'touch' ? 'Toque pra começar' : 'Aperte qualquer coisa', 152, 214, { al: 'c', f: 'big', c: C.white, out: C.ink }); text(g, 'Melhor com som. E com um amigo.', 152, 240, { al: 'c', c: 0xa8d8c8, out: C.ink }); if (menu.any && this.t > 0.3) { this.started = true; sfx('croak'); this.nav.lock = 0.25; music(''); music('title'); } return; }
    const n = this.nav; n.off = !top; if (!top) return; n.begin(dt); let y = 156; const bw = 176, x = 64, big = (s: string, c: number, sub = '') => { const r = button(g, n, x, y, bw, sub ? 28 : 24, s, { f: 'big', c, sub }); y += sub ? 38 : 34; return r; };
    if (S.run && big('Continuar', C.flame, `${FROGS[S.run.frog].n} · andar ${S.run.floor + 1}`)) return app.to({ k: 'x', frame() {}, enter: resumeRun }); if (big(S.intro ? 'Acampamento' : 'Jogar', S.run ? C.orange : C.flame)) return S.intro ? startCamp() : app.to(new Story('intro', () => startCamp()));
    if (big('Com um Amigo', 0x2c8a98)) return void app.push(new CoopMenu()); const sm = (i: number, s: string) => button(g, n, x + (i & 1) * 90, y + (i >> 1) * 26, 86, 18, s, { c: 0x4a7a3c }); const nw = S.achNew.length; if (sm(0, nw ? `Brejopédia ${nw}!` : 'Brejopédia')) app.push(new Dex(nw ? 0 : 1)); if (sm(1, 'Opções')) app.push(new Options(toggleFull)); if (sm(2, 'Créditos')) app.push(new Credits()); if (isDesktop) { if (sm(3, 'Sair')) quitApp(); } else if (sm(3, 'Tela cheia')) toggleFull();
    text(g, 'v1.0', W - 6, H - 11, { al: 'r', f: 'tiny', c: 0x6a9098 });
  },
};
void title;
