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

export interface MutDef { id: string; n: string; fam: Fam; rar: 0 | 1 | 2 | 3 | 4; max: number; d: (l: number) => string; fl: string; ap?: (s: Stats, l: number) => void; from?: [string, string]; /** exclusiva deste sapo (índice em FROGS) */ own?: number }
const p = (v: number) => Math.round(v * 100) + '%';
export const MUTS: MutDef[] = [
  // ÁCIDO
  { id: 'baba', n: 'Baba Corrosiva', fam: 'acido', rar: 0, max: 3, d: (l) => `Ataques têm *${p(0.25 + l * 0.2)}* de chance de envenenar por 3s.`, fl: 'Dentista nenhum aceita convênio.' },
  { id: 'poca', n: 'Glândula Furada', fam: 'acido', rar: 0, max: 3, d: (l) => `Tiros deixam uma *poça ácida* onde caem (${2 + l}s).`, fl: 'Pinga. Sempre pinga.' },
  { id: 'bafo', n: 'Bafo de Onça', fam: 'acido', rar: 1, max: 3, d: (l) => `Envenena sozinho quem chega a *${40 + l * 14}px* de você.`, fl: 'Escovou? Escovou nada.' },
  { id: 'derrete', n: 'Derrete-Couro', fam: 'acido', rar: 1, max: 2, d: (l) => `Envenenados levam *+${p(l * 0.2)}* de dano.`, fl: 'Também remove manchas difíceis.' },
  { id: 'contagio', n: 'Pega-Pega', fam: 'acido', rar: 2, max: 2, d: (l) => `Envenenado que morre *explode* e passa o veneno (raio ${40 + l * 14}).`, fl: 'Tá com você!' },
  { id: 'refluxo', n: 'Refluxo Real', fam: 'acido', rar: 3, max: 1, d: () => `O pulo deixa um *rastro de ácido*. Você é imune a líquidos nocivos.`, fl: 'Azia com consequências.' },
  // FAÍSCA
  { id: 'meia', n: 'Meia no Carpete', fam: 'faisca', rar: 0, max: 3, d: (l) => `*${p(0.15 + l * 0.12)}* de chance de um raio saltar pra 2 inimigos.`, fl: 'Sapo não usa meia. Este usa.' },
  { id: 'cafe', n: 'Café de Brejo', fam: 'faisca', rar: 0, max: 3, d: () => `*+14%* de cadência de ataque.`, fl: 'Coado na meia do item acima.', ap: (s, l) => { s.rate += l * 0.14; } },
  { id: 'pulochoque', n: 'Pulo Choque', fam: 'faisca', rar: 1, max: 3, d: (l) => `Aterrissar solta uma *descarga elétrica* (${10 + l * 10} de dano).`, fl: 'Cuidado ao abraçar.' },
  { id: 'pararaio', n: 'Para-Raio', fam: 'faisca', rar: 1, max: 3, d: (l) => `Um *raio* cai num inimigo a cada ${(4.2 - l * 0.8).toFixed(1).replace('.', ',')}s.`, fl: 'O céu também não gosta deles.' },
  { id: 'bateria', n: 'Papo Bateria', fam: 'faisca', rar: 2, max: 2, d: (l) => `Papo enche *${p(l * 0.35)}* mais rápido; usar a Sapequice eletrocuta todos.`, fl: 'Dura mais que casamento de sapo.', ap: (s, l) => { s.papo += l * 0.35; } },
  { id: 'tomada', n: 'Dedo na Tomada', fam: 'faisca', rar: 3, max: 1, d: () => `*+25%* de cadência. A cada 12 ataques, uma *tempestade* atinge 6 inimigos.`, fl: 'A mãe avisou.', ap: (s) => { s.rate += 0.25; } },
  // GOSMA
  { id: 'gigante', n: 'Cuspe Gigante', fam: 'gosma', rar: 0, max: 3, d: () => `*+25%* de tamanho e *+10%* de dano.`, fl: 'Tamanho é documento, sim.', ap: (s, l) => { s.size += l * 0.25; s.dmg += l * 0.1; } },
  { id: 'meleca', n: 'Meleca Grudenta', fam: 'gosma', rar: 0, max: 2, d: (l) => `Ataques deixam *${p(0.15 + l * 0.2)}* mais lento por 2s.`, fl: 'Debaixo da carteira desde 1998.' },
  { id: 'casca', n: 'Casca Grossa', fam: 'gosma', rar: 0, max: 3, d: () => `*+1 coração* máximo e cura 2.`, fl: 'Emocionalmente, continua frágil.', ap: (s, l) => { s.hp += l; } },
  { id: 'volatil', n: 'Gosma Volátil', fam: 'gosma', rar: 1, max: 3, d: (l) => `Tiros *explodem* ao acertar (${p(0.2 + l * 0.15)} do dano em área).`, fl: 'Não agite. Não olhe. Não respire.' },
  { id: 'bolha', n: 'Bolha Escudo', fam: 'gosma', rar: 2, max: 2, d: (l) => `Ganha *${l} bolha${l > 1 ? 's' : ''}* que bloqueia${l > 1 ? 'm' : ''} dano. Recarrega a cada sala.`, fl: 'Plástico-bolha orgânico.' },
  { id: 'clone', n: 'Clone de Lodo', fam: 'gosma', rar: 3, max: 1, d: () => `Um *clone* te segue e copia seus ataques com 45% do dano.`, fl: 'Ele acha que o clone é você.' },
  // ESPORO
  { id: 'girino', n: 'Girino Guardião', fam: 'esporo', rar: 0, max: 3, d: (l) => `*${l} girino${l > 1 ? 's' : ''}* te segue${l > 1 ? 'm' : ''} e atira${l > 1 ? 'm' : ''} sozinho${l > 1 ? 's' : ''}.`, fl: 'Pensão alimentícia em dia.' },
  { id: 'esporos', n: 'Espirro de Esporos', fam: 'esporo', rar: 0, max: 3, d: (l) => `A cada 5 ataques, solta *${l + 1} esporos* teleguiados.`, fl: 'Saúde!' },
  { id: 'olho', n: 'Terceiro Olho', fam: 'esporo', rar: 1, max: 2, d: (l) => `Seus tiros *perseguem* inimigos${l > 1 ? ' com vontade' : ''}.`, fl: 'Continua precisando de óculos.' },
  { id: 'cogumelo', n: 'Cogumelo de Estimação', fam: 'esporo', rar: 1, max: 3, d: (l) => `Abates têm *${p(0.08 + l * 0.08)}* de virar um cogumelo-torreta por 7s.`, fl: 'Chama-se Jorge. Todos chamam-se Jorge.' },
  { id: 'ninhada', n: 'Ninhada Braba', fam: 'esporo', rar: 2, max: 2, d: () => `Aliados causam *+50%* de dano e atacam 25% mais rápido.`, fl: 'Puxaram o pai.', ap: (s, l) => { s.minion += l * 0.5; } },
  { id: 'mamae', n: 'Mamãe Cogumela', fam: 'esporo', rar: 3, max: 1, d: () => `*+3 girinos* e cogumelos duram o dobro.`, fl: 'Leva casaco!' },
  // SANGUE
  { id: 'dente', n: 'Dentinho de Leite', fam: 'sangue', rar: 0, max: 3, d: () => `*+9%* de chance de crítico.`, fl: 'A fada do dente tem medo.', ap: (s, l) => { s.crit += l * 0.09; } },
  { id: 'fraco', n: 'Ponto Fraco', fam: 'sangue', rar: 0, max: 3, d: () => `Críticos causam *+45%* de dano.`, fl: 'É o joelho. Sempre é o joelho.', ap: (s, l) => { s.critMul += l * 0.45; } },
  { id: 'pistola', n: 'Sapo Pistola', fam: 'sangue', rar: 1, max: 2, d: (l) => `*+${p(l * 0.07)}* de dano por coração vazio.`, fl: 'Não está bravo. Está DECEPCIONADO.' },
  { id: 'vampiro', n: 'Vampiro do Brejo', fam: 'sangue', rar: 1, max: 2, d: (l) => `Cura 1 coração a cada *${34 - l * 8} abates*.`, fl: 'Alérgico a alho e a segunda-feira.' },
  { id: 'pacto', n: 'Pacto de Sangue', fam: 'sangue', rar: 2, max: 2, d: () => `*+32%* de dano, mas *-1 coração* máximo.`, fl: 'Assinou sem ler. Quem lê?', ap: (s, l) => { s.dmg += l * 0.32; s.hp -= l; } },
  { id: 'ova', n: 'Ova de Renascimento', fam: 'sangue', rar: 3, max: 1, d: () => `Ao morrer, *renasce* com 3 corações. Uma vez.`, fl: 'Garantia de fábrica.' },
  // ECO
  { id: 'fininho', n: 'Cuspe Fininho', fam: 'eco', rar: 0, max: 3, d: () => `*+1 perfuração* e +12% de velocidade de tiro.`, fl: 'Passa até por burocracia.', ap: (s, l) => { s.pierce += l; s.shot += l * 0.12; } },
  { id: 'ricochete', n: 'Cuspe Borrachudo', fam: 'eco', rar: 0, max: 3, d: () => `Tiros *quicam +1 vez* e voam 15% mais longe.`, fl: 'Boing.', ap: (s, l) => { s.bounce += l; s.range += l * 0.15; } },
  { id: 'traseiro', n: 'Cuspe Traseiro', fam: 'eco', rar: 0, max: 2, d: (l) => `Também atira *pra trás* (${p(0.4 + l * 0.3)} do dano).`, fl: 'Não pergunte de onde sai.' },
  { id: 'bifurcada', n: 'Garganta Bifurcada', fam: 'eco', rar: 1, max: 3, d: () => `*+1 projétil*, mas -8% de dano.`, fl: 'Fala com dois sotaques.', ap: (s, l) => { s.multi += l; s.dmg -= l * 0.08; } },
  { id: 'megafone', n: 'Megafone', fam: 'eco', rar: 2, max: 2, d: (l) => `*${p(0.15 + l * 0.15)}* de chance do ataque se *repetir*.`, fl: 'OLHA O OVO! OLHA O OVO!' },
  { id: 'coral', n: 'Coral da Madrugada', fam: 'eco', rar: 3, max: 1, d: () => `Tiros se *dividem em 3* no primeiro acerto.`, fl: 'Os vizinhos já ligaram duas vezes.' },
  // SAPECA
  { id: 'patas', n: 'Patas de Mola', fam: 'sapeca', rar: 0, max: 3, d: () => `*+9%* de velocidade e pulo recarrega 12% mais rápido.`, fl: 'Tiradas de um colchão.', ap: (s, l) => { s.speed += l * 0.09; s.jumpCd -= l * 0.12; } },
  { id: 'linguao', n: 'Linguão', fam: 'sapeca', rar: 0, max: 3, d: () => `Língua *+25%* mais longa e 15% mais rápida.`, fl: 'Enrola pra dormir.', ap: (s, l) => { s.tongue += l * 0.25; s.tongueCd -= l * 0.15; } },
  { id: 'cheiro', n: 'Cheiro de Mosca', fam: 'sapeca', rar: 0, max: 2, d: () => `Atrai itens de longe e *+30%* de moscas douradas.`, fl: 'Você se acostuma. Os outros não.', ap: (s, l) => { s.magnet += l * 0.8; s.gold += l * 0.3; } },
  { id: 'guloso', n: 'Guloso', fam: 'sapeca', rar: 1, max: 2, d: (l) => `Engole inimigos com até *${p(0.3 + l * 0.15)}* da vida. 10% de curar ao engolir.`, fl: 'Regime começa segunda.', ap: (s, l) => { s.swallow += l * 0.15; } },
  { id: 'trevo', n: 'Trevo de 5 Folhas', fam: 'sapeca', rar: 1, max: 2, d: () => `*+1 opção* ao escolher mutações e mais chance de raras.`, fl: 'Uma a mais, por via das dúvidas.', ap: (s, l) => { s.luck += l * 0.35; } },
  { id: 'asas', n: 'Asas de Libélula', fam: 'sapeca', rar: 2, max: 1, d: () => `*Voa* sobre líquidos e espinhos. +12% de velocidade.`, fl: 'A libélula quer de volta.', ap: (s) => { s.speed += 0.12; } },
  { id: 'coroa', n: 'Coroa do Pântano', fam: 'sapeca', rar: 3, max: 1, d: () => `*+15%* de tudo: dano, cadência, velocidade, tamanho e papo.`, fl: 'Pesada é a cabeça. E a coroa também.', ap: (s) => { s.dmg += 0.15; s.rate += 0.15; s.speed += 0.15; s.size += 0.15; s.papo += 0.15; } },
];
/** Set exclusivo de cada sapo: só ele encontra, e só com a arma dele faz sentido. */
export const OWN: MutDef[] = [
  // CROAK
  { id: 'c_catarro', own: 0, n: 'Catarro Premium', fam: 'acido', rar: 0, max: 3, d: (l) => `A *catarrada* sai a cada *${5 - l} cuspes* em vez de 5.`, fl: 'Envelhecido em barril de carvalho.' },
  { id: 'c_metralha', own: 0, n: 'Bochecha Cheia', fam: 'eco', rar: 1, max: 2, d: (l) => `Segurar o ataque *acelera* os cuspes até *+${p(l * 0.35)}*.`, fl: 'Hmmmf hmf. Hmmmmf!' },
  { id: 'c_chuva', own: 0, n: 'Chuva Particular', fam: 'faisca', rar: 1, max: 2, d: (l) => `Uma nuvem te segue e pinga *${1 + l} cuspes* em inimigos perto a cada segundo.`, fl: 'Previsão: ruim, só pra eles.' },
  { id: 'c_broto', own: 0, n: 'Brotinho Carnívoro', fam: 'esporo', rar: 2, max: 1, d: () => `O brotinho da cabeça *morde* quem chega perto (*triplo* do dano).`, fl: 'Ela é vegana às segundas.' },
  { id: 'c_raiz', own: 0, n: 'O Malandro', fam: 'sapeca', rar: 3, max: 1, d: () => `A catarrada *atravessa tudo* e estoura em *8 cuspes* no final.`, fl: 'Óculos escuros à noite. Lenda.' },
  // BUBBLES
  { id: 'b_sabao', own: 1, n: 'Sabonete Turbo', fam: 'gosma', rar: 0, max: 3, d: (l) => `Bolhas deixam *${p(0.12 + l * 0.12)}* mais lento e você corre *+${p(l * 0.05)}*.`, fl: 'Não abaixe pra pegar.', ap: (s, l) => { s.speed += l * 0.05; } },
  { id: 'b_pato', own: 1, n: 'Boia de Patinho', fam: 'sapeca', rar: 1, max: 2, d: (l) => `*+1 carga de pulo* e a roda de bolhas solta *+${l * 4}*.`, fl: 'Quack de emergência.', ap: (s) => { s.jumps += 1; } },
  { id: 'b_snorkel', own: 1, n: 'Fôlego de Mergulhador', fam: 'eco', rar: 0, max: 3, d: (l) => `Bolhas voam *+${p(l * 0.28)}* mais longe e *crescem* no caminho.`, fl: 'Aprendeu na banheira.' },
  { id: 'b_prisao', own: 1, n: 'Bolha-Prisão', fam: 'gosma', rar: 2, max: 2, d: (l) => `Bolhas têm *${p(l * 0.07)}* de *prender* o inimigo numa bolha por 1,8s.`, fl: 'Direito a uma ligação. Blup.' },
  { id: 'b_banho', own: 1, n: 'Banho Quente', fam: 'faisca', rar: 3, max: 1, d: () => `A cada 14 ataques sopra um *bolhão* que engole tiros e estoura em área.`, fl: 'Gastou a água do prédio todo.' },
  // SAPO-BOI
  { id: 'o_chumbo', own: 2, n: 'Bala de Chumbo', fam: 'gosma', rar: 0, max: 3, d: (l) => `Explosões *+${p(l * 0.18)}* maiores e *+${p(l * 0.08)}* de dano.`, fl: 'O cinto é só estilo.', ap: (s, l) => { s.dmg += l * 0.08; } },
  { id: 'o_filhote', own: 2, n: 'Bomba com Filhotes', fam: 'eco', rar: 1, max: 3, d: (l) => `Cada bomba espalha *${l + 1} bombinhas*.`, fl: 'Que gracinha! Corre.' },
  { id: 'o_pisao', own: 2, n: 'Coturno 48', fam: 'faisca', rar: 0, max: 3, d: (l) => `Aterrissar dá um *pisão* (${12 + l * 12} de dano) que atordoa em volta.`, fl: 'O vizinho de baixo se mudou.' },
  { id: 'o_chifrada', own: 2, n: 'Chifre de Fogo', fam: 'sangue', rar: 2, max: 2, d: (l) => `Pular *através* de inimigos dá uma chifrada de *${p(0.9 + l * 0.6)}* do dano.`, fl: 'Seguro não cobre.' },
  { id: 'o_vulcao', own: 2, n: 'Cabeça Quente', fam: 'acido', rar: 3, max: 1, d: () => `Explosões deixam *lava* e o vulcão cospe *3 bombas* a cada 3s.`, fl: 'Contou até dez. No nove, explodiu.' },
  // DART
  { id: 'd_corte', own: 3, n: 'Katana de Camelô', fam: 'sangue', rar: 0, max: 2, d: (l) => `Cada linguada dá um *segundo corte* com *${p(l * 0.35)}* do dano.`, fl: 'Aço inoxidável. Talvez.' },
  { id: 'd_shuriken', own: 3, n: 'Estrela Ninja', fam: 'eco', rar: 1, max: 3, d: (l) => `A cada 3 ataques arremessa *${l + 1} estrelas* que atravessam.`, fl: 'Recorte pontilhado do caderno.' },
  { id: 'd_sombra', own: 3, n: 'Técnica da Sombra', fam: 'sapeca', rar: 1, max: 2, d: (l) => `Depois de pular, o próximo ataque causa *+${p(l * 0.7)}* e é *crítico*.`, fl: 'Sumiu! Tá atrás da planta.' },
  { id: 'd_veneno', own: 3, n: 'Dardo Dourado', fam: 'acido', rar: 2, max: 1, d: () => `Você fica *dourado*: toda linguada *envenena* forte.`, fl: 'Não lamba. É sério.' },
  { id: 'd_mil', own: 3, n: 'Mil Línguas', fam: 'esporo', rar: 3, max: 1, d: () => `A linguada vira um *giro completo* e alcança *+25%*.`, fl: 'Poliglota.' },
  // MICÉLIO
  { id: 'm_extra', own: 4, n: 'Girino Reserva', fam: 'esporo', rar: 0, max: 3, d: () => `*+1 girino* por ataque.`, fl: 'Estava no banco, aquecendo.' },
  { id: 'm_nuvem', own: 4, n: 'Alergia Coletiva', fam: 'gosma', rar: 1, max: 3, d: (l) => `Girinos viram *nuvens de esporos* ao acertar (${p(0.25 + l * 0.2)} em área).`, fl: 'A-a-a...' },
  { id: 'm_raiz', own: 4, n: 'Pé de Raiz', fam: 'acido', rar: 1, max: 2, d: (l) => `Ficar parado te *enraíza*: *+${p(l * 0.3)}* de cadência.`, fl: 'Também serve pra fila de banco.' },
  { id: 'm_jorge', own: 4, n: 'Jorge Segundo', fam: 'sapeca', rar: 2, max: 2, d: (l) => `Cada sala começa com *${l + 1} cogumelos* aliados.`, fl: 'Filho do Jorge. Pai do Jorge.' },
  { id: 'm_rainha', own: 4, n: 'Rainha Micélica', fam: 'faisca', rar: 3, max: 1, d: () => `Você *brilha*: cogumelos atiram *triplo* e *explodem* ao sumir.`, fl: 'O cogumelo sempre mandou. Agora é oficial.' },
  // ZÓIO
  { id: 'z_lente', own: 5, n: 'Fundo de Garrafa', fam: 'gosma', rar: 0, max: 3, d: (l) => `Ondas crescem *+${p(l * 0.45)}* mais rápido e *+${p(l * 0.07)}* de dano.`, fl: 'Agora ele te vê. Que pena.', ap: (s, l) => { s.dmg += l * 0.07; } },
  { id: 'z_olhar', own: 5, n: 'Olhar 43', fam: 'sangue', rar: 1, max: 2, d: (l) => `Ondas têm *${p(l * 0.12)}* de *hipnotizar* por 2s.`, fl: 'Aquele assim, meio de lado.' },
  { id: 'z_eco', own: 5, n: 'Antena Parabólica', fam: 'eco', rar: 1, max: 2, d: (l) => `Toda onda ganha um *eco* com *${p(l * 0.35)}* do dano.`, fl: 'Pega até canal pago.' },
  { id: 'z_pendulo', own: 5, n: 'Reloginho', fam: 'faisca', rar: 2, max: 1, d: () => `Ondas *apagam tiros* inimigos por onde passam.`, fl: 'Faltam 5 minutos pro recreio. Há três horas.' },
  { id: 'z_cosmico', own: 5, n: 'Zóio Cósmico', fam: 'esporo', rar: 3, max: 1, d: () => `A cada 4 ondas, uma vira *buraco negro* e suga todo mundo.`, fl: 'Olhou pro abismo. O abismo piscou.' },
  // NENÊ
  { id: 'n_chupeta', own: 6, n: 'Chupeta Turbo', fam: 'faisca', rar: 0, max: 3, d: (l) => `O bônus de pegar a lua acumula *+${l * 2}* vezes a mais.`, fl: 'Modo foguete: ativado.' },
  { id: 'n_mobile', own: 6, n: 'Móbile de Berço', fam: 'esporo', rar: 1, max: 3, d: (l) => `*${l} estrelinha${l > 1 ? 's' : ''}* gira${l > 1 ? 'm' : ''} em volta de você batendo em quem chega.`, fl: 'Toca Brahms em 8-bit.' },
  { id: 'n_naninha', own: 6, n: 'Capa Naninha', fam: 'gosma', rar: 0, max: 2, d: (l) => `*${p(l * 0.18)}* de chance de um golpe *não doer*.`, fl: 'Cheira a 1987.' },
  { id: 'n_gemea', own: 6, n: 'Lua Gêmea', fam: 'eco', rar: 2, max: 1, d: () => `Uma *segunda lua* sai pro lado contrário.`, fl: 'Astrônomos odeiam.' },
  { id: 'n_birra', own: 6, n: 'Birra Cósmica', fam: 'sangue', rar: 3, max: 1, d: () => `A cada 8 ataques, *BUÁÁÁ*: uma lua *despenca* no inimigo.`, fl: 'Só queria mais cinco minutinhos.' },
];
export const FUSIONS: MutDef[] = [
  { id: 'f_pilha', n: 'Pilha Vazando', fam: 'acido', rar: 4, max: 1, from: ['baba', 'meia'], d: () => `Cada dano de veneno pode soltar *raios*.`, fl: 'Descarte em local apropriado: neles.' },
  { id: 'f_feijoada', n: 'Feijoada Completa', fam: 'acido', rar: 4, max: 1, from: ['poca', 'volatil'], d: () => `Poças ácidas *explodem* quando acabam.`, fl: 'Com couve e tudo.' },
  { id: 'f_cardume', n: 'Cardume Voraz', fam: 'esporo', rar: 4, max: 1, from: ['girino', 'olho'], d: () => `Girinos atiram *em dobro* e você ganha +1 deles.`, fl: 'Glub glub, otário.' },
  { id: 'f_pinball', n: 'Pinball', fam: 'eco', rar: 4, max: 1, from: ['ricochete', 'bifurcada'], d: () => `Cada quique dá *+35% de dano* ao tiro. +2 quiques.`, fl: 'TILT!', ap: (s) => { s.bounce += 2; } },
  { id: 'f_cururu', n: 'Cururu Nervoso', fam: 'sangue', rar: 4, max: 1, from: ['dente', 'pistola'], d: () => `Críticos *explodem*. +12% de crítico.`, fl: 'Na beira do rio, ninguém dorme.', ap: (s) => { s.crit += 0.12; } },
  { id: 'f_lesma', n: 'Lesma de Guerra', fam: 'gosma', rar: 4, max: 1, from: ['meleca', 'casca'], d: () => `Levar dano solta uma *onda de espinhos*. +1 coração.`, fl: 'Devagar e sempre e com raiva.', ap: (s) => { s.hp += 1; } },
  { id: 'f_trovao', n: 'Pula-Pula Trovão', fam: 'faisca', rar: 4, max: 1, from: ['patas', 'pulochoque'], d: () => `*+1 carga de pulo* e a descarga dobra de tamanho.`, fl: 'Proibido em condomínios.', ap: (s) => { s.jumps += 1; } },
  { id: 'f_aspirador', n: 'Boca de Aspirador', fam: 'sapeca', rar: 4, max: 1, from: ['linguao', 'guloso'], d: () => `A língua pega *até 4 inimigos* de uma vez.`, fl: 'Também funciona em farelo.' },
  { id: 'f_canhao', n: 'Canhão de Catarro', fam: 'gosma', rar: 4, max: 1, from: ['gigante', 'fininho'], d: () => `*+30%* de dano; tiros crescem enquanto voam.`, fl: 'ROARRRGH— ptuí.', ap: (s) => { s.dmg += 0.3; } },
  { id: 'f_dracula', n: 'Conde Cogumelo', fam: 'sangue', rar: 4, max: 1, from: ['vampiro', 'cogumelo'], d: () => `Cogumelos aliados podem *curar* você ao sumir (35%).`, fl: 'Nunca bebo... adubo.' },
];
export const ALL_MUTS = [...MUTS, ...OWN, ...FUSIONS];
export const MUT: Record<string, MutDef> = Object.fromEntries(ALL_MUTS.map((m) => [m.id, m]));
/** Combinações que não fariam nada com a arma do sapo: não aparecem pra ele. */
const USELESS: Record<number, string[]> = { 3: ['olho'], 5: ['asas', 'ricochete'], 6: ['ricochete', 'fininho'] };
export const useful = (id: string, frog: number) => (MUT[id].own ?? frog) === frog && !USELESS[frog]?.includes(id);
/** Mutações que mudam a cor dos tiros. */
export const SHOT_TINT: Record<string, number> = { baba: 0x6ee03c, contagio: 0xc8f03c, meia: 0xffe45c, tomada: 0xfff6a0, volatil: 0xff8a3c, meleca: 0x3cc8a8, olho: 0xe05af0, esporos: 0xf08ad8, pacto: 0xe02848, dente: 0xff7a7a, f_cururu: 0xff5a2c, coral: 0xff8ac0, f_pilha: 0xe8ff5a, f_canhao: 0x9ac83c, d_veneno: 0xffc81c, m_rainha: 0x7ae4ff, z_olhar: 0xff4a8a, z_cosmico: 0x8a6cff, b_banho: 0xffb0c8, o_vulcao: 0xff6a1c, n_birra: 0xff6a6a };
