import type { DataConnection, MediaConnection, Peer } from 'peerjs';
import { app } from '../app.ts';
import { audioStream } from '../core/audio.ts';
import { input, mouse, type Act } from '../core/input.ts';
import type { World } from '../game/world.ts';

/**
 * Co-op online sem servidor de jogo: quem cria a sala roda a partida e transmite tela + som (WebRTC);
 * o convidado só manda os comandos. Assim os dois nunca saem de sincronia.
 */
type Msg = { t: 'in'; mx: number; my: number; ax: number; ay: number; m: [number, number] | null; h: Record<Act, boolean> } | { t: 'bye' } | { t: 'full' };
export type NetState = 'off' | 'abrindo' | 'esperando' | 'ligado' | 'erro';
const AB = 'ABCDEFGHJKLMNPRSTUVXZ', PRE = 'sapinhos-sapecas-v1-';
const okMsg = (d: unknown): d is Msg => !!d && typeof d === 'object' && typeof (d as Msg).t === 'string';
const num = (v: unknown, a = -1, b = 1) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : 0);
let mpos: [number, number] | null = null, lastIn = 0;
export const net = {
  state: 'off' as NetState, code: '', err: '', role: '' as '' | 'host' | 'guest', peer: null as Peer | null, conn: null as DataConnection | null, video: null as HTMLVideoElement | null, canvas: null as unknown as HTMLCanvasElement, onJoin: null as null | (() => void), onLeave: null as null | (() => void),
  async open(id?: string): Promise<Peer> {
    const { Peer } = await import('peerjs'), q = new URLSearchParams(location.search).get('peer'), o = q ? { host: q.split(':')[0], port: +(q.split(':')[1] || 443), path: '/', secure: !q.includes('127.0.0.1') && !q.includes('localhost') } : {}; const p = id ? new Peer(id, o) : new Peer(o);
    return new Promise((ok, no) => { const t = setTimeout(() => no(new Error('tempo')), 12000); p.on('open', () => { clearTimeout(t); ok(p); }); p.on('error', (e) => { clearTimeout(t); no(e); this.fail(e.type === 'peer-unavailable' ? 'Sala não encontrada. Confira o código.' : 'Sem conexão com o servidor de salas.'); }); });
  },
  fail(s: string) { if (this.state === 'off') return; this.close(); this.state = 'erro'; this.err = s; },
  async host() {
    this.close(); this.role = 'host'; this.state = 'abrindo'; this.code = Array.from({ length: 5 }, () => AB[(Math.random() * AB.length) | 0]).join('');
    try { const p = (this.peer = await this.open(PRE + this.code)); if (this.role !== 'host') return p.destroy(); this.state = 'esperando';
      p.on('connection', (c) => { if (this.conn) { c.on('open', () => { void c.send({ t: 'full' }); setTimeout(() => c.close(), 400); }); return; } this.conn = c;
        c.on('open', () => { const st = this.canvas.captureStream(60), au = audioStream(); au?.getAudioTracks().forEach((t) => st.addTrack(t)); st.getVideoTracks().forEach((t) => { t.contentHint = 'detail'; }); const call: MediaConnection = p.call(c.peer, st); setTimeout(() => { for (const s of call.peerConnection?.getSenders() ?? []) if (s.track?.kind === 'video') { const q = s.getParameters(); q.encodings ??= [{}]; for (const e of q.encodings) { e.maxBitrate = 6e6; e.maxFramerate = 60; } void s.setParameters(q).catch(() => {}); } }, 800); input.coop = true; input.remote = { mx: 0, my: 0, ax: 1, ay: 0, h: { fire: false, jump: false, tongue: false, special: false, interact: false } }; this.state = 'ligado'; this.onJoin?.(); });
        c.on('data', (d) => { if (!okMsg(d) || !input.remote) return; if (d.t === 'bye') return this.lost(); if (d.t !== 'in') return; const r = input.remote; r.mx = num(d.mx); r.my = num(d.my); r.ax = num(d.ax); r.ay = num(d.ay); mpos = Array.isArray(d.m) ? [num(d.m[0], 0, 640), num(d.m[1], 0, 360)] : null; for (const k in r.h) r.h[k as Act] = !!d.h?.[k as Act]; }); c.on('close', () => this.lost()); });
    } catch { this.fail('Não deu pra criar a sala. Verifique a internet.'); }
  },
  async join(code: string) {
    this.close(); this.role = 'guest'; this.state = 'abrindo'; this.code = code;
    try { const p = (this.peer = await this.open()); const c = (this.conn = p.connect(PRE + code, { reliable: false })); const t = setTimeout(() => { if (this.state === 'abrindo') this.fail('Sala não encontrada. Confira o código.'); }, 12000);
      c.on('data', (d) => { if (okMsg(d) && d.t === 'full') this.fail('Essa sala já está cheia.'); if (okMsg(d) && d.t === 'bye') this.lost(); }); c.on('close', () => this.lost());
      p.on('call', (m) => { m.answer(); m.on('stream', (s) => { clearTimeout(t); if (this.video) { this.video.srcObject = s; return; } const v = document.createElement('video'); v.playsInline = true; v.autoplay = true; v.srcObject = s; void v.play().catch(() => { v.muted = true; void v.play(); }); this.video = v; this.state = 'ligado'; this.onJoin?.(); }); });
    } catch { this.fail('Não deu pra entrar na sala. Verifique a internet.'); }
  },
  /** Convidado: envia o estado dos comandos (até 60x por segundo). */
  sendInput(now: number) { if (!this.conn?.open || now - lastIn < 15) return; lastIn = now; const p = input.players[0]; void this.conn.send({ t: 'in', mx: p.mx, my: p.my, ax: p.ax, ay: p.ay, m: p.stick ? null : [mouse.x, mouse.y], h: { ...p.h } } satisfies Msg); },
  /** Anfitrião: converte o cursor do convidado em direção de mira. */
  aim(w: World) { const p = w.players[1], r = input.remote; if (!p || !r || !mpos) return; const dx = mpos[0] + w.cx - p.x, dy = mpos[1] + w.cy + 8 - p.y, l = Math.hypot(dx, dy) || 1; r.ax = dx / l; r.ay = dy / l; input.players[1].ax = r.ax; input.players[1].ay = r.ay; },
  lost() { const was = this.state === 'ligado'; this.close(); if (was) { app.toasts.push({ ic: 'q', a: 'Conexão perdida', b: 'Seu amigo foi buscar um lanche.', t: 0 }); this.onLeave?.(); } },
  close() { if (this.conn?.open) void this.conn.send({ t: 'bye' }); const p = this.peer, c = this.conn; this.peer = null; this.conn = null; this.role = ''; this.state = 'off'; if (this.video) { this.video.srcObject = null; this.video = null; } if (input.remote) { input.remote = null; input.coop = false; } setTimeout(() => { c?.close(); p?.destroy(); }, 60); },
};
addEventListener('pagehide', () => net.close());
