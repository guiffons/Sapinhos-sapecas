import { S } from './save.ts';
import { hyp } from './math.ts';

export type Act = 'fire' | 'jump' | 'tongue' | 'special' | 'interact';
const ACTS: Act[] = ['fire', 'jump', 'tongue', 'special', 'interact'];
/** Entrada de um jogador, já traduzida: vale pra teclado, controle, toque ou amigo online. */
export interface PadState { mx: number; my: number; ax: number; ay: number; /** mira por direção (controle) em vez de cursor */ stick: boolean; /** toque: o jogo mira sozinho */ auto?: boolean; autofire?: boolean; h: Record<Act, boolean>; p: Record<Act, boolean> }
const blank = (): PadState => ({ mx: 0, my: 0, ax: 1, ay: 0, stick: true, h: { fire: false, jump: false, tongue: false, special: false, interact: false }, p: { fire: false, jump: false, tongue: false, special: false, interact: false } });

export const mouse = { x: 320, y: 180, down: false, rdown: false, click: false, moved: 0, wheel: 0 };
export interface Menu { up: boolean; down: boolean; left: boolean; right: boolean; ok: boolean; back: boolean; pause: boolean; alt: boolean; tabL: boolean; tabR: boolean; any: boolean }
export const menu: Menu = { up: false, down: false, left: false, right: false, ok: false, back: false, pause: false, alt: false, tabL: false, tabR: false, any: false };
export type Device = 'kb' | 'pad' | 'touch';

const keys = new Set<string>(), hit = new Set<string>();
let padPrev: Record<number, boolean[]> = {}, rep = 0, repDir = '';
export const input = {
  device: 'kb' as Device, players: [blank(), blank()], coop: false, padCount: 0,
  /** entrada do amigo online, se houver */ remote: null as null | { mx: number; my: number; ax: number; ay: number; h: Record<Act, boolean> },
  /** mirando pelas setas do teclado, sem mouse */ arrows: false,
  capture: null as null | ((code: string) => void), touch: null as null | { mx: number; my: number; ax: number; ay: number; fire: boolean; /** sem mira manual: o jogo escolhe o alvo */ auto: boolean; h: Partial<Record<Act, boolean>> },
};
export const down = (code: string) => keys.has(code);
export const pressed = (code: string) => hit.has(code);

export function initInput(el: HTMLElement, toView: (x: number, y: number) => [number, number]) {
  addEventListener('keydown', (e) => {
    if (e.code === 'F11' || e.code === 'F12' || e.metaKey || (e.ctrlKey && e.code !== 'ControlLeft')) return;
    if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'F1'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    if (input.capture) { const f = input.capture; input.capture = null; f(e.code); return; }
    keys.add(e.code); hit.add(e.code); input.device = 'kb';
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  // sem isto, alt-tab deixava a tecla "presa" e o sapo andava sozinho
  const clear = () => { keys.clear(); mouse.down = mouse.rdown = false; };
  addEventListener('blur', clear); document.addEventListener('visibilitychange', clear);
  addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; [mouse.x, mouse.y] = toView(e.clientX, e.clientY); mouse.moved = 1; if (hyp(e.movementX, e.movementY) > 1) input.device = 'kb'; });
  addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch' && e.target !== el) return; [mouse.x, mouse.y] = toView(e.clientX, e.clientY); mouse.moved = 1; if (e.pointerType === 'touch') { input.device = 'touch'; mouse.click = true; return; } input.device = 'kb'; if (e.button === 0) { mouse.down = true; mouse.click = true; } if (e.button === 2) { mouse.rdown = true; hit.add('Mouse2'); } });
  addEventListener('pointerup', (e) => { if (e.button === 0) mouse.down = false; if (e.button === 2) mouse.rdown = false; });
  addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('wheel', (e) => { mouse.wheel += Math.sign(e.deltaY); }, { passive: true });
}
const DZ = 0.22;
/** Lê todos os dispositivos. Chamar uma vez por quadro, antes da lógica. */
export function pollInput(dt: number) {
  const b = S.o.binds, k = keys, pads = (navigator.getGamepads?.() ?? []).filter((g): g is Gamepad => !!g && g.connected && g.buttons.length > 9);
  input.padCount = pads.length;
  const P = input.players, prev = P.map((p) => ({ ...p.h }));
  const kb = P[0]; kb.mx = kb.my = 0; for (const a of ACTS) { P[0].h[a] = false; P[1].h[a] = false; } P[1].mx = P[1].my = 0;
  const sh = S.o.arrows === 'shoot', ar = (c: string) => !sh && k.has(c); if (k.has(b.left) || ar('ArrowLeft')) kb.mx--; if (k.has(b.right) || ar('ArrowRight')) kb.mx++;
  if (k.has(b.up) || ar('ArrowUp')) kb.my--; if (k.has(b.down) || ar('ArrowDown')) kb.my++;
  const l0 = hyp(kb.mx, kb.my); if (l0 > 1) { kb.mx /= l0; kb.my /= l0; }
  // setas atiram (notebook sem mouse); mexeu ou clicou com o mouse, a mira volta pra ele
  const on = (c: string) => k.has(c) || hit.has(c), ax = sh ? +on('ArrowRight') - +on('ArrowLeft') : 0, ay = sh ? +on('ArrowDown') - +on('ArrowUp') : 0; if (ax || ay) { const l = hyp(ax, ay); kb.ax = ax / l; kb.ay = ay / l; input.arrows = true; } else if (mouse.moved > 0 || mouse.down) input.arrows = false; if (input.device !== 'kb') input.arrows = false;
  kb.stick = input.device !== 'kb' || input.arrows;
  // `hit` cobre toques mais curtos que um quadro
  kb.h.fire = ((mouse.down || mouse.click) && input.device === 'kb') || !!(ax || ay); kb.h.jump = on(b.jump); kb.h.tongue = on(b.tongue) || mouse.rdown || hit.has('Mouse2'); kb.h.special = on(b.special); kb.h.interact = on(b.interact);
  const m = menu; for (const q in m) m[q as keyof Menu] = false;
  let nx = 0, ny = 0;
  pads.forEach((g, i) => {
    const pv = padPrev[g.index] ?? [], bt = g.buttons.map((x) => x.pressed || x.value > 0.4); padPrev[g.index] = bt;
    const just = (n: number) => !!bt[n] && !pv[n];
    const pa = (n: number) => (Math.abs(g.axes[n] ?? 0) > DZ ? g.axes[n] : 0);
    const lx = pa(0), ly = pa(1), rx = pa(2), ry = pa(3);
    if (bt.some(Boolean) || lx || ly || rx || ry) { if (!input.coop || pads.length > 1 && i === 0) input.device = 'pad'; }
    const who = input.coop && !input.remote ? (pads.length > 1 ? P[Math.min(i, 1)] : P[1]) : P[0];
    if (lx || ly) { who.mx = lx; who.my = ly; const l = hyp(lx, ly); if (l > 1) { who.mx /= l; who.my /= l; } }
    if (rx || ry) { const l = hyp(rx, ry); who.ax = rx / l; who.ay = ry / l; } else if (lx || ly) { if (!bt[7]) { const l = hyp(lx, ly); who.ax = lx / l; who.ay = ly / l; } }
    if (who === P[1] || input.device === 'pad') who.stick = true;
    who.h.fire ||= !!bt[7]; who.h.jump ||= !!bt[0] || !!bt[4]; who.h.tongue ||= !!bt[6] || !!bt[5]; who.h.special ||= !!bt[3]; who.h.interact ||= !!bt[2];
    if (lx > 0.5 || bt[15]) nx = 1; if (lx < -0.5 || bt[14]) nx = -1; if (ly > 0.5 || bt[13]) ny = 1; if (ly < -0.5 || bt[12]) ny = -1;
    m.ok ||= just(0); m.back ||= just(1); m.pause ||= just(9); m.alt ||= just(3) || just(2); m.tabL ||= just(4); m.tabR ||= just(5); m.any ||= bt.some((x, n) => x && !pv[n]);
  });
  kb.auto = kb.autofire = false; const t = input.touch; if (t && input.device === 'touch') { kb.auto = t.auto; kb.autofire = t.auto && S.o.autofire; kb.mx = t.mx; kb.my = t.my; kb.stick = true; if (t.ax || t.ay) { kb.ax = t.ax; kb.ay = t.ay; } else if (t.mx || t.my) { const l = hyp(t.mx, t.my) || 1; kb.ax = t.mx / l; kb.ay = t.my / l; } kb.h.fire ||= t.fire; for (const a of ACTS) if (t.h[a]) kb.h[a] = true; }
  const r = input.remote; if (r) { const q = P[1]; q.mx = r.mx; q.my = r.my; q.ax = r.ax; q.ay = r.ay; q.stick = true; for (const a of ACTS) q.h[a] = r.h[a]; }
  P.forEach((p, i) => ACTS.forEach((a) => { p.p[a] = p.h[a] && !prev[i][a]; }));
  // menus: teclado + direcional com repetição
  if (on('ArrowUp') || on('KeyW')) ny = -1; if (on('ArrowDown') || on('KeyS')) ny = 1; if (on('ArrowLeft') || on('KeyA')) nx = -1; if (on('ArrowRight') || on('KeyD')) nx = 1; for (const c of ['ArrowUp', 'KeyW', 'ArrowDown', 'KeyS', 'ArrowLeft', 'KeyA', 'ArrowRight', 'KeyD']) if (hit.has(c)) repDir = '';
  const dir = ny < 0 ? 'up' : ny > 0 ? 'down' : nx < 0 ? 'left' : nx > 0 ? 'right' : '';
  if (dir !== repDir) { repDir = dir; rep = 0.32; if (dir) m[dir as 'up'] = true; } else if (dir) { rep -= dt; if (rep <= 0) { rep = 0.1; m[dir as 'up'] = true; } }
  m.ok ||= hit.has('Enter') || hit.has('Space') || hit.has('KeyE'); m.back ||= hit.has('Escape') || hit.has('Backspace'); m.pause ||= hit.has('Escape') || hit.has('KeyP'); m.alt ||= hit.has('KeyR'); m.tabL ||= hit.has('KeyQ'); m.tabR ||= hit.has('KeyF') || hit.has('Tab');
  m.any ||= hit.size > 0 || mouse.click;
}
/** Limpa os eventos de "acabou de apertar". Chamar no fim do quadro. */
export function endInput() { hit.clear(); mouse.click = false; mouse.moved = 0; mouse.wheel = 0; }
export function rumble(a = 0.5, ms = 120) {
  for (const g of navigator.getGamepads?.() ?? []) (g as Gamepad & { vibrationActuator?: { playEffect?: (t: string, o: object) => Promise<unknown> } })?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: a, weakMagnitude: a * 0.6 })?.catch(() => {});
  if (input.device === 'touch') navigator.vibrate?.(ms * 0.4);
}
const NM: Record<string, string> = { Space: 'ESPAÇO', ShiftLeft: 'SHIFT', ShiftRight: 'SHIFT D', ControlLeft: 'CTRL', ControlRight: 'CTRL D', AltLeft: 'ALT', Tab: 'TAB', Enter: 'ENTER', Backspace: 'APAGAR', ArrowUp: 'CIMA', ArrowDown: 'BAIXO', ArrowLeft: 'ESQ.', ArrowRight: 'DIR.', Escape: 'ESC' };
export const keyName = (c: string) => NM[c] ?? c.replace(/^Key|^Digit/, '').replace('Numpad', 'NUM ').toUpperCase();
export function hint(a: Act | 'ok' | 'back' | 'alt' | 'pause'): string {
  if (input.device === 'pad') return { fire: 'RT', jump: 'A', tongue: 'LT', special: 'Y', interact: 'X', ok: 'A', back: 'B', alt: 'Y', pause: 'START' }[a];
  if (a === 'fire') return 'CLIQUE'; if (a === 'ok') return 'ENTER'; if (a === 'back' || a === 'pause') return 'ESC'; if (a === 'alt') return 'R';
  return keyName(S.o.binds[a]);
}
