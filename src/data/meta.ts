import type { Stats } from './mutations.ts';

export interface RuneDef { id: string; n: string; good: string; bad: string; req?: string; reqd?: string; ap?: (s: Stats) => void; en?: { hp?: number; sp?: number; n?: number } ; gold?: number }
export const RUNES: RuneDef[] = [
  { id: 'r_fome', n: 'Runa da Fome', good: '+30% de dano', bad: '-1 coração máximo', ap: (s) => { s.dmg += 0.3; s.hp -= 1; } },
  { id: 'r_casco', n: 'Runa do Casco', good: '+2 corações máximos', bad: '-10% de velocidade', ap: (s) => { s.hp += 2; s.speed -= 0.1; } },
  { id: 'r_cobica', n: 'Runa da Cobiça', good: '+60% de moscas douradas', bad: 'Inimigos com +20% de vida', en: { hp: 0.2 }, ap: (s) => { s.gold += 0.6; }, req: 'boss0', reqd: 'Derrote o Rei Sapo-Boi' },
  { id: 'r_frenesi', n: 'Runa do Frenesi', good: '+22% de cadência', bad: 'Inimigos 15% mais rápidos', en: { sp: 0.15 }, ap: (s) => { s.rate += 0.22; }, req: 'boss0', reqd: 'Derrote o Rei Sapo-Boi' },
  { id: 'r_lingua', n: 'Runa do Linguarudo', good: 'Língua +50% e engole até 50% da vida', bad: '-12% de cadência', ap: (s) => { s.tongue += 0.5; s.swallow += 0.2; s.rate -= 0.12; }, req: 'swallow50', reqd: 'Engula 50 inimigos' },
  { id: 'r_vidro', n: 'Runa de Vidro', good: 'Começa com 2 mutações raras', bad: 'Metade dos corações', req: 'boss1', reqd: 'Derrote a Rainha Vespeiro' },
  { id: 'r_ninho', n: 'Runa do Ninho', good: 'Começa com 2 Girinos Guardiões', bad: '-15% do seu dano direto', ap: (s) => { s.dmg -= 0.15; }, req: 'boss2', reqd: 'Derrote o Leviatã' },
  { id: 'r_tempestade', n: 'Runa da Tempestade', good: '+45% de experiência', bad: '+1 inimigo por onda', en: { n: 1 }, req: 'boss3', reqd: 'Derrote o Golem de Jade' },
];
export interface UpDef { id: string; n: string; ic: string; d: (l: number) => string; cost: number[] }
export const UPS: UpDef[] = [
  { id: 'hp', n: 'Chá de Vitalidade', ic: 'heart', d: (l) => `+${l} coração(ões) no começo`, cost: [6, 14, 28, 48] },
  { id: 'dmg', n: 'Glândula Turbinada', ic: 'sword', d: (l) => `+${l * 8}% de dano`, cost: [5, 10, 18, 30, 45] },
  { id: 'speed', n: 'Pomada pras Juntas', ic: 'speed', d: (l) => `+${l * 4}% de velocidade`, cost: [4, 9, 16, 26] },
  { id: 'gold', n: 'Mesada', ic: 'purse', d: (l) => `Começa com ${l * 8} moscas douradas`, cost: [3, 8, 15, 24] },
  { id: 'luck', n: 'Amuleto Duvidoso', ic: 'luck', d: (l) => `+${l * 15}% de chance de raridades`, cost: [6, 13, 24, 38] },
  { id: 'reroll', n: 'Dado Viciado', ic: 'reroll', d: (l) => `${l} troca(s) grátis de mutações por partida`, cost: [8, 18, 34] },
  { id: 'papo', n: 'Papo Treinado', ic: 'papo', d: (l) => `Papo enche ${l * 12}% mais rápido`, cost: [5, 11, 20] },
  { id: 'ova', n: 'Segunda Chance', ic: 'ova', d: () => `Renasce 1 vez por partida`, cost: [70] },
];
export interface AchDef { id: string; n: string; d: string; ic: string; max?: number; stat?: string; larva: number; hat?: string; hidden?: boolean }
export const ACHS: AchDef[] = [
  { id: 'first', n: 'Primeira Cuspida', d: 'Derrote seu primeiro inimigo', ic: 'baba', larva: 1 },
  { id: 'kills50', n: 'Dedetizador', d: 'Derrote 50 inimigos', ic: 'skull', max: 50, stat: 'kills', larva: 2 },
  { id: 'kills1000', n: 'Desequilíbrio Ecológico', d: 'Derrote 1000 inimigos', ic: 'skull', max: 1000, stat: 'kills', larva: 10, hat: 'pan' },
  { id: 'swallow50', n: 'Bufê Livre', d: 'Engula 50 inimigos', ic: 'guloso', max: 50, stat: 'swallows', larva: 3, hat: 'chef' },
  { id: 'mut5', n: 'Doador de Órgãos', d: 'Tenha 5 mutações numa partida', ic: 'olho', larva: 2 },
  { id: 'mut15', n: 'Ainda é um Sapo?', d: 'Tenha 15 mutações numa partida', ic: 'clone', larva: 4 },
  { id: 'fusion', n: 'Ciência!', d: 'Faça sua primeira fusão', ic: 'f_pilha', larva: 3 },
  { id: 'fusionall', n: 'Doutor Sapenstein', d: 'Descubra todas as 10 fusões', ic: 'f_cururu', max: 10, stat: 'fusions', larva: 10, hat: 'top' },
  { id: 'set4', n: 'Pureza de Linhagem', d: 'Ative um bônus de linhagem de 4 peças', ic: 'star', larva: 3 },
  { id: 'boss0', n: 'Abaixo a Monarquia', d: 'Derrote o Rei Sapo-Boi', ic: 'coroa', larva: 3, hat: 'party' },
  { id: 'boss1', n: 'Sem Mel, Sem Dó', d: 'Derrote a Rainha Vespeiro', ic: 'cheiro', larva: 3, hat: 'straw' },
  { id: 'boss2', n: 'Desentupidor', d: 'Derrote o Leviatã do Canal', ic: 'r_tempestade', larva: 4 },
  { id: 'boss3', n: 'Justa Causa', d: 'Derrote o Golem de Jade', ic: 'casca', larva: 4, hat: 'cone' },
  { id: 'win', n: 'Boa Noite, Vovô', d: 'Devolva a Lua ao brejo', ic: 'moon', larva: 10, hat: 'halo' },
  { id: 'nohit', n: 'Liso Igual Quiabo', d: 'Vença um chefe sem levar dano', ic: 'patas', larva: 5, hat: 'duck' },
  { id: 'rich', n: 'Barão das Moscas', d: 'Junte 150 moscas douradas numa partida', ic: 'shop', larva: 3 },
  { id: 'allfrogs', n: 'Turma Completa', d: 'Destrave todos os sapinhos', ic: 'papo', larva: 8 },
  { id: 'heat3', n: 'Sopa de Sapo', d: 'Vença na Fervura 3 ou maior', ic: 'cafe', larva: 12, hat: 'crown' },
  { id: 'coop', n: 'Dupla Dinâmica', d: 'Jogue com um amigo', ic: 'coral', larva: 2 },
  { id: 'dummy', n: 'Ele Tinha Família', d: 'Cause 5000 de dano ao espantalho', ic: 'fraco', larva: 1, hidden: true },
];
export const HAT_NAMES: Record<string, string> = { '': 'Ao natural', straw: 'Chapéu de Palha', party: 'Aniversariante', top: 'Cartola do Barão', chef: 'Mestre-Cuca', pan: 'Panela', cone: 'Cone (achado na rua)', duck: 'Pato', halo: 'Santinho do Pau Oco', crown: 'Coroa Roubada' };

export interface PactDef { id: string; n: string; good: string; bad: string }
export const PACTS: PactDef[] = [
  { id: 'enxame', n: 'Enxame Voraz', good: '+50% de moscas douradas', bad: '+2 inimigos por onda' },
  { id: 'pressa', n: 'Lodo Frenético', good: '+18% de cadência', bad: 'Inimigos 15% mais rápidos' },
  { id: 'elite', n: 'Sangue de Campeão', good: 'Ganha uma mutação épica', bad: 'Muito mais inimigos campeões' },
  { id: 'instavel', n: 'Mutação Instável', good: '+30% de dano', bad: 'Perde 1 coração máximo' },
  { id: 'jejum', n: 'Jejum Sagrado', good: 'Ganha uma mutação rara agora', bad: 'Corações param de cair no chão' },
];
export interface EvOpt { t: string; r: string; ok?: string }
export interface EventDef { id: string; npc: number; n: string; t: string; o: EvOpt[] }
/** `ok` é a condição pra opção aparecer habilitada; o efeito fica em game/events.ts */
export const EVENTS: EventDef[] = [
  { id: 'vidente', npc: 9, n: 'Madame Coaxanda', t: 'Vejo no seu futuro... uma porta. E depois da porta... *outra porta*. São 15 moscas pela consulta.', o: [{ t: 'Pagar 15 moscas', r: 'Vejo também uma *mutação*! Olha só, estava na minha manga.', ok: 'gold15' }, { t: 'Pedir pra ver a mão', r: 'Isso é uma pata. Mas a linha da vida está ótima. *+1 coração* máximo.', ok: 'chance' }, { t: 'Sair de fininho', r: 'Eu previ isso.' }] },
  { id: 'caca', npc: 8, n: 'Máquina de Moscas', t: 'Uma máquina caça-níquel feita de lama e esperança. Um sapo de chapéu garante que *“tá pra sair”*.', o: [{ t: 'Apostar 10 moscas', r: '', ok: 'gold10' }, { t: 'Chutar a máquina', r: '' }, { t: 'Lembrar do boleto e sair', r: 'Seu contador ficaria orgulhoso.' }] },
  { id: 'poco', npc: 7, n: 'Poço dos Desejos', t: 'Uma voz ecoa: “Jogue algo de *valor* e faça um pedido.” O fundo do poço está cheio de botões e uma chave de fusca.', o: [{ t: 'Jogar 1 coração (dói)', r: 'O poço arrota. Sai de lá uma *mutação épica*, meio babada.', ok: 'hp2' }, { t: 'Jogar uma pedra', r: '“AI!” ...Alguém joga *12 moscas* de volta, com raiva.' }, { t: 'Pedir a Lua de volta', r: '“Essa aí não tá comigo não, filho.”' }] },
  { id: 'ovo', npc: 7, n: 'Ovo Abandonado', t: 'Um ovo solitário treme de frio. Tem um bilhete: *“cuide dele. ass: mãe (volto já) (não volto)”*.', o: [{ t: 'Chocar o ovo', r: 'Nasceu um *girino*! Ele já te chama de chefe.' }, { t: 'Fazer omelete', r: 'Delicioso e moralmente questionável. *Cura total*.' }, { t: 'Deixar um casaquinho', r: 'Você é uma boa pessoa. O universo te deve *20 moscas*. Pago.' }] },
  { id: 'academia', npc: 2, n: 'Academia do Brejo', t: 'Um sapo muito musculoso bloqueia a passagem. *“Bora, frango? Só mais uma série.”*', o: [{ t: 'Treinar perna', r: 'Você não sente as patas. *+8% de velocidade*, e muita dor.' }, { t: 'Treinar cuspe', r: 'ROOOARGH! *+10% de dano*. O vizinho reclamou.' }, { t: 'Cancelar o plano', r: 'Precisa de carta registrada, 3 vias e um atestado. Você *perde 8 moscas* só de multa.' }] },
  { id: 'espelho', npc: 5, n: 'Espelho Torto', t: 'Seu reflexo pisca antes de você. *“Troca comigo? Prometo que é quase igual.”*', o: [{ t: 'Trocar uma mutação', r: 'Uma mutação sua virou *outra mais rara*. O reflexo saiu rindo.', ok: 'mut' }, { t: 'Fazer careta', r: 'Ele fez uma pior. Você se assusta e *o papo enche* de nervoso.' }, { t: 'Cobrir com um pano', r: '“Mal-educado.”' }] },
];
export const HEAT = ['Água morna: normal.', 'Fervura 1: inimigos com +20% de vida.', 'Fervura 2: + tiros 15% mais rápidos.', 'Fervura 3: + 1 inimigo por onda e mais campeões.', 'Fervura 4: + chefes com ataques mais frequentes.', 'Fervura 5: + metade das curas. Boa sorte, sopa.'];
