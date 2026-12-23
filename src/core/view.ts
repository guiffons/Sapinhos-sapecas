/** Área lógica do jogo. Em telas compridas (celular deitado) `V.x` abre espaço extra dos dois lados: visível vai de -V.x a VW + V.x. */
export const VW = 640, VH = 360, /** pixels reais por pixel lógico: movimento em meio pixel fica liso */ RS = 2, MAXX = 124;
export const V = { x: 0, /** beirada segura (entalhe do celular) em pixels lógicos */ sl: 0, sr: 0 };
/** Limites visíveis pra prender o placar nos cantos da tela. */
export const edgeL = () => -V.x + V.sl, edgeR = () => VW + V.x - V.sr;
/** Arredonda pro pixel real mais próximo. */
export const rp = (v: number) => Math.round(v * RS) / RS;
