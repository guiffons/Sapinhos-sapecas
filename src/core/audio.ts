import { S } from './save.ts';

// Todo o som é sintetizado na hora: nenhum arquivo de áudio, nenhum direito autoral pra resolver.
let ac: AudioContext | null = null, mGain: GainNode, sGain: GainNode, drumG: GainNode, leadG: GainNode, noiseB: AudioBuffer, mFilt: BiquadFilterNode, master: GainNode;
const waves: Record<string, PeriodicWave> = {};
export function audioReady() { return !!ac && ac.state === 'running'; }
/** Precisa ser chamado num gesto do usuário (regra dos navegadores). */
export function unlockAudio() {
  if (!ac) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; if (!AC) return;
    ac = new AC({ latencyHint: 'interactive' });
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.connect(ac.destination);
    master = ac.createGain(); master.connect(comp);
    mGain = ac.createGain(); sGain = ac.createGain(); mFilt = ac.createBiquadFilter(); mFilt.type = 'lowpass'; mFilt.frequency.value = 18000;
    mGain.connect(mFilt); mFilt.connect(master); sGain.connect(master); drumG = ac.createGain(); drumG.connect(mGain); leadG = ac.createGain(); leadG.connect(mGain);
    noiseB = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    for (const [k, duty] of [['p12', 0.125], ['p25', 0.25], ['p50', 0.5]] as const) { const n = 24, re = new Float32Array(n), im = new Float32Array(n); for (let i = 1; i < n; i++) { re[i] = (2 / (i * Math.PI)) * Math.sin(i * Math.PI * duty) * Math.cos(i * Math.PI * duty); im[i] = (2 / (i * Math.PI)) * Math.sin(i * Math.PI * duty) ** 2; } waves[k] = ac.createPeriodicWave(re, im); }
    applyVolume();
  }
  if (ac.state !== 'running') void ac.resume();
}
export function applyVolume() { if (!ac) return; mGain.gain.setTargetAtTime(S.o.music * 0.42, ac.currentTime, 0.05); sGain.gain.setTargetAtTime(S.o.sfx * 0.8, ac.currentTime, 0.05); }
/** Abafa a música (pausa, menus de escolha). */
export function muffle(on: boolean) { if (ac) mFilt.frequency.setTargetAtTime(on ? 520 : 18000, ac.currentTime, 0.12); }
export function audioStream(): MediaStream | null { if (!ac) return null; const d = ac.createMediaStreamDestination(); master.connect(d); return d.stream; }
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) void ac.suspend(); else void ac.resume(); });

type Wave = 'p12' | 'p25' | 'p50' | 'triangle' | 'sine' | 'sawtooth' | 'square';
function tone(w: Wave, f0: number, f1: number, t: number, dur: number, v: number, out: AudioNode, o: { a?: number; vib?: number; trem?: number; lp?: number; hold?: boolean } = {}) {
  if (!ac) return; const os = ac.createOscillator(), g = ac.createGain();
  if (waves[w]) os.setPeriodicWave(waves[w]); else os.type = w as OscillatorType;
  os.frequency.setValueAtTime(Math.max(20, f0), t); if (f1 !== f0) os.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + (o.a ?? 0.004)); if (o.hold) g.gain.setValueAtTime(v * 0.8, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  if (o.vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 6; lg.gain.value = f0 * o.vib; l.connect(lg); lg.connect(os.frequency); l.start(t + dur * 0.3); l.stop(t + dur); }
  let n: AudioNode = os; if (o.lp) { const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = o.lp; fl.Q.value = 3; n.connect(fl); n = fl; }
  if (o.trem) { const tg = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); tg.gain.value = 0.5; l.type = 'square'; l.frequency.value = o.trem; lg.gain.value = 0.5; l.connect(lg); lg.connect(tg.gain); n.connect(tg); n = tg; l.start(t); l.stop(t + dur); }
  n.connect(g); g.connect(out); os.start(t); os.stop(t + dur + 0.02);
}
function nz(t: number, dur: number, v: number, f: number, out: AudioNode, type: BiquadFilterType = 'bandpass', f1 = f, q = 1) {
  if (!ac) return; const s = ac.createBufferSource(), g = ac.createGain(), fl = ac.createBiquadFilter(); s.buffer = noiseB; s.loop = true; fl.type = type; fl.Q.value = q;
  fl.frequency.setValueAtTime(f, t); if (f1 !== f) fl.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(fl); fl.connect(g); g.connect(out); s.start(t, Math.random() * 0.8); s.stop(t + dur + 0.02);
}
/** Coaxar: serra grave picotada num filtro ressonante. O instrumento oficial do brejo. */
function croak(t: number, f: number, dur: number, v: number, out: AudioNode) { tone('sawtooth', f * 0.9, f * 1.25, t, dur, v, out, { trem: 34, lp: f * 5 }); tone('p25', f * 2, f * 2.4, t, dur * 0.8, v * 0.35, out, { trem: 34, lp: f * 8 }); }

const last: Record<string, number> = {};
export type Sfx = keyof typeof FX;
const rnd = (a: number) => 1 + (Math.random() - 0.5) * a;
const FX = {
  cuspe: (t: number, o: AudioNode) => { tone('p25', 520 * rnd(0.2), 190, t, 0.09, 0.13, o); nz(t, 0.05, 0.1, 1800, o); },
  bolha: (t: number, o: AudioNode) => tone('sine', 480 * rnd(0.4), 1100, t, 0.07, 0.12, o),
  bomba: (t: number, o: AudioNode) => { tone('triangle', 190, 70, t, 0.2, 0.34, o); nz(t, 0.1, 0.16, 500, o); },
  chicote: (t: number, o: AudioNode) => { nz(t, 0.09, 0.26, 900, o, 'bandpass', 4200, 2); tone('p12', 900, 300, t + 0.03, 0.05, 0.09, o); },
  girino: (t: number, o: AudioNode) => { for (let i = 0; i < 3; i++) tone('triangle', (560 + i * 120) * rnd(0.1), 380, t + i * 0.025, 0.07, 0.12, o); },
  onda: (t: number, o: AudioNode) => { tone('sine', 220, 660, t, 0.24, 0.22, o, { vib: 0.08 }); tone('p12', 440, 220, t, 0.18, 0.05, o); },
  lua: (t: number, o: AudioNode) => { tone('triangle', 660, 990, t, 0.16, 0.16, o); nz(t, 0.12, 0.05, 3000, o); },
  hit: (t: number, o: AudioNode) => { tone('p50', 240 * rnd(0.3), 90, t, 0.06, 0.13, o); nz(t, 0.04, 0.11, 2200, o); },
  crit: (t: number, o: AudioNode) => { tone('p25', 880, 220, t, 0.12, 0.16, o); nz(t, 0.08, 0.2, 3200, o); },
  kill: (t: number, o: AudioNode) => { tone('p50', 330 * rnd(0.2), 55, t, 0.16, 0.18, o); nz(t, 0.14, 0.2, 1100, o, 'lowpass', 200); },
  hurt: (t: number, o: AudioNode) => { tone('sawtooth', 300, 70, t, 0.3, 0.26, o, { trem: 26 }); nz(t, 0.18, 0.28, 700, o); },
  jump: (t: number, o: AudioNode) => tone('p25', 210, 560, t, 0.13, 0.14, o), land: (t: number, o: AudioNode) => { nz(t, 0.07, 0.17, 320, o, 'lowpass'); tone('sine', 110, 60, t, 0.07, 0.18, o); },
  tongue: (t: number, o: AudioNode) => { tone('p12', 300, 1300, t, 0.09, 0.13, o); nz(t, 0.06, 0.08, 4000, o); }, gulp: (t: number, o: AudioNode) => { tone('sine', 260, 720, t, 0.08, 0.3, o); tone('sine', 520, 130, t + 0.09, 0.14, 0.34, o); },
  gold: (t: number, o: AudioNode) => { const f = 1180 * rnd(0.12); tone('p25', f, f, t, 0.05, 0.08, o); tone('p25', f * 1.5, f * 1.5, t + 0.05, 0.09, 0.08, o); }, xp: (t: number, o: AudioNode) => tone('triangle', 700 * rnd(0.5), 1100, t, 0.04, 0.07, o),
  heart: (t: number, o: AudioNode) => [523, 659, 784].forEach((f, i) => tone('triangle', f, f, t + i * 0.06, 0.13, 0.2, o)), larva: (t: number, o: AudioNode) => [784, 988, 1175, 1568].forEach((f, i) => tone('p25', f, f, t + i * 0.055, 0.16, 0.12, o)),
  level: (t: number, o: AudioNode) => [392, 523, 659, 784, 1047].forEach((f, i) => { tone('p50', f, f, t + i * 0.07, 0.2, 0.12, o); tone('triangle', f / 2, f / 2, t + i * 0.07, 0.2, 0.15, o); }),
  fusion: (t: number, o: AudioNode) => { [262, 330, 392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone('p25', f, f * 1.01, t + i * 0.06, 0.34, 0.11, o)); nz(t, 0.6, 0.14, 400, o, 'bandpass', 5000, 3); },
  move: (t: number, o: AudioNode) => tone('p25', 440, 480, t, 0.03, 0.08, o), ok: (t: number, o: AudioNode) => { croak(t, 150, 0.09, 0.2, o); tone('p25', 660, 880, t, 0.09, 0.1, o); }, back: (t: number, o: AudioNode) => tone('p25', 420, 210, t, 0.1, 0.1, o), nope: (t: number, o: AudioNode) => { tone('p50', 150, 130, t, 0.09, 0.15, o); tone('p50', 120, 100, t + 0.1, 0.13, 0.15, o); },
  boom: (t: number, o: AudioNode) => { nz(t, 0.42, 0.5, 900, o, 'lowpass', 60); tone('sine', 130, 34, t, 0.36, 0.5, o); }, zap: (t: number, o: AudioNode) => { tone('sawtooth', 1500 * rnd(0.4), 180, t, 0.11, 0.1, o, { trem: 60 }); nz(t, 0.09, 0.14, 5200, o, 'highpass'); },
  door: (t: number, o: AudioNode) => { nz(t, 0.22, 0.26, 260, o, 'lowpass'); tone('triangle', 90, 60, t, 0.2, 0.3, o); }, clear: (t: number, o: AudioNode) => [523, 784, 1047].forEach((f, i) => tone('p25', f, f, t + i * 0.09, 0.22, 0.13, o)), chest: (t: number, o: AudioNode) => { nz(t, 0.1, 0.2, 800, o); [330, 415, 494, 659, 831].forEach((f, i) => tone('p25', f, f, t + 0.1 + i * 0.06, 0.2, 0.12, o)); }, buy: (t: number, o: AudioNode) => { tone('p25', 988, 988, t, 0.07, 0.13, o); tone('p25', 1319, 1319, t + 0.07, 0.22, 0.13, o); },
  splash: (t: number, o: AudioNode) => { nz(t, 0.24, 0.24, 1600, o, 'bandpass', 500); tone('sine', 300, 700, t + 0.04, 0.08, 0.08, o); }, shield: (t: number, o: AudioNode) => { tone('sine', 900, 1500, t, 0.18, 0.24, o); nz(t, 0.08, 0.1, 5000, o); }, brk: (t: number, o: AudioNode) => { nz(t, 0.12, 0.26, 1400, o, 'bandpass', 500); tone('p50', 180, 80, t, 0.07, 0.12, o); },
  super: (t: number, o: AudioNode) => { croak(t, 95, 0.4, 0.4, o); tone('p25', 220, 1320, t, 0.36, 0.17, o); nz(t, 0.4, 0.18, 600, o, 'bandpass', 5000); }, roar: (t: number, o: AudioNode) => { croak(t, 52, 0.95, 0.55, o); nz(t, 0.8, 0.24, 240, o, 'lowpass'); }, warn: (t: number, o: AudioNode) => { tone('p50', 620, 620, t, 0.05, 0.11, o); tone('p50', 780, 780, t + 0.07, 0.06, 0.11, o); }, eshot: (t: number, o: AudioNode) => tone('p12', 300 * rnd(0.2), 150, t, 0.08, 0.08, o),
  die: (t: number, o: AudioNode) => { [392, 370, 349, 330, 262, 196].forEach((f, i) => tone('p25', f, f * 0.97, t + i * 0.13, 0.17, 0.16, o)); croak(t + 0.85, 60, 0.6, 0.4, o); }, croak: (t: number, o: AudioNode) => croak(t, 120 * rnd(0.6), 0.18, 0.2, o), kick: (t: number, o: AudioNode) => { tone('sine', 220, 50, t, 0.16, 0.6, o); nz(t, 0.05, 0.3, 2400, o); }, ach: (t: number, o: AudioNode) => [659, 784, 1047, 1319, 1568].forEach((f, i) => tone('triangle', f, f, t + i * 0.08, 0.3, 0.16, o)),
};
export function sfx(k: Sfx, delay = 0) {
  if (!ac || ac.state !== 'running' || S.o.sfx <= 0) return; const t = ac.currentTime + delay;
  if (t - (last[k] ?? -1) < 0.032) return; last[k] = t; FX[k](t, sGain);
}
/** Voz de diálogo: um coaxinho por sílaba, tom muda por personagem. */
export function voice(p: number) { if (!ac || ac.state !== 'running') return; const f = 150 * p * rnd(0.22); tone('sawtooth', f, f * 1.18, ac.currentTime, 0.055, 0.13 * S.o.sfx, sGain, { trem: 40, lp: f * 6 }); tone('p25', f * 2, f * 2.2, ac.currentTime, 0.045, 0.04 * S.o.sfx, sGain); }

// ---------------------------------------------------------------- MÚSICA
interface Track { bpm: number; root: number; sc: number[]; sw?: number; prog: number[]; bass: string; lead: string[]; arp?: string; k: string; s: string; h: string; lw?: Wave; croak?: string; lv?: number }
const MIN = [0, 2, 3, 5, 7, 8, 10], MAJ = [0, 2, 4, 5, 7, 9, 11], DOR = [0, 2, 3, 5, 7, 9, 10], PHR = [0, 1, 3, 5, 7, 8, 10], HAR = [0, 2, 3, 5, 7, 8, 11];
// Passos de semicolcheia: 0-9/a-e = grau da escala, '-' segura, '.' pausa. lead: cada string = 1 compasso.
const TR: Record<string, Track> = {
  title: { bpm: 104, root: 48, sc: MAJ, sw: 0.18, prog: [0, 5, 3, 4], bass: '0..0..4.0...4.2.', lead: ['7.9.b---9.7.....', '7.9.c---b.9.....', '9.b.c-b-9.7.5---', '8---9-8-7.......', '7.9.b---9.7.....', 'c.b.9---7.5.....', '5.7.9-7-5.4.3---', '4---6---7-......'], arp: '0.2.4.2.0.2.4.2.', k: 'x.......x..x....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', lw: 'p25', croak: '..............0.' },
  camp: { bpm: 84, root: 45, sc: DOR, sw: 0.22, prog: [0, 3, 0, 4], bass: '0.....0.4.......', lead: ['................', '4---5---7-------', '................', '8---7---5---4---', '................', '9---7---5-------', '4-5-4---2-------', '0---------......'], arp: '0..2..4...2..4..', k: 'x...............', s: '................', h: '....x.......x...', lw: 'triangle', croak: '............0..0' },
  b0: { bpm: 118, root: 45, sc: DOR, sw: 0.2, prog: [0, 0, 3, 4], bass: '0.00..4.0.0.7.4.', lead: ['7-.7-.9.7.5.4...', '4.5.7---........', 'a-.a-.b.a.9.7...', '9.8.7---5.4.....', '7-.7-.9.7.5.4...', '4.5.7---9---....', 'c-.b-.a.9.7.5...', '4---5---7-......'], arp: '..4...4...4...4.', k: 'x..x..x.x..x....', s: '....x.......x..x', h: 'x.xxx.x.x.xxx.x.', lw: 'p25', croak: '......0.......0.' },
  b1: { bpm: 112, root: 43, sc: MIN, sw: 0.24, prog: [0, 0, 5, 4], bass: '0..0..0.3.0.6.7.', lead: ['7..7..6.7..9....', '................', '7..7..6.5..4....', '2.3.4---........', 'b..b..a.9..7....', '................', '9..9..8.7..6....', '4---6---7-......'], arp: '4.......7.......', k: 'x.....x.x.x.....', s: '....x..x....x...', h: '..x...x...x...x.', lw: 'p50', croak: '...........00...' },
  b2: { bpm: 96, root: 45, sc: MIN, prog: [0, 5, 2, 6], bass: '0-------0...4...', lead: ['b-------9-------', '7-----------....', 'c-------b---9---', 'a-----------....', '7---9---b-------', 'e-------c-------', 'b---9---7---5---', '6---------......'], arp: '0.4.7.9.b.9.7.4.', k: 'x.........x.....', s: '........x.......', h: '..x...x...x...x.', lw: 'triangle' },
  b3: { bpm: 122, root: 40, sc: HAR, sw: 0.08, prog: [0, 0, 3, 4], bass: '0.0.4.0.0.0.6.4.', lead: ['7.7.8.7.6-7-....', '9.9.a.9.8-7-....', 'b-a.9.8.7.8.9...', '8-7.6.4.6-......', '7.7.8.7.6-7-....', 'b.b.c.b.a-9-....', 'd-c.b.a.9.8.7...', '8---6---7-......'], arp: '0.0.0.0.4.4.4.4.', k: 'x...x...x...x...', s: '..x...x...x...x.', h: 'x.xxx.xxx.xxx.xx', lw: 'p12', croak: '0...............' },
  b4: { bpm: 126, root: 38, sc: PHR, prog: [0, 0, 1, 0], bass: '0.00.00.0.00.10.', lead: ['7---8---7---5---', '4-----------....', '7---8---a---8---', '7-----------....', 'b---a---8---7---', '8---7---5---4---', '5---4---1---0---', '1-------0-......'], arp: '7...7...8...7...', k: 'x..x..x.x..x..x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', lw: 'p50', croak: '..............0.' },
  boss: { bpm: 148, root: 40, sc: HAR, prog: [0, 0, 5, 4], bass: '0.000.000.000.40', lead: ['7.7-9.7.b-9-7.6.', '7---........4.6.', '7.7-9.7.c-b-9.8.', '9---b---........', 'e-.d-.c.b-9-c-b-', 'a-9-8-7-........', 'c-b-9-8-7-6-4-6-', '7-------........'], arp: '0.4.7.4.0.4.7.4.', k: 'x..x..x.x.x...x.', s: '....x.......x.xx', h: 'x.xxx.xxx.xxx.xx', lw: 'p25', lv: 1.1 },
  final: { bpm: 138, root: 38, sc: MIN, prog: [0, 5, 2, 6, 0, 5, 3, 4], bass: '0.0.7.0.0.4.7.4.', lead: ['b---9---7---9---', 'c-----b-9-------', 'b---9-b-e---d---', 'c-----------....', 'b---9---7---e---', 'g-----e-c-------', 'c-b-9-b-9-7-5-4-', '6-----------....'], arp: '0479479b0479479b', k: 'x...x...x...x.x.', s: '....x.......x...', h: '..x...x...x...x.', lw: 'p25', lv: 1.15 },
  shop: { bpm: 100, root: 50, sc: MAJ, sw: 0.3, prog: [0, 3, 1, 4], bass: '0...4...0...4...', lead: ['4.5.4.2.0...2...', '5.7.5.4.2.......', '3.4.5.7.8...5...', '6.5.4.3.1.......'], arp: '..2.4.....2.4...', k: 'x.......x.......', s: '....x.......x...', h: 'x..xx..xx..xx..x', lw: 'p12', croak: '0.......0.......' },
  end: { bpm: 80, root: 48, sc: MAJ, prog: [0, 4, 5, 3], bass: '0-------4---....', lead: ['9---7---b-------', 'a---9---8-------', 'c---b---9-------', '7-------........', '9---b---e-------', 'd---c---b-------', 'a---9---7---9---', '7-----------....'], arp: '0.2.4.7.4.2.4.2.', k: 'x...............', s: '................', h: '....x.......x...', lw: 'triangle' },
};
export type Song = keyof typeof TR;
let cur: Track | null = null, curName = '', step = 0, nextT = 0, inten = 1;
export function music(n: string) { if (n === curName) return; curName = n; cur = TR[n] ?? null; step = 0; nextT = ac ? ac.currentTime + 0.12 : 0; }
/** 0 = exploração (sem bateria pesada) … 1 = combate. */
export function intensity(v: number) { if (!ac || v === inten) return; inten = v; drumG.gain.setTargetAtTime(0.25 + v * 0.75, ac.currentTime, 0.4); leadG.gain.setTargetAtTime(0.5 + v * 0.5, ac.currentTime, 0.6); }
/** Fase da batida (0..1): os sapos do menu coaxam no ritmo. */
export function beat(): number { if (!cur || !ac) return (performance.now() / 600) % 1; return (((step - 1) % 4) + 4) % 4 / 4; }
const val = (c: string) => (c >= 'a' ? c.charCodeAt(0) - 87 : +c), isN = (c: string) => c !== undefined && c !== '.' && c !== '-';
const fr = (t: Track, d: number, oc = 0) => 440 * 2 ** ((t.root + t.sc[((d % 7) + 7) % 7] + 12 * (Math.floor(d / 7) + oc) - 69) / 12);
export function tickMusic() {
  if (!ac || ac.state !== 'running' || !cur) return; if (nextT < ac.currentTime - 0.3) nextT = ac.currentTime + 0.05;
  while (nextT < ac.currentTime + 0.14) {
    const t = cur, s16 = 60 / t.bpm / 4, i = step % 16, bar = Math.floor(step / 16), at = nextT + (i & 1 ? (t.sw ?? 0) * s16 : 0), ch = t.prog[bar % t.prog.length];
    if (S.o.music > 0) {
      const b = t.bass[i]; if (isN(b)) { let l = 1; while (t.bass[i + l] === '-') l++; const f = fr(t, val(b) + ch, -1); tone('triangle', f, f, at, s16 * (l + 0.8), 0.46, mGain, { hold: true }); tone('p50', f, f, at, s16 * l * 0.7, 0.05, mGain, { lp: 500 }); }
      const L = t.lead[bar % t.lead.length], c = L[i]; if (isN(c)) { let l = 1; while (L[i + l] === '-') l++; const f = fr(t, val(c), 1); tone(t.lw ?? 'p25', f, f, at, s16 * (l + 0.5), (t.lw === 'triangle' ? 0.26 : 0.13) * (t.lv ?? 1), leadG, { hold: true, vib: l > 3 ? 0.008 : 0 }); tone(t.lw ?? 'p25', f, f, at + s16 * 3, s16 * l * 0.6, 0.03, leadG); }
      const a = t.arp?.[i]; if (a && isN(a)) { const f = fr(t, val(a) + ch, 1); tone('p12', f, f, at, s16 * 1.4, 0.05, mGain); }
      const fill = bar % 8 === 7 && i > 11;
      if (t.k[i] === 'x') { tone('sine', 150, 42, at, 0.13, 0.55, drumG); } if (t.s[i] === 'x' || fill) { nz(at, 0.1, 0.2, 1900, drumG); tone('triangle', 220, 120, at, 0.06, 0.16, drumG); } if (t.h[i] === 'x') nz(at, i % 4 === 2 ? 0.06 : 0.025, 0.07, 8000, drumG, 'highpass');
      if (t.croak && isN(t.croak[i]) && bar % 2 === 1) croak(at, fr(t, ch, 0), s16 * 1.6, 0.13, mGain);
    }
    nextT += s16; step++;
  }
}
