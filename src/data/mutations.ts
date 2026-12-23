import type { Part_ } from '../gfx/frogs.ts';

export type Fam = 'acido' | 'faisca' | 'gosma' | 'esporo' | 'sangue' | 'eco' | 'sapeca';
export interface FamDef { id: Fam; n: string; c: number; s2: string; s4: string }
export const FAMS: Record<Fam, FamDef> = {
  acido: { id: 'acido', n: 'Ácido', c: 0xb8ea5a, s2: 'Veneno causa +50% de dano', s4: 'Todo ataque envenena; veneno acumula o dobro' },
  faisca: { id: 'faisca', n: 'Faísca', c: 0xffd21c, s2: '+12% de cadência', s4: 'Raios saltam pra +2 inimigos' },
  gosma: { id: 'gosma', n: 'Gosma', c: 0x3cbc94, s2: '+20% de tamanho e empurrão', s4: 'Inimigos lentos levam +35% de dano' },
  esporo: { id: 'esporo', n: 'Esporo', c: 0xc07af0, s2: 'Aliados causam +30% de dano', s4: '+2 girinos guardiões' },
  sangue: { id: 'sangue', n: 'Sangue', c: 0xff5a4a, s2: '+10% de crítico', s4: 'Abates críticos têm 8% de curar 1 coração' },
  eco: { id: 'eco', n: 'Eco', c: 0xff8ac0, s2: '+12% de dano', s4: '+1 projétil' },
  sapeca: { id: 'sapeca', n: 'Sapeca', c: 0xff9a30, s2: '+10% de velocidade', s4: '+1 carga de pulo' },
};
export const RAR = [
  { n: 'Comum', c: 0xb8ccc0, w: 100, cost: 18 }, { n: 'Raro', c: 0x4cb4ee, w: 44, cost: 28 },
  { n: 'Épico', c: 0xc07af0, w: 17, cost: 42 }, { n: 'Lendário', c: 0xffc400, w: 6, cost: 60 }, { n: 'FUSÃO', c: 0xff5a3c, w: 0, cost: 70 },
] as const;

export interface Stats {
  hp: number; dmg: number; rate: number; speed: number; shot: number; range: number; size: number; pierce: number; bounce: number; multi: number;
  crit: number; critMul: number; luck: number; tongue: number; tongueCd: number; swallow: number; jumpCd: number; jumps: number; papo: number; minion: number;
  magnet: number; gold: number; knock: number;
}
export const BASE: Stats = { hp: 0, dmg: 1, rate: 1, speed: 1, shot: 1, range: 1, size: 1, pierce: 0, bounce: 0, multi: 0, crit: 0.05, critMul: 2, luck: 0, tongue: 1, tongueCd: 1, swallow: 0.3, jumpCd: 1, jumps: 1, papo: 1, minion: 1, magnet: 1, gold: 1, knock: 1 };

export interface MutDef { id: string; n: string; fam: Fam; rar: 0 | 1 | 2 | 3 | 4; max: number; d: (l: number) => string; fl: string; ap?: (s: Stats, l: number) => void; part?: Part_; from?: [string, string] }
const p = (v: number) => Math.round(v * 100) + '%';
export const MUTS: MutDef[] = [
  // ÁCIDO
  { id: 'baba', n: 'Baba Corrosiva', fam: 'acido', rar: 0, max: 3, d: (l) => `Ataques têm *${p(0.25 + l * 0.2)}* de chance de envenenar por 3s.`, fl: 'Dentista nenhum aceita convênio.', part: 'drip' },
  { id: 'poca', n: 'Glândula Furada', fam: 'acido', rar: 0, max: 3, d: (l) => `Tiros deixam uma *poça ácida* onde caem (${2 + l}s).`, fl: 'Pinga. Sempre pinga.' },
  { id: 'bafo', n: 'Bafo de Onça', fam: 'acido', rar: 1, max: 3, d: (l) => `Envenena sozinho quem chega a *${40 + l * 14}px* de você.`, fl: 'Escovou? Escovou nada.' },
  { id: 'derrete', n: 'Derrete-Couro', fam: 'acido', rar: 1, max: 2, d: (l) => `Envenenados levam *+${p(l * 0.2)}* de dano.`, fl: 'Também remove manchas difíceis.' },
  { id: 'contagio', n: 'Pega-Pega', fam: 'acido', rar: 2, max: 2, d: (l) => `Envenenado que morre *explode* e passa o veneno (raio ${40 + l * 14}).`, fl: 'Tá com você!' },
  { id: 'refluxo', n: 'Refluxo Real', fam: 'acido', rar: 3, max: 1, d: () => `O pulo deixa um *rastro de ácido*. Você é imune a líquidos nocivos.`, fl: 'Azia com consequências.' },
  // FAÍSCA
  { id: 'meia', n: 'Meia no Carpete', fam: 'faisca', rar: 0, max: 3, d: (l) => `*${p(0.15 + l * 0.12)}* de chance de um raio saltar pra 2 inimigos.`, fl: 'Sapo não usa meia. Este usa.', part: 'zap' },
  { id: 'cafe', n: 'Café de Brejo', fam: 'faisca', rar: 0, max: 3, d: () => `*+14%* de cadência de ataque.`, fl: 'Coado na meia do item acima.', ap: (s, l) => { s.rate += l * 0.14; } },
  { id: 'pulochoque', n: 'Pulo Choque', fam: 'faisca', rar: 1, max: 3, d: (l) => `Aterrissar solta uma *descarga elétrica* (${10 + l * 10} de dano).`, fl: 'Cuidado ao abraçar.' },
  { id: 'pararaio', n: 'Para-Raio', fam: 'faisca', rar: 1, max: 3, d: (l) => `Um *raio* cai num inimigo a cada ${(4.2 - l * 0.8).toFixed(1).replace('.', ',')}s.`, fl: 'O céu também não gosta deles.' },
  { id: 'bateria', n: 'Papo Bateria', fam: 'faisca', rar: 2, max: 2, d: (l) => `Papo enche *${p(l * 0.35)}* mais rápido; usar a Sapequice eletrocuta todos.`, fl: 'Dura mais que casamento de sapo.', ap: (s, l) => { s.papo += l * 0.35; } },
  { id: 'tomada', n: 'Dedo na Tomada', fam: 'faisca', rar: 3, max: 1, d: () => `*+25%* de cadência. A cada 12 ataques, uma *tempestade* atinge 6 inimigos.`, fl: 'A mãe avisou.', ap: (s) => { s.rate += 0.25; } },
  // GOSMA
  { id: 'gigante', n: 'Cuspe Gigante', fam: 'gosma', rar: 0, max: 3, d: () => `*+25%* de tamanho e *+10%* de dano.`, fl: 'Tamanho é documento, sim.', ap: (s, l) => { s.size += l * 0.25; s.dmg += l * 0.1; } },
  { id: 'meleca', n: 'Meleca Grudenta', fam: 'gosma', rar: 0, max: 2, d: (l) => `Ataques deixam *${p(0.15 + l * 0.2)}* mais lento por 2s.`, fl: 'Debaixo da carteira desde 1998.' },
  { id: 'casca', n: 'Casca Grossa', fam: 'gosma', rar: 0, max: 3, d: () => `*+1 coração* máximo e cura 2.`, fl: 'Emocionalmente, continua frágil.', ap: (s, l) => { s.hp += l; }, part: 'shell' },
  { id: 'volatil', n: 'Gosma Volátil', fam: 'gosma', rar: 1, max: 3, d: (l) => `Tiros *explodem* ao acertar (${p(0.2 + l * 0.15)} do dano em área).`, fl: 'Não agite. Não olhe. Não respire.' },
  { id: 'bolha', n: 'Bolha Escudo', fam: 'gosma', rar: 2, max: 2, d: (l) => `Ganha *${l} bolha${l > 1 ? 's' : ''}* que bloqueia${l > 1 ? 'm' : ''} dano. Recarrega a cada sala.`, fl: 'Plástico-bolha orgânico.' },
  { id: 'clone', n: 'Clone de Lodo', fam: 'gosma', rar: 3, max: 1, d: () => `Um *clone* te segue e copia seus ataques com 45% do dano.`, fl: 'Ele acha que o clone é você.' },
  // ESPORO
  { id: 'girino', n: 'Girino Guardião', fam: 'esporo', rar: 0, max: 3, d: (l) => `*${l} girino${l > 1 ? 's' : ''}* te segue${l > 1 ? 'm' : ''} e atira${l > 1 ? 'm' : ''} sozinho${l > 1 ? 's' : ''}.`, fl: 'Pensão alimentícia em dia.' },
  { id: 'esporos', n: 'Espirro de Esporos', fam: 'esporo', rar: 0, max: 3, d: (l) => `A cada 5 ataques, solta *${l + 1} esporos* teleguiados.`, fl: 'Saúde!', part: 'shroom' },
  { id: 'olho', n: 'Terceiro Olho', fam: 'esporo', rar: 1, max: 2, d: (l) => `Seus tiros *perseguem* inimigos${l > 1 ? ' com vontade' : ''}.`, fl: 'Continua precisando de óculos.', part: 'eye3' },
  { id: 'cogumelo', n: 'Cogumelo de Estimação', fam: 'esporo', rar: 1, max: 3, d: (l) => `Abates têm *${p(0.08 + l * 0.08)}* de virar um cogumelo-torreta por 7s.`, fl: 'Chama-se Jorge. Todos chamam-se Jorge.' },
  { id: 'ninhada', n: 'Ninhada Braba', fam: 'esporo', rar: 2, max: 2, d: () => `Aliados causam *+50%* de dano e atacam 25% mais rápido.`, fl: 'Puxaram o pai.', ap: (s, l) => { s.minion += l * 0.5; } },
  { id: 'mamae', n: 'Mamãe Cogumela', fam: 'esporo', rar: 3, max: 1, d: () => `*+3 girinos* e cogumelos duram o dobro.`, fl: 'Leva casaco!' },
  // SANGUE
  { id: 'dente', n: 'Dentinho de Leite', fam: 'sangue', rar: 0, max: 3, d: () => `*+9%* de chance de crítico.`, fl: 'A fada do dente tem medo.', ap: (s, l) => { s.crit += l * 0.09; }, part: 'fangs' },
  { id: 'fraco', n: 'Ponto Fraco', fam: 'sangue', rar: 0, max: 3, d: () => `Críticos causam *+45%* de dano.`, fl: 'É o joelho. Sempre é o joelho.', ap: (s, l) => { s.critMul += l * 0.45; } },
  { id: 'pistola', n: 'Sapo Pistola', fam: 'sangue', rar: 1, max: 2, d: (l) => `*+${p(l * 0.07)}* de dano por coração vazio.`, fl: 'Não está bravo. Está DECEPCIONADO.', part: 'horn' },
  { id: 'vampiro', n: 'Vampiro do Brejo', fam: 'sangue', rar: 1, max: 2, d: (l) => `Cura 1 coração a cada *${34 - l * 8} abates*.`, fl: 'Alérgico a alho e a segunda-feira.' },
  { id: 'pacto', n: 'Pacto de Sangue', fam: 'sangue', rar: 2, max: 2, d: () => `*+32%* de dano, mas *-1 coração* máximo.`, fl: 'Assinou sem ler. Quem lê?', ap: (s, l) => { s.dmg += l * 0.32; s.hp -= l; }, part: 'scar' },
  { id: 'ova', n: 'Ova de Renascimento', fam: 'sangue', rar: 3, max: 1, d: () => `Ao morrer, *renasce* com 3 corações. Uma vez.`, fl: 'Garantia de fábrica.' },
  // ECO
  { id: 'fininho', n: 'Cuspe Fininho', fam: 'eco', rar: 0, max: 3, d: () => `*+1 perfuração* e +12% de velocidade de tiro.`, fl: 'Passa até por burocracia.', ap: (s, l) => { s.pierce += l; s.shot += l * 0.12; } },
  { id: 'ricochete', n: 'Cuspe Borrachudo', fam: 'eco', rar: 0, max: 3, d: () => `Tiros *quicam +1 vez* e voam 15% mais longe.`, fl: 'Boing.', ap: (s, l) => { s.bounce += l; s.range += l * 0.15; } },
  { id: 'traseiro', n: 'Cuspe Traseiro', fam: 'eco', rar: 0, max: 2, d: (l) => `Também atira *pra trás* (${p(0.4 + l * 0.3)} do dano).`, fl: 'Não pergunte de onde sai.' },
  { id: 'bifurcada', n: 'Garganta Bifurcada', fam: 'eco', rar: 1, max: 3, d: () => `*+1 projétil*, mas -8% de dano.`, fl: 'Fala com dois sotaques.', ap: (s, l) => { s.multi += l; s.dmg -= l * 0.08; } },
  { id: 'megafone', n: 'Megafone', fam: 'eco', rar: 2, max: 2, d: (l) => `*${p(0.15 + l * 0.15)}* de chance do ataque se *repetir*.`, fl: 'OLHA O OVO! OLHA O OVO!', part: 'mega' },
  { id: 'coral', n: 'Coral da Madrugada', fam: 'eco', rar: 3, max: 1, d: () => `Tiros se *dividem em 3* no primeiro acerto.`, fl: 'Os vizinhos já ligaram duas vezes.' },
  // SAPECA
  { id: 'patas', n: 'Patas de Mola', fam: 'sapeca', rar: 0, max: 3, d: () => `*+9%* de velocidade e pulo recarrega 12% mais rápido.`, fl: 'Tiradas de um colchão.', ap: (s, l) => { s.speed += l * 0.09; s.jumpCd -= l * 0.12; } },
  { id: 'linguao', n: 'Linguão', fam: 'sapeca', rar: 0, max: 3, d: () => `Língua *+25%* mais longa e 15% mais rápida.`, fl: 'Enrola pra dormir.', ap: (s, l) => { s.tongue += l * 0.25; s.tongueCd -= l * 0.15; } },
  { id: 'cheiro', n: 'Cheiro de Mosca', fam: 'sapeca', rar: 0, max: 2, d: () => `Atrai itens de longe e *+30%* de moscas douradas.`, fl: 'Você se acostuma. Os outros não.', ap: (s, l) => { s.magnet += l * 0.8; s.gold += l * 0.3; } },
  { id: 'guloso', n: 'Guloso', fam: 'sapeca', rar: 1, max: 2, d: (l) => `Engole inimigos com até *${p(0.3 + l * 0.15)}* da vida. 10% de curar ao engolir.`, fl: 'Regime começa segunda.', ap: (s, l) => { s.swallow += l * 0.15; } },
  { id: 'trevo', n: 'Trevo de 5 Folhas', fam: 'sapeca', rar: 1, max: 2, d: () => `*+1 opção* ao escolher mutações e mais chance de raras.`, fl: 'Uma a mais, por via das dúvidas.', ap: (s, l) => { s.luck += l * 0.35; } },
  { id: 'asas', n: 'Asas de Libélula', fam: 'sapeca', rar: 2, max: 1, d: () => `*Voa* sobre líquidos e espinhos. +12% de velocidade.`, fl: 'A libélula quer de volta.', ap: (s) => { s.speed += 0.12; }, part: 'wings' },
  { id: 'coroa', n: 'Coroa do Pântano', fam: 'sapeca', rar: 3, max: 1, d: () => `*+15%* de tudo: dano, cadência, velocidade, tamanho e papo.`, fl: 'Pesada é a cabeça. E a coroa também.', ap: (s) => { s.dmg += 0.15; s.rate += 0.15; s.speed += 0.15; s.size += 0.15; s.papo += 0.15; }, part: 'crown' },
];
export const FUSIONS: MutDef[] = [
  { id: 'f_pilha', n: 'Pilha Vazando', fam: 'acido', rar: 4, max: 1, from: ['baba', 'meia'], d: () => `Cada dano de veneno pode soltar *raios*.`, fl: 'Descarte em local apropriado: neles.' },
  { id: 'f_feijoada', n: 'Feijoada Completa', fam: 'acido', rar: 4, max: 1, from: ['poca', 'volatil'], d: () => `Poças ácidas *explodem* quando acabam.`, fl: 'Com couve e tudo.' },
  { id: 'f_cardume', n: 'Cardume Voraz', fam: 'esporo', rar: 4, max: 1, from: ['girino', 'olho'], d: () => `Girinos atiram *em dobro* e você ganha +1 deles.`, fl: 'Glub glub, otário.' },
  { id: 'f_pinball', n: 'Pinball', fam: 'eco', rar: 4, max: 1, from: ['ricochete', 'bifurcada'], d: () => `Cada quique dá *+35% de dano* ao tiro. +2 quiques.`, fl: 'TILT!', ap: (s) => { s.bounce += 2; } },
  { id: 'f_cururu', n: 'Cururu Nervoso', fam: 'sangue', rar: 4, max: 1, from: ['dente', 'pistola'], d: () => `Críticos *explodem*. +12% de crítico.`, fl: 'Na beira do rio, ninguém dorme.', ap: (s) => { s.crit += 0.12; }, part: 'horn' },
  { id: 'f_lesma', n: 'Lesma de Guerra', fam: 'gosma', rar: 4, max: 1, from: ['meleca', 'casca'], d: () => `Levar dano solta uma *onda de espinhos*. +1 coração.`, fl: 'Devagar e sempre e com raiva.', ap: (s) => { s.hp += 1; }, part: 'spikes' },
  { id: 'f_trovao', n: 'Pula-Pula Trovão', fam: 'faisca', rar: 4, max: 1, from: ['patas', 'pulochoque'], d: () => `*+1 carga de pulo* e a descarga dobra de tamanho.`, fl: 'Proibido em condomínios.', ap: (s) => { s.jumps += 1; } },
  { id: 'f_aspirador', n: 'Boca de Aspirador', fam: 'sapeca', rar: 4, max: 1, from: ['linguao', 'guloso'], d: () => `A língua pega *até 4 inimigos* de uma vez.`, fl: 'Também funciona em farelo.' },
  { id: 'f_canhao', n: 'Canhão de Catarro', fam: 'gosma', rar: 4, max: 1, from: ['gigante', 'fininho'], d: () => `*+30%* de dano; tiros crescem enquanto voam.`, fl: 'ROARRRGH— ptuí.', ap: (s) => { s.dmg += 0.3; } },
  { id: 'f_dracula', n: 'Conde Cogumelo', fam: 'sangue', rar: 4, max: 1, from: ['vampiro', 'cogumelo'], d: () => `Cogumelos aliados podem *curar* você ao sumir (35%).`, fl: 'Nunca bebo... adubo.' },
];
export const ALL_MUTS = [...MUTS, ...FUSIONS];
export const MUT: Record<string, MutDef> = Object.fromEntries(ALL_MUTS.map((m) => [m.id, m]));
