/** Diferenças entre navegador e .exe (Electron expõe `sapinhos` pelo preload). */
interface Bridge { quit(): void; fullscreen(): void; isFull?: () => boolean }
const b = (globalThis as unknown as { sapinhos?: Bridge }).sapinhos;
export const isDesktop = !!b;
export const quitApp = () => b?.quit();
export function toggleFull() { if (b) return b.fullscreen(); const d = document; if (d.fullscreenElement) void d.exitFullscreen(); else void d.documentElement.requestFullscreen?.().then(() => (screen.orientation as unknown as { lock?: (s: string) => Promise<void> }).lock?.('landscape').catch(() => {})).catch(() => {}); }
