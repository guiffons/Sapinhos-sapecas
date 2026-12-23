import { app, type Modal } from '../app.ts';
import { sfx, voice } from '../core/audio.ts';
import { hint, input, menu, mouse } from '../core/input.ts';
import { S, store } from '../core/save.ts';
import { V } from '../core/view.ts';
import { EVENTS, PACTS, type EvOpt } from '../data/meta.ts';
import { FAMS, FUSIONS, MUT, RAR } from '../data/mutations.ts';
import { FROGS } from '../data/frogs.ts';
import { BOSS_INFO, DEATH_LINES, TIPS, type Line } from '../data/story.ts';
import { frog } from '../gfx/frogs.ts';
import { icon } from '../gfx/icons.ts';
import { boss } from '../gfx/mobs.ts';
import { C, css, mix, rgba } from '../gfx/pal.ts';
import { spr } from '../gfx/pix.ts';
import { lh, text, tw, wrap } from '../gfx/text.ts';
import type { Player } from '../game/player.ts';
import type { Actor, PickKind, World } from '../game/world.ts';
import { box, button, dim, H, halo, hints, keycap, lines, mmss, Nav, panel, title, typed, U, W, type G } from './kit.ts';

const ease = (t: number) => 1 - (1 - Math.min(1, t)) ** 3;
/** Retrato grande de quem fala. */
export function portrait(g: G, who: number | string, x: number, y: number, e = 0, mouth = 0, sq = 0, flip = false) { if (typeof who === 'string') { const s = boss(who, (app.t * 4) | 0, who === 'B4' ? e : who === 'B2' || who === 'B0' ? (mouth ? 1 : 0) : 0); spr(g, s, x, y + (sq ? 1 : 0), { flip }); } else spr(g, frog(who, { dir: 0, eyes: e, mouth, sq, blink: (app.t * 0.5) % 1 < 0.03 ? 1 : 0 }, { s: 2.6 }), x, y, { flip }); }

export class Say implements Modal {
  i = 0; n = 0; t = 0; vt = 0; muffle = false; L: Line[]; fr: number; done?: () => void;
  constructor(L: Line[], fr: number, done?: () => void) { this.L = L; this.fr = fr; this.done = done; }
  frame(g: G, dt: number) {
    const l = this.L[this.i], me = l.who === -1, who = me ? this.fr : l.who, k = ease((this.t += dt) * 4), y = H - 92 * k; if (!this.i || this.t > 0.2) this.n += dt * 48; const T = typed(l.t, 420, Math.floor(this.n)); this.vt -= dt; if (!T.done && this.vt <= 0) { this.vt = 0.075; voice(typeof who === 'string' ? { B0: 0.45, B1: 1.7, B2: 0.35, B3: 0.3, B4: 0.4 }[who] ?? 0.5 : FROGS[who]?.voice ?? (who === 7 ? 0.7 : who === 8 ? 1.1 : 1.4)); }
    const gr = g.createLinearGradient(0, H - 170, 0, H); gr.addColorStop(0, 'rgba(6,10,20,0)'); gr.addColorStop(1, 'rgba(6,10,20,.85)'); g.fillStyle = gr; g.fillRect(-V.x, H - 170, W + V.x * 2, 170);
    const talk = !T.done && Math.sin(this.t * 26) > 0 ? 1 : 0; portrait(g, who, me ? 78 : W - 78, y + 54, l.e ?? 0, talk, talk, !me); panel(g, me ? 140 : 24, y + 8, 476, 62); const x = me ? 154 : 38, nm = me ? FROGS[this.fr].n : l.n; box(g, x - 5, y - 2, tw(nm) + 14, 16, C.ink, 3); box(g, x - 4, y - 1, tw(nm) + 12, 13, me ? C.lime : C.cream, 2); text(g, nm, x + 2, y + 2, { c: C.ink }); lines(g, T.ls, x, y + 20, { c: C.cream, hi: C.lime });
    if (T.done && Math.sin(this.t * 6) > -0.2) text(g, '▼', x + 446, y + 56, { c: C.yellow }); const tch = input.device === 'touch'; text(g, tch ? 'Pular ►►' : `${hint('ok')} avança · ${hint('back')} pula`, me ? 612 : 38, H - 14, { al: me ? 'r' : 'l', f: tch ? 'body' : 'tiny', c: C.gray });
    if ((menu.back || (tch && mouse.click && mouse.y > H - 26 && (me ? mouse.x > 530 : mouse.x < 120))) && this.t > 0.2) { this.done?.(); return true; } if ((menu.ok || mouse.click) && this.t > 0.15) { if (!T.done) this.n = 999; else { sfx('move'); this.i++; this.n = 0; if (this.i >= this.L.length) { this.i--; this.done?.(); return true; } } } return;
  }
}

const KIND: Record<PickKind, [string, string]> = { level: ['Hora da Mutação!', 'Escolha uma. O resto escorre pelo ralo.'], chest: ['O que tem no baú?', 'Cheira a tesouro. E a meia.'], epic: ['Tesouro de Campeão', 'Só coisa fina. Fina e gosmenta.'], boss: ['Espólio do Chefão', 'Era dele. Agora é seu.'] };
export class Pick implements Modal {
  nav = new Nav(); ids: string[]; t = 0; chosen = -1; ct = 0; muffle = true; w: World; p: Player; kind: PickKind; done?: () => void;
  constructor(w: World, p: Player, kind: PickKind, done?: () => void) { this.w = w; this.p = p; this.kind = kind; this.done = done; this.ids = w.offer(p, kind); this.nav.lock = 0.75; sfx('door'); }
  frame(g: G, dt: number) {
    this.t += dt; const n = this.ids.length, cw = n > 4 ? 112 : 124, gap = 10, tot = n * cw + (n - 1) * gap, x0 = (W - tot) / 2, k0 = this.kind, r = this.w.run; dim(g, 0.72); const two = this.w.players.length > 1; title(g, two ? `${FROGS[this.p.frog].n}: ${KIND[k0][0]}` : KIND[k0][0], W / 2, 18); text(g, KIND[k0][1], W / 2, 42, { al: 'c', c: C.cream });
    this.nav.off = this.chosen >= 0; this.nav.begin(dt); if (this.p.idx === 1 && input.coop) p2nav(this.nav);
    this.ids.forEach((id, i) => { const m = MUT[id], x = x0 + i * (cw + gap), k = ease((this.t - i * 0.07) * 3.5), h = 216, q = this.nav.add(x, 60, cw, h), hot = q.hot && this.chosen < 0, gone = this.chosen >= 0 && this.chosen !== i, me = this.chosen === i; const y = 60 + (1 - k) * 260 - (hot ? 5 : 0) + (gone ? this.ct * 700 : 0) - (me ? Math.sin(Math.min(1, this.ct * 3) * 3.14) * 12 : 0); card(g, this.p, id, x, y, cw, h, hot || me, this.t); if (q.hit || (p2ok && hot)) { p2ok = false; this.chosen = i; this.p.give(id); void m; } });
    if (this.chosen >= 0) { this.ct += dt; if (this.ct > 0.5) { this.done?.(); return true; } return; }
    const y = 296, rr = r.rerolls > 0, c = rr ? 0 : 6; if (button(g, this.nav, W / 2 - 154, y, 148, 22, rr ? `Trocar (${r.rerolls} grátis)` : `Trocar (${c} moscas)`, { c: 0x2c7a88, dis: !rr && r.gold < c }) || (menu.alt && (rr || r.gold >= c))) { if (rr) r.rerolls--; else this.w.gold(-c); this.ids = this.w.offer(this.p, k0); this.t = 0.05; this.nav.sel = 0; sfx('chest'); return; }
    if (button(g, this.nav, W / 2 + 6, y, 148, 22, 'Vender por 6 moscas', { c: 0x5c6c3c })) { this.w.gold(6); sfx('gold'); this.done?.(); return true; } hints(g, [[hint('ok'), 'escolher'], [hint('alt'), 'trocar']], 336); text(g, `${r.gold} moscas`, W - 14, 24, { al: 'r', c: C.yellow, out: C.ink }); return;
  }
}
let p2ok = false; const p2prev = { x: 0 };
/** No coop, o jogador 2 escolhe a própria mutação com o controle dele. */
function p2nav(n: Nav) { const q = input.players[1], x = Math.abs(q.mx) > 0.5 ? Math.sign(q.mx) : 0; if (x && x !== p2prev.x) { n.sel = Math.max(0, Math.min(n.prev.length - 3, n.sel + x)); sfx('move'); } p2prev.x = x; p2ok = q.p.jump || q.p.interact; }
/** Carta de mutação: mostra o sapo já vestido com ela. Também usada na pausa e na Brejopédia. */
export function card(g: G, p: Player | null, id: string, x: number, y: number, w: number, h: number, hot: boolean, t: number, own = false) {
  const m = MUT[id], r = RAR[m.rar], F = FAMS[m.fam], l = p?.lv(id) ?? 0, nl = own ? l : Math.min(m.max, l + 1), who = p?.frog ?? m.own ?? S.frog, sp = m.own !== undefined;
  if (hot) halo(g, x, y, w, h); box(g, x - 1, y - 1, w + 2, h + 5, C.ink, 4); box(g, x, y, w, h, hot ? C.cream : U.line, 3); box(g, x + 1, y + 1, w - 2, h - 2, U.bg, 3);
  // cabeçalho: raridade (e de quem é, se for exclusiva)
  box(g, x + 3, y + 3, w - 6, 11, sp ? U.tongue : r.c, 2); text(g, sp ? `SÓ DO ${FROGS[m.own!].n.split(' ')[0].toUpperCase()} · ${r.n.toUpperCase()}` : r.n.toUpperCase(), x + w / 2, y + 5, { al: 'c', f: 'tiny', c: C.ink });
  // vitrine: o sapo paradinho, já com a mutação no corpo
  const wy = y + 16, wh = 56; g.fillStyle = css(mix(F.c, 0x0c1420, 0.72)); g.fillRect(x + 3, wy, w - 6, wh); g.fillStyle = css(mix(F.c, 0x0c1420, 0.6)); for (let i = 0; i < 4; i++) g.fillRect(x + 3, wy + wh - 13 + i * 4, w - 6, 1 + i); g.save(); g.beginPath(); g.rect(x + 3, wy, w - 6, wh); g.clip();
  const k = 1.6; g.globalAlpha = 0.35; g.fillStyle = css(C.ink); g.fillRect(x + w / 2 - 20, wy + wh - 6, 40, 3); g.globalAlpha = 1; spr(g, frog(who, { dir: 0, blink: t % 3 < 0.1 ? 1 : 0, flap: Math.floor(t * 5) & 1 }, { s: k, parts: [id] }), x + w / 2, wy + wh - 5 - (hot ? Math.abs(Math.sin(t * 5)) * 2 : 0)); g.restore(); box(g, x + w - 27, wy + 1, 23, 23, C.ink, 3); spr(g, icon(id), x + w - 15.5, wy + 12.5);
  const nm = wrap(m.n, w - 10); nm.forEach((s, i) => text(g, s, x + w / 2, y + 78 + i * 10, { al: 'c', c: C.white })); let Y = y + 80 + nm.length * 10; g.fillStyle = css(F.c); const fw = tw(F.n, 'tiny'); g.fillRect(Math.round(x + w / 2 - fw / 2) - 6, Y + 1, 3, 3); text(g, F.n, x + w / 2, Y, { al: 'c', f: 'tiny', c: F.c }); Y += 11;
  Y += lines(g, wrap(m.d(nl), w - 14), x + 8, Y, { c: 0xd4e4dc, hi: C.yellow }) + 3; const bot = y + h - 13;
  if (p && !own) { const n = p.set(m.fam), hn = l ? n : n + 1; if (!l && (hn === 2 || hn === 4)) { const L = wrap(`Linhagem ${hn}: ${hn === 2 ? F.s2 : F.s4}`, w - 14); lines(g, L, x + 8, Math.min(Y, bot - 6 - L.length * 11), { c: F.c }); Y += L.length * 11 + 2; } const fz = FUSIONS.find((q) => q.from!.includes(id) && !p.lv(q.id) && !l && q.from!.some((z) => z !== id && p.lv(z))); if (fz && Y < bot - 20) { const L = wrap('★ Vai fundir!', w - 14); lines(g, L, x + 8, Math.min(Y, bot - 14), { c: Math.sin(t * 8) > 0 ? 0xff8a3c : C.yellow }); Y += 12; } }
  if (Y < bot - 14) { const L = wrap(m.fl, w - 14); if (Y + L.length * 11 < bot - 2) lines(g, L, x + 8, bot - 4 - L.length * 11, { c: 0x78909a }); }
  if (m.max > 1) for (let i = 0; i < m.max; i++) { const X = x + w / 2 - m.max * 5 + i * 10; g.fillStyle = css(i < l ? F.c : i < nl ? (Math.sin(t * 8) > 0 ? C.white : F.c) : 0x2a3c42); g.fillRect(X + 1, bot + 1, 7, 5); } else if (m.rar === 4 && m.from) text(g, m.from.map((q) => MUT[q].n.split(' ')[0]).join(' + '), x + w / 2, bot, { al: 'c', f: 'tiny', c: 0xffb080 });
}

export class EventM implements Modal {
  nav = new Nav(); t = 0; res = ''; w: World; a: Actor; ev; n = 0; p: Player; after: null | (() => void) = null; muffle = true;
  constructor(w: World, id: string, a: Actor) { this.w = w; this.a = a; this.ev = EVENTS.find((q) => q.id === id)!; this.p = w.players[0]; this.nav.lock = 0.3; }
  ok(o: EvOpt) { const g = this.w.run.gold; return o.ok === 'gold15' ? g >= 15 : o.ok === 'gold10' ? g >= 10 : o.ok === 'hp2' ? this.p.hp >= 2 : o.ok === 'mut' ? Object.keys(this.p.muts).some((k) => MUT[k].rar < 3) : true; }
  /** Aplica o efeito da opção e devolve o texto do resultado. */
  run(i: number): string {
    const { w, p } = this, r = w.run, o = this.ev.o[i], id = this.ev.id + i, pick = (k: PickKind) => { this.after = () => w.ui.pick(p, k); }, rnd = () => r.rng.n();
    if (id === 'vidente0') { w.gold(-15); pick('chest'); } if (id === 'vidente1') { p.bonus.hp++; p.recalc(); }
    if (id === 'caca0') { w.gold(-10); const v = rnd(); if (v < 0.4) { w.gold(25); sfx('buy'); return 'TRÊS MOSCAS! *+25 moscas douradas*. O sapo do chapéu chora de emoção.'; } if (v < 0.55) { pick('epic'); return 'JACKPOT! A máquina vomita uma *mutação épica* e pega fogo.'; } if (v < 0.75) { p.heal(3); return 'Mosca, mosca... *coração*! Cura 3. Quase.'; } return 'Mosca, sapo, *boleto*. Você perdeu. “Tá pra sair”, diz o sapo.'; }
    if (id === 'caca1') { if (rnd() < 0.5) { w.gold(12); return 'CLANC! Caem *12 moscas*. Ninguém viu nada.'; } if (p.hp > 1) { p.hp--; } return 'A máquina *chutou de volta*. -1 coração, e a dignidade.'; }
    if (id === 'poco0') { p.hp--; pick('epic'); } if (id === 'poco1') w.gold(12);
    if (id === 'ovo0') { if (p.lv('girino') < 3) p.give('girino'); else { p.give('ninhada'); } } if (id === 'ovo1') p.heal(99); if (id === 'ovo2') w.gold(20);
    if (id === 'academia0') { p.bonus.speed += 0.08; p.recalc(); } if (id === 'academia1') { p.bonus.dmg += 0.1; p.recalc(); } if (id === 'academia2') { w.gold(-Math.min(8, r.gold)); }
    if (id === 'espelho0') { const ks = Object.keys(p.muts).filter((k) => MUT[k].rar < 3), k = r.rng.pick(ks), rr = MUT[k].rar; if (--p.muts[k] <= 0) delete p.muts[k]; const c = Object.values(MUT).filter((m) => m.rar === rr + 1 && p.lv(m.id) < m.max), m = r.rng.pick(c); p.give(m.id); return `*${MUT[k].n}* virou *${m.n}*. O reflexo saiu rindo.`; } if (id === 'espelho1') p.addPapo(100);
    return o.r;
  }
  frame(g: G, dt: number) {
    this.t += dt; this.n += dt * 60; dim(g, 0.68); const x = 176, y = 58, w = 430, s = this.res || this.ev.t; panel(g, x, y, w, 236); title(g, this.ev.n, x + 16, y + 14, C.cream, 'l'); const T = typed(s, w - 34, Math.floor(this.n)); portrait(g, this.ev.npc, 92, 236, 0, !T.done && Math.sin(this.t * 24) > 0 ? 1 : 0); lines(g, T.ls, x + 16, y + 44, { c: C.cream, hi: C.lime }); this.nav.begin(dt);
    if (this.res) { if (button(g, this.nav, x + w / 2 - 60, y + 194, 120, 22, 'Tá bom')) { this.after?.(); return true; } return; }
    if (!T.done && (menu.ok || mouse.click)) { this.n = 999; return; }
    for (let i = 0; i < this.ev.o.length; i++) { const o = this.ev.o[i]; if (button(g, this.nav, x + 20, y + 112 + i * 34, w - 40, 22, o.t, { al: 'l', c: 1, dis: !this.ok(o) })) { this.a.sold = true; this.res = this.run(i); this.n = 0; this.nav.sel = 0; this.nav.lock = 0.25; return; } } return;
  }
}
export class PactM implements Modal {
  nav = new Nav(); t = 0; w: World; a: Actor; L; muffle = true; constructor(w: World, a: Actor) { this.w = w; this.a = a; this.L = w.run.rng.shuf(PACTS.filter((q) => !w.run.pacts.includes(q.id))).slice(0, 3); this.nav.lock = 0.35; }
  frame(g: G, dt: number) {
    this.t += dt; dim(g, 0.75); title(g, 'Altar dos Maus Negócios', W / 2, 26, 0xe08cec); text(g, 'O altar sussurra: “leia as letras miúdas”. Não há letras miúdas.', W / 2, 52, { al: 'c', c: C.cream }); this.nav.begin(dt); const p = this.w.players[0];
    if (!this.L.length) text(g, 'Você já assinou tudo o que havia pra assinar.', W / 2, 150, { al: 'c' });
    for (let i = 0; i < this.L.length; i++) { const q = this.L[i], x = W / 2 - 279 + i * 190, y = 78 + Math.round((1 - ease((this.t - i * 0.08) * 3)) * 200), n = this.nav.add(x, 78, 178, 176); if (n.hot) halo(g, x, y, 178, 176); panel(g, x, y, 178, 176, { c: 0x1e1530, edge: 0x6a3c86 }); text(g, q.n, x + 89, y + 14, { al: 'c', c: 0xffd0fa, out: C.ink }); spr(g, icon('shrine', 2), x + 89, y + 54); text(g, 'VOCÊ GANHA', x + 12, y + 86, { f: 'tiny', c: C.lime }); lines(g, wrap(q.good, 154), x + 12, y + 96, { c: C.white }); text(g, 'VOCÊ PAGA', x + 12, y + 128, { f: 'tiny', c: 0xff7a7a }); lines(g, wrap(q.bad, 154), x + 12, y + 138, { c: 0xffb0b0 }); if (n.hit) { this.a.sold = true; this.w.run.pacts.push(q.id); sfx('fusion'); this.w.fx.pop(0xd040e0, 0.7); this.w.players.forEach((z) => z.recalc()); if (q.id === 'elite') this.w.ui.pick(p, 'epic'); if (q.id === 'jejum') { const m = this.w.run.rng.pick(Object.values(MUT).filter((z) => z.rar === 1 && p.lv(z.id) < z.max)); p.give(m.id); this.w.ui.toast(m.id, m.n, 'O altar cumpriu a parte dele.'); } return true; } }
    if (button(g, this.nav, W / 2 - 80, 282, 160, 22, 'Recusar com educação', { c: 0x4a5a60 }) || menu.back) return true; hints(g, [[hint('ok'), 'assinar'], [hint('back'), 'recusar']]); return;
  }
}
export class BossIntro implements Modal {
  t = 0; k: string; done: () => void; constructor(k: string, done: () => void) { this.k = k; this.done = done; }
  frame(g: G, dt: number) {
    this.t += dt; const B = BOSS_INFO[this.k], t = this.t, a = ease(t * 3.2), o = t > 2.2 ? ease((t - 2.2) * 4) : 0, sh = (1 - a + o) * (W + V.x * 2), XL = -V.x - sh, XR = W + V.x - sh; g.fillStyle = rgba(0x060a14, 0.55 * Math.min(1, a) * (1 - o)); g.fillRect(-V.x, 0, W + V.x * 2, H); g.save(); g.beginPath(); g.moveTo(XL, 118); g.lineTo(XR, 92); g.lineTo(XR, 246); g.lineTo(XL, 272); g.fillStyle = css(C.ink); g.fill(); g.beginPath(); g.moveTo(XL, 123); g.lineTo(XR, 97); g.lineTo(XR, 241); g.lineTo(XL, 267); g.fillStyle = css(C.lime); g.fill(); g.clip(); g.fillStyle = css(0xa4d848); for (let i = -5; i < 24; i++) { const x = i * 44 + ((t * 120) % 44) - sh; g.beginPath(); g.moveTo(x, 280); g.lineTo(x + 18, 280); g.lineTo(x + 58, 80); g.lineTo(x + 40, 80); g.fill(); } g.restore();
    const s = boss(this.k, (t * 5) | 0, this.k === 'B4' ? 1 : this.k === 'B0' || this.k === 'B2' ? 1 : 0, 1.7); spr(g, s, 480 + sh, 268 + Math.sin(t * 3) * 2); text(g, B.n, 34 - sh + 1, 158 + 3, { f: 'big', c: C.ink, out: C.ink, sp: 3 }); text(g, B.n, 34 - sh, 158, { f: 'big', c: C.cream, out: C.ink, sp: 3 }); text(g, B.t, 36 - sh * 1.3, 186, { c: C.ink }); if (t > 2.6 || (t > 0.5 && (menu.ok || mouse.click || menu.back))) { this.done(); return true; } return;
  }
}
/** Fim de partida (derrota ou vitória). */
export class Over implements Modal {
  nav = new Nav(); t = 0; w: World; win: boolean; line = DEATH_LINES[(Math.random() * DEATH_LINES.length) | 0]; tip = TIPS[(Math.random() * TIPS.length) | 0]; again: () => void; camp: () => void; best: boolean; muffle = true; get live() { return this.t < 1.1; }
  constructor(w: World, win: boolean, again: () => void, camp: () => void, best = false) { this.w = w; this.win = win; this.again = again; this.camp = camp; this.best = best; this.nav.lock = 0.6; }
  frame(g: G, dt: number) {
    this.t += dt; const t = this.t, r = this.w.run, p = this.w.players[0], k = ease((t - 1.1) * 2); dim(g, Math.min(0.82, t * 0.75)); if (t < 1.1) return; const y = 20 - (1 - k) * 200;
    title(g, this.win ? 'A LUA É NOSSA!' : 'FUI CUSPIDO', W / 2, y + 4, this.win ? C.yellow : 0xff7a5a); text(g, this.win ? 'O brejo inteiro vai cantar por três dias. Os vizinhos já sabem.' : this.line, W / 2, y + 30, { al: 'c', c: C.cream }); panel(g, 70, y + 52, 500, 200);
    spr(g, frog(p.frog, { dir: 0, eyes: this.win ? 2 : 3 }, { s: 2, hat: S.hat, parts: p.parts }), 134, y + 164, { sy: this.win ? 1 + Math.sin(t * 6) * 0.04 : 0.94 }); text(g, FROGS[p.frog].n, 134, y + 180, { al: 'c', c: C.lime });
    const st: [string, string][] = [['Andar', `${r.n + 1}/5 · ${this.w.room.b.name}`], ['Tempo', mmss(r.time)], ['Inimigos', String(r.kills)], ['Dano causado', String(Math.round(r.dealt))], ['Moscas juntadas', String(r.goldTot)], ['Larvas', `+${r.larvae}`]]; st.forEach(([a, b], i) => { if (t < 1.3 + i * 0.12) return; const Y = y + 64 + i * 13; text(g, a, 208, Y, { c: 0x9ab4ac }); text(g, b, 548, Y, { al: 'r', c: C.white }); g.fillStyle = rgba(0xffffff, 0.06); g.fillRect(208, Y + 9, 340, 1); }); if (this.best) text(g, 'RECORDE!', 134, y + 194, { al: 'c', c: Math.sin(t * 8) > 0 ? C.yellow : C.white });
    const ms = Object.keys(p.muts); text(g, ms.length ? `Sua build (${ms.length})` : 'Sem mutações. Puro talento.', 208, y + 148, { c: 0x9ab4ac }); ms.slice(0, 24).forEach((id, i) => { if (t > 1.9 + i * 0.05) spr(g, icon(id), 218 + (i % 14) * 24, y + 172 + Math.floor(i / 14) * 24); if (p.lv(id) > 1) text(g, String(p.lv(id)), 227 + (i % 14) * 24, y + 176 + Math.floor(i / 14) * 24, { f: 'tiny', c: C.yellow, out: C.ink }); });
    if (!this.win) text(g, 'Dica: ' + this.tip, W / 2, 284, { al: 'c', c: 0xa8c8b8, hi: C.yellow }); this.nav.begin(dt); if (this.win) { if (button(g, this.nav, W / 2 - 90, 304, 180, 26, 'Ver o final', { f: 'big' })) { this.camp(); return true; } return; } if (button(g, this.nav, W / 2 - 176, 304, 170, 26, 'De novo!', { f: 'big' })) { this.again(); return true; } if (button(g, this.nav, W / 2 + 6, 304, 170, 26, 'Acampamento', { f: 'big', c: 0x2c7a88 })) { this.camp(); return true; } return;
  }
}
export class Confirm implements Modal { nav = new Nav(); s: string; yes: () => void; constructor(s: string, yes: () => void) { this.s = s; this.yes = yes; this.nav.sel = 1; } frame(g: G, dt: number) { dim(g, 0.7); const L = wrap(this.s, 270), h = 78 + L.length * 11, y = (H - h) / 2; panel(g, 160, y, 320, h); L.forEach((l, i) => text(g, l, W / 2, y + 20 + i * 11, { al: 'c', c: C.cream, hi: C.yellow })); this.nav.begin(dt); if (button(g, this.nav, 190, y + h - 38, 120, 20, 'Sim')) { this.yes(); return true; } if (button(g, this.nav, 330, y + h - 38, 120, 20, 'Não', { c: 0x2c7a88 }) || menu.back) return true; return; } }
export { keycap, lh, store };
