import { muffle } from './core/audio.ts';
import type { G } from './ui/kit.ts';
import type { World } from './game/world.ts';

/** Uma camada por cima do jogo. `frame` desenha e atualiza; devolve true quando terminou. */
export interface Modal { frame(g: G, dt: number): boolean | void; /** deixa o mundo andar por baixo */ live?: boolean; /** abafa a música */ muffle?: boolean; onClose?: () => void; k?: string }
export interface Scene { frame(g: G, dt: number): void; enter?(): void; leave?(): void; k: string; /** pinta também as sobras laterais de telas compridas */ wide?: boolean }
/** Estado global da aplicação: cena atual, camadas, avisos e transição. */
export const app = {
  scene: null as unknown as Scene, modals: [] as Modal[], world: null as World | null, toasts: [] as { ic: string; a: string; b: string; t: number }[], fade: { t: -1, mid: null as null | (() => void), d: 0.3 }, t: 0, /** só simula, sem desenhar (testes) */ fast: false,
  push(m: Modal) { this.modals.push(m); if (m.muffle) muffle(true); return m; },
  close(m: Modal) { const i = this.modals.indexOf(m); if (i < 0) return; this.modals.splice(i, 1); if (!this.modals.some((q) => q.muffle)) muffle(false); m.onClose?.(); },
  clear() { this.modals = []; muffle(false); },
  /** Escurece, executa `mid` no meio e clareia. */
  go(mid: () => void, d = 0.28) { if (this.fade.t >= 0 && this.fade.mid) { this.fade.mid(); } this.fade = { t: 0, mid, d }; },
  to(s: Scene, d = 0.35) { this.go(() => { this.clear(); this.scene?.leave?.(); this.scene = s; s.enter?.(); }, d); },
};
