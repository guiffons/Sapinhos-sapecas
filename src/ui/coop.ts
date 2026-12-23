import { app, type Modal, type Scene } from '../app.ts';
import { sfx, unlockAudio } from '../core/audio.ts';
import { hint, input, menu, mouse, pressed } from '../core/input.ts';
import { net } from '../net/coop.ts';
import { frog } from '../gfx/frogs.ts';
import { C, css } from '../gfx/pal.ts';
import { spr } from '../gfx/pix.ts';
import { text, wrap } from '../gfx/text.ts';
import { Play, startCamp } from '../scenes/play.ts';
import { title_ } from '../scenes/title.ts';
import { box, button, dim, H, lines, Nav, panel, title, U, W, type G } from './kit.ts';

const AB = 'ABCDEFGHJKLMNPRSTUVXZ';
export class CoopMenu implements Modal {
  nav = new Nav(); pg: 'main' | 'local' | 'host' | 'join' = 'main'; code = '';
  frame(g: G, dt: number) {
    // digitando o código, letra é só letra (E, Z, X, W, A... também são atalhos de menu)
    if (this.pg === 'join' && [...AB].some((c) => pressed('Key' + c))) for (const q in menu) menu[q as keyof typeof menu] = false;
    dim(g, 0.72); panel(g, 110, 40, 420, 280); title(g, 'Jogar com um Amigo', W / 2, 54); for (const [i, x] of [[0, 160], [1, 480]] as const) spr(g, frog(i, { dir: 0, eyes: 2, sq: Math.sin(app.t * 5 + i * 3) > 0 ? 1 : 0 }, { s: 1.5 }), x, 132, { flip: i === 1 }); this.nav.begin(dt); const n = this.nav, bk = (s = 'Voltar') => button(g, n, W / 2 - 50, 292, 100, 18, s, { c: 0x4a5a60 }) || menu.back;
    if (this.pg === 'main') { if (button(g, n, 200, 88, 240, 34, 'No mesmo computador', { c: 1, sub: 'um no teclado, outro no controle' })) { this.pg = 'local'; n.sel = 0; } if (button(g, n, 200, 142, 240, 34, 'Criar sala online', { c: 0x2c8a98, sub: 'você hospeda e passa o código' })) { this.pg = 'host'; n.sel = 0; void net.host(); net.onJoin = () => { sfx('ach'); if (app.scene.k === 'title') { app.clear(); startCamp(); } }; net.onLeave = leave; } if (button(g, n, 200, 196, 240, 34, 'Entrar numa sala', { c: 0x7c38ac, sub: 'digite o código do seu amigo' })) { this.pg = 'join'; this.code = ''; n.sel = 0; } lines(g, wrap('Na Steam, o modo local funciona com o *Remote Play Together*.', 380), 150, 252, { c: 0x9ab4ac, hi: C.yellow }); if (bk()) return true; return; }
    if (this.pg === 'local') { const ok = input.padCount > 0; lines(g, wrap(ok ? `Controle encontrado! ${input.padCount > 1 ? 'Com dois controles, cada um usa o seu.' : 'Jogador 1: teclado e mouse. Jogador 2: controle.'}` : 'Ligue um controle e *aperte qualquer botão nele* pra gente enxergar.', 340), 150, 158, { c: ok ? C.lime : C.cream, hi: C.yellow }); if (button(g, n, 220, 210, 200, 28, 'Bora!', { f: 'big', dis: !ok })) { input.coop = true; startCamp(); return true; } if (bk()) { this.pg = 'main'; n.sel = 0; } return; }
    const st = net.state; if (this.pg === 'host') { if (st === 'erro') lines(g, wrap(net.err, 340), 150, 170, { c: 0xff8a7a }); else { text(g, 'Código da sala', W / 2, 148, { al: 'c', c: C.cream }); this.boxes(g, st === 'abrindo' ? '' : net.code); text(g, st === 'abrindo' ? 'Abrindo a sala...' : 'Esperando seu amigo entrar...', W / 2, 216, { al: 'c', c: C.lime, wave: 1, t: app.t }); lines(g, wrap('Você roda o jogo e seu amigo recebe a imagem. Funciona melhor com internet boa.', 360), 142, 240, { c: 0x9ab4ac }); } if (bk('Cancelar')) { net.close(); this.pg = 'main'; n.sel = 1; } return; }
    text(g, st === 'erro' ? net.err : st === 'abrindo' ? 'Procurando a sala...' : 'Digite o código', W / 2, 92, { al: 'c', c: st === 'erro' ? 0xff8a7a : C.cream }); this.boxes(g, this.code, 108); if (st !== 'abrindo') { for (const c of AB) if (pressed('Key' + c)) this.put(c); if (pressed('Backspace')) { this.code = this.code.slice(0, -1); return; } [...AB].forEach((c, i) => { if (button(g, n, 174 + (i % 7) * 42, 158 + Math.floor(i / 7) * 32, 34, 20, c, { c: 0x3a5a64 })) this.put(c); }); if (button(g, n, 340, 262, 100, 18, 'Entrar', { dis: this.code.length < 5 })) this.go(); if (button(g, n, 200, 262, 100, 18, 'Apagar', { c: 0x8a2430 })) this.code = this.code.slice(0, -1); } if (button(g, n, W / 2 - 50, 292, 100, 18, 'Voltar', { c: 0x4a5a60 }) || pressed('Escape')) { net.close(); this.pg = 'main'; n.sel = 2; } return;
  }
  put(c: string) { if (this.code.length < 5) { this.code += c; sfx('move'); if (this.code.length === 5) this.go(); } }
  go() { net.onJoin = () => app.to(new Guest()); net.onLeave = () => app.to(title_); void net.join(this.code); }
  boxes(g: G, s: string, y = 166) { for (let i = 0; i < 5; i++) { const x = W / 2 - 95 + i * 39; box(g, x, y, 34, 34, U.line, 3); box(g, x + 1, y + 1, 32, 32, U.card, 3); if (s[i]) text(g, s[i], x + 18, y + 11, { al: 'c', f: 'big', c: C.cream, out: C.ink }); else if (s.length === i && Math.sin(app.t * 6) > 0) { g.fillStyle = css(C.lime); g.fillRect(x + 10, y + 25, 14, 2); } } }
}
/** Amigo saiu: a partida continua com quem ficou. */
function leave() { const w = app.world; if (w && w.players.length > 1) { for (const e of w.players[1].tg.en) e.grab = null; w.players.length = 1; w.allies = w.allies.filter((a) => a.p === w.players[0]); if (w.players[0].dead && !w.camp) w.players[0].revive(2); w.near[1] = null; } }
/** Tela do convidado: recebe a imagem do anfitrião. */
class Guest implements Scene { k = 'guest'; t = 0; enter() { unlockAudio(); }
  frame(g: G, dt: number) { this.t += dt; const v = net.video; if (v && v.readyState >= 2) g.drawImage(v, 0, 0, W, H); else { g.fillStyle = css(C.night); g.fillRect(0, 0, W, H); text(g, 'Esperando a imagem...', W / 2, 176, { al: 'c', c: C.lime }); } if (this.t < 7) { text(g, 'Você é o jogador 2 (anel azul). Nas mutações: esquerda/direita e pular.', W / 2, 292, { al: 'c', c: C.cream, out: C.ink }); text(g, `${hint('back')} sai da sala`, W / 2, 305, { al: 'c', f: 'tiny', c: C.gray, out: C.ink }); } net.sendInput(performance.now()); if (menu.pause && this.t > 1 && !app.modals.length) { net.close(); app.to(title_); } if (net.state !== 'ligado' && app.fade.t < 0) app.to(title_); }
}
void Play; void mouse;
