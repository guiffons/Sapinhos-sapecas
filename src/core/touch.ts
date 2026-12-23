import { icon } from '../gfx/icons.ts';
import { C, css, mix } from '../gfx/pal.ts';
import { mk, spr } from '../gfx/pix.ts';
import { disc } from '../gfx/scenery.ts';
import { text } from '../gfx/text.ts';
import { app } from '../app.ts';
import type { World } from '../game/world.ts';
import { input, menu, type Act } from './input.ts';
import { clamp, hyp } from './math.ts';
import { S } from './save.ts';

/**
 * Controles de toque, desenhados numa camada própria que cobre a tela toda (inclusive fora do jogo).
 * Esquerda: analógico nasce no polegar. Direita: um botão grande de ataque com os outros em leque.
 * Tocar no ataque mira sozinho no alvo mais próximo; arrastar a partir dele mira na mão.
 */
type K = 'move' | 'fire' | 'aim' | 'jump' | 'tongue' | 'special' | 'pause';
interface F { k: K; x0: number; y0: number; x: number; y: number; /** já foi lido por um quadro */ seen?: boolean; end?: boolean }
interface B { k: K; x: number; y: number; r: number; ic: string; c: number }
const fs = new Map<number, F>(), hot: Partial<Record<K, number>> = {}; let pauseTap = false, cv: HTMLCanvasElement | null = null, g: CanvasRenderingContext2D, U = 2, saf = [0, 0, 0, 0], drawn = false, showAt = 0;
const STICK = 46;
let BT: B[] = [], PZ: B = { k: 'pause', x: 0, y: 0, r: 20, ic: '', c: 0 };
/** Tudo em pixels da tela do aparelho, então o dedo sempre acha o botão do mesmo tamanho. */
function layout() {
  const w = innerWidth, h = innerHeight, up = h > w * 1.15, m = Math.min(w, h), z = clamp(m / 390, 0.86, 1.35) * S.o.btn, [, sr, sb, sl] = saf, L = S.o.lefty, ed = L ? sl : sr;
  const X = (d: number) => (L ? ed + d : w - ed - d), cx = 78 * z, cy = h - sb - (up ? 120 : 76) * z, at = (a: number, d: number) => ({ x: X(cx + Math.cos(a) * d * z), y: cy - Math.sin(a) * d * z });
  BT = [
    { k: 'fire', x: X(cx), y: cy, r: 46 * z, ic: 'sword', c: 0xb8ea5a }, { k: 'jump', ...at(-0.02, 98), r: 35 * z, ic: 'speed', c: 0x21343c },
    { k: 'tongue', ...at(0.86, 100), r: 31 * z, ic: 'linguao', c: 0x21343c }, { k: 'special', ...at(1.66, 100), r: 31 * z, ic: 'papo', c: 0x21343c },
  ];
  PZ = { k: 'pause', x: w / 2, y: saf[0] + (up ? 34 : 24), r: 20, ic: '', c: 0x24303c };
}
let probe: HTMLElement | null = null;
/** Beiradas ocupadas pelo aparelho (entalhe, barra de gestos): cima, direita, baixo, esquerda. */
export function insets() { if (!probe) { probe = document.createElement('div'); probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.append(probe); } const q = getComputedStyle(probe); return (saf = [q.paddingTop, q.paddingRight, q.paddingBottom, q.paddingLeft].map((v) => parseFloat(v) || 0)); }
export function initTouch() {
  const size = () => { insets(); U = clamp(Math.min(innerWidth, innerHeight) / 195, 1.5, 3); if (cv) { cv.width = Math.ceil(innerWidth / U); cv.height = Math.ceil(innerHeight / U); } layout(); }; addEventListener('resize', size); size();
  addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch' || app.scene?.k !== 'play' || app.modals.length) return; layout(); const x = e.clientX, y = e.clientY; if (!cv) { [cv, g] = mk(8, 8); cv.id = 'toque'; document.body.append(cv); size(); }
    if (hyp(x - PZ.x, y - PZ.y) < 30) { pauseTap = true; return; }
    // folga generosa em volta de cada botão; em caso de dúvida, o mais perto ganha
    let b: B | null = null, bd = 18; for (const q of BT) { const d = hyp(q.x - x, q.y - y) - q.r; if (d < bd) { bd = d; b = q; } } const left = S.o.lefty ? x > innerWidth / 2 : x < innerWidth / 2, k: K = b ? b.k : left ? 'move' : 'aim';
    if (k === 'move' && [...fs.values()].some((f) => f.k === 'move')) return; fs.set(e.pointerId, { k, x0: b ? b.x : x, y0: b ? b.y : y, x, y }); hot[k] = app.t; if (b) navigator.vibrate?.(8);
  });
  addEventListener('pointermove', (e) => { const f = fs.get(e.pointerId); if (f) { f.x = e.clientX; f.y = e.clientY; } }); 
  // toque mais curto que um quadro ainda vale: só sai da lista depois de lido uma vez
  const up = (e: PointerEvent) => { const f = fs.get(e.pointerId); if (f && !f.seen && e.type === 'pointerup') f.end = true; else fs.delete(e.pointerId); }; addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('blur', () => fs.clear());
  // iOS: sem isto, segurar o dedo abre a lupa e o menu de texto
  for (const t of ['touchstart', 'touchmove', 'gesturestart', 'dblclick']) document.addEventListener(t, (e) => { if (e.cancelable && !(e.target instanceof HTMLInputElement)) e.preventDefault(); }, { passive: false });
}
/** Perto de algo pra usar e sem briga: o botão grande vira "usar". */
const useMode = (w: World | null) => !!w && !!w.near[0] && (w.camp || !w.en.length);
/** Traduz os dedos em intenção. Chamar antes de pollInput. */
export function pollTouch() {
  if (app.modals.length || app.scene?.k !== 'play') fs.clear(); if (input.device !== 'touch') { input.touch = null; fs.clear(); return; }
  const t = { mx: 0, my: 0, ax: 0, ay: 0, fire: false, auto: true, h: {} as Partial<Record<Act, boolean>> };
  for (const [id, f] of fs) {
    f.seen = true; if (f.end) fs.delete(id); let dx = f.x - f.x0, dy = f.y - f.y0; const l = hyp(dx, dy);
    if (f.k === 'move') { if (l > STICK) { f.x0 = f.x - (dx / l) * STICK; f.y0 = f.y - (dy / l) * STICK; } if (l > 7) { const v = clamp((l - 4) / 26, 0, 1); t.mx = (dx / l) * v; t.my = (dy / l) * v; } }
    else if (f.k === 'fire' || f.k === 'aim') { if (l > (f.k === 'fire' ? 24 : 12)) { t.ax = dx / l; t.ay = dy / l; t.auto = false; t.fire = true; } else if (f.k === 'fire') { if (useMode(app.world)) t.h.interact = true; else t.fire = true; } }
    else if (f.k !== 'pause') t.h[f.k] = true;
  }
  input.touch = t;
}
export function afterPoll() { if (pauseTap) { menu.pause = true; pauseTap = false; } }

const D = (v: number) => Math.round(v / U);
export function drawTouch(w: World | null) {
  const on = w && (S.o.touch === 'on' || (S.o.touch === 'auto' && input.device === 'touch')); if (!on) { if (drawn && cv) { g.clearRect(0, 0, cv.width, cv.height); drawn = false; } showAt = app.t; return; }
  if (!cv) { [cv, g] = mk(8, 8); cv.id = 'toque'; document.body.append(cv); dispatchEvent(new Event('resize')); } drawn = true; layout(); g.clearRect(0, 0, cv.width, cv.height); const p = w.players[0], use = useMode(w), t = app.t, intro = clamp((t - showAt) * 4, 0, 1);
  const held = (k: K) => [...fs.values()].find((f) => f.k === k);
  for (const b of BT) {
    const h = held(b.k), pop = Math.max(0, 1 - (t - (hot[b.k] ?? -9)) * 5), full = b.k === 'special' && p.papo >= 100, dead = (b.k === 'jump' && p.jch < 1) || (b.k === 'tongue' && p.tcd > 0) || (b.k === 'special' && !full), use_ = use && b.k === 'fire';
    const r = D(b.r * (h ? 0.92 : 1) * (1 + pop * 0.12) * (full ? 1 + Math.sin(t * 9) * 0.04 : 1)), x = D(b.x), y = D(b.y + (1 - intro) * 90), c = use_ || full ? 0xffd21c : b.c;
    g.globalAlpha = h ? 0.95 : dead ? 0.42 : 0.74; g.fillStyle = css(C.ink); disc(g, x, y + 2, r + 1); g.fillStyle = css(b.k === 'fire' || full ? mix(c, C.ink, 0.35) : 0x4a6664); disc(g, x, y, r); g.fillStyle = css(dead ? mix(c, C.ink, 0.45) : c); disc(g, x, y - (h ? 0 : 1), r - 2);
    // anel de recarga: enche conforme o botão volta
    const v = b.k === 'special' ? p.papo / 100 : b.k === 'jump' ? (p.jch > 0 ? 1 : 1 - clamp(p.jcd / (0.95 * p.st.jumpCd), 0, 1)) : b.k === 'tongue' ? 1 - clamp(p.tcd / (0.8 * p.st.tongueCd), 0, 1) : 1; if (b.k !== 'fire') { g.globalAlpha = 0.95; g.fillStyle = css(full ? 0xfff08c : C.cream); const n = Math.round(r * 5); for (let i = 0; i < n * v; i++) { const a = -1.5708 + (i / n) * 6.2832; g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 1, 1); } }
    g.globalAlpha = dead ? 0.55 : 1; let ix = 0, iy = 0; if (b.k === 'fire' && h && !use_) { const dx = h.x - h.x0, dy = h.y - h.y0, l = hyp(dx, dy); if (l > 24) { ix = (dx / l) * r * 0.5; iy = (dy / l) * r * 0.5; g.fillStyle = css(C.cream); for (let i = 0; i < 6; i++) disc(g, x + (dx / l) * (r + 4 + i * 1.6), y + (dy / l) * (r + 4 + i * 1.6), 4 - i * 0.65); } } if (b.k === 'fire' && !use_) { const q = Math.round(r * 0.36), X = Math.round(x + ix), Y = Math.round(y + iy) - 1; g.fillStyle = css(C.ink); for (let i = 0; i < q * 8; i++) { const a = (i / (q * 8)) * 6.2832; g.fillRect(Math.round(X + Math.cos(a) * q) - 1, Math.round(Y + Math.sin(a) * q) - 1, 3, 3); } for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let i = q - 3; i < q + 5; i++) g.fillRect(X + a * i - 1, Y + c * i - 1, 3, 3); g.fillRect(X - 1, Y - 1, 3, 3); } else spr(g, icon(use_ ? 'event' : b.ic, use_ ? 1.5 : 1), x + ix, y + iy);
    if (use_ || S.st.runs < 4) text(g, use_ ? 'usar' : { fire: 'atacar', jump: 'pular', tongue: 'língua', special: 'papo', move: '', aim: '', pause: '' }[b.k], x, y + r - 5, { al: 'c', f: 'tiny', c: C.white, out: C.ink });
    if (b.k === 'jump' && p.st.jumps > 1) text(g, String(p.jch), x + r - 3, y - r, { al: 'c', c: C.yellow, out: C.ink });
  }
  const m = held('move'); if (m) { const x = D(m.x0), y = D(m.y0), dx = m.x - m.x0, dy = m.y - m.y0, l = Math.max(1, hyp(dx, dy)), k = Math.min(l, STICK) / l; g.globalAlpha = 0.34; g.fillStyle = css(C.ink); disc(g, x, y, D(STICK + 14)); g.globalAlpha = 0.5; g.fillStyle = css(0x3a5a5c); disc(g, x, y, D(STICK + 10)); g.globalAlpha = 0.95; g.fillStyle = css(C.ink); disc(g, x + D(dx * k), y + D(dy * k) + 2, D(27)); g.fillStyle = css(0xb8ea5a); disc(g, x + D(dx * k), y + D(dy * k), D(25)); g.fillStyle = css(0xe4ff9c); disc(g, x + D(dx * k) - 3, y + D(dy * k) - 4, D(7)); }
  else { const [, sr, sb, sl] = saf, x = D(S.o.lefty ? innerWidth - sr - 96 : sl + 96), y = D(innerHeight - sb - 84 + (1 - intro) * 90); g.globalAlpha = 0.26; g.fillStyle = css(C.cream); for (let i = 0; i < 64; i++) if (i % 4 < 2) { const a = (i / 64) * 6.2832; g.fillRect(Math.round(x + Math.cos(a) * D(STICK)), Math.round(y + Math.sin(a) * D(STICK)), 1, 1); } g.globalAlpha = 0.3; disc(g, x, y, D(20)); }
  const a = held('aim'); if (a) { g.globalAlpha = 0.4; g.fillStyle = css(C.ink); disc(g, D(a.x0), D(a.y0), D(34)); g.globalAlpha = 0.9; g.fillStyle = css(C.orange); disc(g, D(a.x), D(a.y), D(18)); }
  g.globalAlpha = 0.6; g.fillStyle = css(C.ink); disc(g, D(PZ.x), D(PZ.y), D(17)); g.globalAlpha = 0.95; g.fillStyle = css(C.cream); g.fillRect(D(PZ.x) - 3, D(PZ.y) - 4, 2, 8); g.fillRect(D(PZ.x) + 1, D(PZ.y) - 4, 2, 8); g.globalAlpha = 1;
}
