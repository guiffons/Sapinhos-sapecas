import { app } from './app.ts';
import { sfx, tickMusic, unlockAudio } from './core/audio.ts';
import { endInput, initInput, input, menu, mouse, pollInput } from './core/input.ts';
import { S, store } from './core/save.ts';
import { afterPoll, drawTouch, initTouch, insets, pollTouch } from './core/touch.ts';
import { MAXX, RS, V } from './core/view.ts';
import { onToast } from './game/progress.ts';
import { net } from './net/coop.ts';
import { toggleFull } from './platform.ts';
import { title_ } from './scenes/title.ts';
import { toastDraw } from './ui/hud.ts';

const W = 640, H = 360, out = document.getElementById('jogo') as HTMLCanvasElement, o = out.getContext('2d', { alpha: false })!;
const view = document.createElement('canvas'); view.width = W * RS; view.height = H * RS; const g = view.getContext('2d', { alpha: false })!; g.imageSmoothingEnabled = false; net.canvas = view;
/**
 * Encaixa o jogo na tela. Tela mais comprida que 16:9 mostra mais brejo dos lados em vez de tarja preta;
 * no celular em pé o jogo sobe e o polegar ganha o espaço de baixo.
 */
function fit() {
  const w = innerWidth, h = innerHeight, d = devicePixelRatio || 1, up = h > w * 1.15 && input.device === 'touch';
  V.x = net.role === 'host' || up || S.o.integer ? 0 : Math.max(0, Math.min(MAXX, Math.round((w / h) * H - W) >> 1)); const TW = W + V.x * 2;
  let s = Math.min(w / TW, h / H); if (S.o.integer) s = Math.max(1 / d, Math.floor(s * d) / d); const k = Math.max(RS, Math.min(6, Math.ceil((s * d - 0.01) / RS) * RS));
  if (view.width !== TW * RS) { view.width = TW * RS; g.imageSmoothingEnabled = false; } out.width = TW * k; out.height = H * k; o.imageSmoothingEnabled = false;
  const y = up ? Math.round(Math.max(insets()[0] + 62, (h - 330 - H * s) / 2)) : Math.round((h - H * s) / 2), left = Math.round((w - TW * s) / 2), q = insets(); V.sl = Math.max(0, (q[3] - left) / s); V.sr = Math.max(0, (q[1] - left) / s); Object.assign(out.style, { width: TW * s + 'px', height: H * s + 'px', left: left + 'px', top: y + 'px' });
}
addEventListener('resize', fit); fit(); let role = net.role, dev = input.device;
const toView = (x: number, y: number): [number, number] => { const r = out.getBoundingClientRect(); return [((x - r.left) / r.width) * (W + V.x * 2) - V.x, ((y - r.top) / r.height) * H]; };
initInput(out, toView); initTouch(); for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, unlockAudio, { capture: true }); addEventListener('keydown', (e) => { if (e.code === 'F11') { e.preventDefault(); toggleFull(); } });
onToast((ic, a, b) => app.toasts.push({ ic, a, b, t: 0 })); addEventListener('pagehide', store);

/** Gancho de teste: um robô pode assumir os controles (tools/robo.js). */
let robo: ((dt: number) => void) | null = null;
let last = performance.now(), errs = 0, manual = false;
function step(dt: number) {
  if (role !== net.role || dev !== input.device) { role = net.role; dev = input.device; fit(); } app.t += dt; g.setTransform(RS, 0, 0, RS, V.x * RS, 0); pollTouch(); pollInput(dt); afterPoll(); robo?.(dt);
  const f = app.fade; if (f.t >= 0) { f.t += dt; if (f.mid && f.t >= f.d) { const m = f.mid; f.mid = null; f.t = f.d; m(); } if (f.t > f.d * 2) f.t = -1; }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; app.scene.frame(g, dt); if (V.x && !app.scene.wide) { g.fillStyle = '#05070f'; g.fillRect(-V.x, 0, V.x, H); g.fillRect(W, 0, V.x, H); } const top = app.modals[app.modals.length - 1]; if (top?.frame(g, dt)) app.close(top);
  const t = app.toasts[0]; if (t) { if (t.t === 0) sfx('larva'); t.t += dt; toastDraw(g, t); if (t.t > 4) app.toasts.shift(); }
  if (input.device === 'kb' && (app.scene.k !== 'play' || app.modals.length)) cursor();
  if (f.t >= 0) wipe_(f.t / f.d); if (!app.fast) drawTouch(app.scene.k === 'play' && !app.modals.length ? app.world : null); endInput();
}
const CUR = ['X', 'XX', 'XoX', 'XooX', 'XoooX', 'XooooX', 'XoooooX', 'XooooXXX', 'XoXooX', 'XX XooX', 'X  XooX', '    XX'];
function cursor() { const x = Math.round(mouse.x), y = Math.round(mouse.y); CUR.forEach((r, j) => [...r].forEach((c, i) => { if (c !== ' ') { g.fillStyle = c === 'X' ? '#1a1020' : j < 4 ? '#e2fa84' : '#b8ea5a'; g.fillRect(x + i, y + j, 1, 1); } })); }
/** Transição: cortina de bolhas. */
function wipe_(k: number) { const v = k < 1 ? k : 2 - k; g.fillStyle = '#05070f'; if (v >= 0.98) { g.fillRect(-V.x, 0, W + V.x * 2, H); return; } const n = 40; for (let y = 0; y < H; y += n) for (let x = -160; x < W + 160; x += n) { const q = Math.max(0, Math.min(1, v * 1.7 - (k < 1 ? x : W - x) / W * 0.6)), r = Math.round(q * 30); for (let i = -r; i < r; i += 2) { const s = Math.round(Math.sqrt(r * r - i * i)); g.fillRect(x + n / 2 - s, y + n / 2 + i, s * 2, 2); } } }
function loop(now: number) {
  requestAnimationFrame(loop); if (manual) return; const dt = Math.min(1 / 30, Math.max(0.001, (now - last) / 1000)); last = now;
  try { step(dt); tickMusic(); errs = 0; } catch (e) { console.error(e); if (++errs > 30) { errs = 0; app.clear(); app.fade.t = -1; app.scene = title_; title_.enter!(); } } // um erro nunca congela o jogo
  o.drawImage(view, 0, 0, out.width, out.height);
}
app.scene = title_; title_.enter!(); requestAnimationFrame(loop);
if (import.meta.env.DEV || location.hash === '#teste') Object.assign(globalThis, { __app: app, __S: () => S, __in: input, __net: net, __menu: menu, __mouse: mouse, __g: g, __robo: (f: typeof robo, m: boolean) => { robo = f; manual = m; }, __step: (dt: number) => { step(dt); o.drawImage(view, 0, 0, out.width, out.height); } });
