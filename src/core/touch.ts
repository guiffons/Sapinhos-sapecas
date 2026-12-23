import { icon } from '../gfx/icons.ts';
import { C, css } from '../gfx/pal.ts';
import { spr } from '../gfx/pix.ts';
import { disc } from '../gfx/scenery.ts';
import { app } from '../app.ts';
import type { World } from '../game/world.ts';
import { input, menu, type Act } from './input.ts';
import { hyp } from './math.ts';
import { S } from './save.ts';

interface F { id: number; k: 'move' | 'aim' | Act | 'pause'; x0: number; y0: number; x: number; y: number }
const fs = new Map<number, F>(); let pauseTap = false;
const BT: { k: Act; x: number; y: number; r: number; ic: string }[] = [{ k: 'jump', x: 604, y: 318, r: 26, ic: 'speed' }, { k: 'tongue', x: 550, y: 334, r: 20, ic: 'guloso' }, { k: 'special', x: 612, y: 262, r: 20, ic: 'papo' }, { k: 'interact', x: 500, y: 338, r: 18, ic: 'event' }];
/** Dois analógicos que nascem onde o dedo encosta + botões à direita. */
export function initTouch(el: HTMLElement, view: (x: number, y: number) => [number, number]) {
  el.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch' || app.scene?.k !== 'play' || app.modals.length) return; const [x, y] = view(e.clientX, e.clientY); if (y < 34 && Math.abs(x - 320) < 30) { pauseTap = true; return; } const b = BT.find((q) => hyp(q.x - x, q.y - y) < q.r + 7); fs.set(e.pointerId, { id: e.pointerId, k: b ? b.k : x < 300 ? 'move' : 'aim', x0: x, y0: y, x, y }); });
  addEventListener('pointermove', (e) => { const f = fs.get(e.pointerId); if (f) [f.x, f.y] = view(e.clientX, e.clientY); }); const up = (e: PointerEvent) => { fs.delete(e.pointerId); }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
/** Traduz os dedos em intenção. Chamar antes de pollInput. */
export function pollTouch() {
  if (app.modals.length) fs.clear(); if (input.device !== 'touch') { input.touch = null; return; } const t = { mx: 0, my: 0, ax: 0, ay: 0, fire: false, h: {} as Partial<Record<Act, boolean>> };
  for (const f of fs.values()) { let dx = f.x - f.x0, dy = f.y - f.y0; const l = hyp(dx, dy); if (l > 34) { f.x0 = f.x - (dx / l) * 34; f.y0 = f.y - (dy / l) * 34; } if (f.k === 'move') { if (l > 6) { const v = Math.min(1, l / 24); t.mx = (dx / l) * v; t.my = (dy / l) * v; } } else if (f.k === 'aim') { if (l > 7) { t.ax = dx / l; t.ay = dy / l; t.fire = true; } } else if (f.k !== 'pause') t.h[f.k] = true; } input.touch = t;
}
export function afterPoll() { if (pauseTap) { menu.pause = true; pauseTap = false; } }
export function drawTouch(g: CanvasRenderingContext2D, w: World) {
  if (S.o.touch === 'off' || (S.o.touch === 'auto' && input.device !== 'touch')) return; g.globalAlpha = 0.5; g.fillStyle = css(C.ink); g.fillRect(306, 6, 28, 20); g.fillStyle = css(C.cream); g.fillRect(314, 10, 4, 12); g.fillRect(322, 10, 4, 12);
  for (const b of BT) { if (b.k === 'interact' && !w.near[0]) continue; const on = [...fs.values()].some((f) => f.k === b.k), full = b.k === 'special' && w.players[0].papo >= 100; g.globalAlpha = on ? 0.9 : full ? 0.85 : 0.42; g.fillStyle = css(C.ink); disc(g, b.x, b.y, b.r + 2); g.fillStyle = css(full ? C.gold : b.k === 'jump' ? 0x2c8a98 : b.k === 'tongue' ? 0xd04c60 : 0x4a7a3c); disc(g, b.x, b.y, b.r); g.globalAlpha = 0.95; spr(g, icon(b.ic), b.x, b.y); }
  for (const f of fs.values()) if (f.k === 'move' || f.k === 'aim') { g.globalAlpha = 0.3; g.fillStyle = css(C.cream); disc(g, f.x0, f.y0, 28); g.globalAlpha = 0.6; g.fillStyle = css(f.k === 'move' ? C.lime : C.flame); disc(g, f.x, f.y, 13); } g.globalAlpha = 1;
}
