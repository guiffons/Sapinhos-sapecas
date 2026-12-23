/** who: índice em LOOKS (sapos 0-6, NPCs 7-9) ou nome de chefe ('B0'…). */
export interface Line { who: number | string; n: string; t: string; e?: number }
const X = (t: string, e = 0): Line => ({ who: 7, n: 'Vovô Xamã', t, e });
const A = (t: string, e = 0): Line => ({ who: 'B4', n: 'O Grande Ancião', t, e });
const S = (t: string, e = 0): Line => ({ who: -1, n: '', t, e }); // sapinho do jogador

export const INTRO = [
  { art: 'moon', t: 'Toda noite, a *Lua* descia pra tomar banho na Lagoa Lamosa. E toda noite os sapos cantavam pra ela.' },
  { art: 'ball', t: 'Até que seis sapinhos *muito sapecas* olharam praquela bola redonda, brilhante, perfeita... e pensaram a mesma coisa.' },
  { art: 'kick', t: '“GOOOOOL!”' },
  { art: 'fall', t: 'A Lua quicou na trave, quebrou a janela do Xamã, e caiu no *Poço Sem Fundo*. (Ele tem fundo. São cinco andares.)' },
  { art: 'dark', t: 'Sem Lua, o brejo apagou. As moscas enlouqueceram. E lá embaixo, *alguma coisa bem velha* pegou a Lua... e não quis devolver.' },
  { art: 'shaman', t: '“VOCÊS QUEBRARAM, VOCÊS CONSERTAM. E quero minha janela também!”' },
];
export const CAMP_TALK: { id: string; if: (s: { runs: number; best: number; wins: number; deaths: number }) => boolean; l: Line[] }[] = [
  { id: 'a0', if: (s) => s.runs === 0, l: [X('Ah, os *vândalos*. Muito bem. O Poço fica ali em cima. A Lua, lá embaixo.', 1), S('E se a gente morrer?', 4), X('O Poço cospe vocês de volta. Ele tem *paladar refinado*.'), X('Você ataca com a boca, *pula* pra desviar, e usa a *língua* pra engolir quem estiver fraquinho. Engolir enche o *papo*.'), X('Papo cheio, *Sapequice*! É o único superpoder que o brejo pode pagar.', 2)] },
  { id: 'a1', if: (s) => s.runs >= 1 && s.best < 1, l: [X('Voltou! E mais curto, me parece.'), S('Fui cuspido.', 3), X('Traga *Larvas Cristalizadas* que eu faço um chazinho no caldeirão. Fortalece os ossos.'), S('Eu tenho ossos?', 4), X('Por enquanto.')] },
  { id: 'a2', if: (s) => s.runs >= 3, l: [X('Reparou que as mutações têm *linhagem*? Junte duas da mesma cor. Depois quatro.'), X('E há mutações que se *amam*. Quando se encontram, viram uma Fusão. É lindo. É nojento.', 2)] },
  { id: 'a3', if: (s) => s.best >= 1, l: [X('Então o Rei Sapo-Boi caiu! Ele era meu cunhado.'), S('Sinto muito...', 4), X('Eu não. Ele me devia uma *canoa*.', 2)] },
  { id: 'a4', if: (s) => s.best >= 2, l: [X('Depois do esgoto vem a caverna. Lá mora o *Leviatã*. Ele não é mau, só ficou preso no encanamento em 1987.'), S('E ninguém chamou o encanador?'), X('*Ele comeu o encanador.*', 1)] },
  { id: 'a5', if: (s) => s.best >= 3, l: [X('O Templo! Eu me casei ali. O segurança é um Golem. Trabalha há 900 anos sem férias.'), S('Isso é legal?', 4), X('Legal não é. Mas é *CLT*.')] },
  { id: 'a6', if: (s) => s.best >= 4, l: [X('Então você viu. No fundo do Abismo. *Ele*.'), S('O que ele quer com a Lua?', 0), X('O Grande Ancião cavou este brejo com as próprias patas. Depois desceu pra dormir. Faz mil anos.'), X('E lá embaixo, criança... é *muito escuro*.')] },
  { id: 'a7', if: (s) => s.deaths >= 8, l: [X('Sabia que você já morreu *oito vezes*?'), S('Obrigado por contar.', 1), X('Eu faço risquinhos na parede. Está ficando bonito.', 2)] },
  { id: 'a8', if: (s) => s.wins >= 1, l: [X('Ela voltou. Olha lá. *A Lua.*', 2), S('E o Ancião?'), X('Dormindo feito pedra, com um abajur de vaga-lume. Mandou um netinho pra morar com a gente.'), X('Agora, se quiser *esquentar as coisas*, mexa na Fervura ao lado do Poço. E NADA DE FUTEBOL.', 1)] },
  { id: 'a9', if: (s) => s.wins >= 3, l: [X('Três vezes, você resgatou a Lua três vezes.'), S('É que ela sempre cai de novo.', 4), X('*...Quem está chutando a Lua?*', 1), S('Olha, um pássaro!', 2)] },
];
export const SHAMAN_IDLE = ['Já lavou as patas hoje? Não precisa responder. Eu sinto.', 'Na minha época, a gente morria uma vez só e agradecia.', 'O segredo da sopa é o amor. E o Jorge.', 'Se achar minha janela, traga.', 'Larvas! Larvas fresquinhas! Digo, me dê as suas.'];
export const MERCHANT = ['Tudo aqui é original! Original de *alguém*.', 'Tocou, levou. Lambeu, casou.', 'Aceito moscas, moscas e moscas.', 'Desconto? Claro: *des-conto* que não te cobro pra olhar.', 'Garantia até a porta. A porta é ali.', 'Esse coração aí é usado, mas de um dono só.'];
export const BOSS_INFO: Record<string, { n: string; t: string; l: Line[]; d: string }> = {
  B0: { n: 'REI SAPO-BOI', t: 'Majestade da Lama · Deve uma canoa', d: 'Pula alto, cai forte e chama os súditos. Fique longe da sombra.', l: [{ who: 'B0', n: 'Rei Sapo-Boi', t: 'QUEM OUSA PISAR NA MINHA LAMA... *DE PATA SUJA?*', e: 1 }, S('A gente só quer passar.', 4), { who: 'B0', n: 'Rei Sapo-Boi', t: 'Passar? Este é o *Salão Real*! O chão eu mesmo sujei!', e: 1 }] },
  B1: { n: 'RAINHA VESPEIRO', t: 'Soberana da Colmeia · 4 estrelas no aplicativo', d: 'Mergulhos em linha, leques de ferrão e poças de mel que grudam.', l: [{ who: 'B1', n: 'Rainha Vespeiro', t: 'Tem hora marcada, querido? *Sem hora marcada, é ferroada.*' }, S('Eu vim pela Lua.', 1), { who: 'B1', n: 'Rainha Vespeiro', t: 'Todo mundo vem pela Lua. *Ninguém vem por mim.*', e: 1 }] },
  B2: { n: 'LEVIATÃ DO CANAL', t: 'Encanamento Vivo · Preso desde 1987', d: 'Só a cabeça e a cauda são moles. Mergulha e sai onde você menos quer.', l: [{ who: 'B2', n: 'Leviatã', t: 'BLUB BLUB. *BLUB.*' }, S('Ele disse que está com fome?', 4), { who: 'B2', n: 'Leviatã', t: 'BLUB! (*Ele disse que está com fome.*)', e: 1 }] },
  B3: { n: 'GOLEM DE JADE', t: 'Segurança do Templo · 900 anos sem férias', d: 'Socos com onda de choque e laser giratório. Os cristais o protegem.', l: [{ who: 'B3', n: 'Golem de Jade', t: 'CRACHÁ. POR. FAVOR.' }, S('Esqueci em casa...', 4), { who: 'B3', n: 'Golem de Jade', t: 'SEM CRACHÁ. *SEM DENTES.* É A NORMA 12.', e: 2 }] },
  B4: { n: 'O GRANDE ANCIÃO', t: 'Fundador do Brejo · Só queria dormir', d: 'Três fases. Quando a luz apagar, siga a Lua.', l: [A('...hm? Cinco minutinhos...'), S('Devolve a Lua! Por favor!', 1), A('*NÃO.* Vocês têm noção de como é *escuro* aqui embaixo?', 1), S('...ele tem medo do escuro?', 4), A('*EU NÃO TENHO MEDO DE NADA!*', 1)] },
};
export const ENDING_TALK: Line[] = [A('Chega... chega... *snif*.', 2), A('Mil anos. Mil anos no breu, ouvindo vocês cantarem lá em cima. Pra *ela*. Nunca pra mim.', 2), S('...por que você não subiu?', 4), A('Eu cavei este buraco. Não ia admitir que tenho... que não gosto... do *escuro*.', 2), S('Espera aí. Alguém tem um pote?', 2)];
export const ENDING = [
  { art: 'jar', t: 'E assim, juntando todos os vaga-lumes do Poço, os sapecas inventaram o *primeiro abajur do brejo*.' },
  { art: 'sleep', t: 'O Grande Ancião dormiu em onze segundos. O ronco dele hoje é patrimônio cultural.' },
  { art: 'return', t: 'A Lua voltou pro céu, um pouquinho amassada. Se você olhar bem, dá pra ver a *marca da chuteira*.' },
  { art: 'party', t: 'E naquela noite cantaram duas músicas. *Uma pra Lua. Uma pro vovô.*' },
];
export const DEATH_LINES = ['O Poço te mastigou e devolveu.', 'Tecnicamente, você venceu até perder.', 'Seu fantasma pediu reembolso.', 'Virou estatística. Uma das bonitinhas.', 'Dica: tente não morrer.', 'O chão estava com saudade do seu rosto.', 'Foi lag. Com certeza foi lag.', 'O Xamã fez mais um risquinho na parede.', 'Coaxou bonito, mas coaxou pouco.'];
export const TIPS = ['Sapos sabem *nadar*: água limpa te protege dos inimigos do chão.', 'Engolir um inimigo com a *língua* enche muito o papo.', 'A língua também busca moscas e corações de longe.', 'Pular deixa você *invencível* por um instante.', 'Barris vermelhos não são decoração. Bem, são. Por pouco tempo.', '2 mutações da mesma linhagem já dão bônus. *4* mudam o jogo.', 'Algumas duplas de mutações viram uma *Fusão*.', 'Salas com caveira de chifres guardam mutações melhores.', 'Inimigos coloridos e brilhantes são *campeões*. Eles sabem disso.', 'O caracol só leva dano quando sai do casco.'];
export const BESTIARY: Record<string, { n: string; d: string }> = {
  fly: { n: 'Mosca Zumbidora', d: 'Persegue você com a determinação de quem não paga aluguel.' }, zombie: { n: 'Sapo-Zumbi', d: 'Morreu em 1974. Ninguém teve coragem de avisar.' }, spit: { n: 'Rã Cuspidora', d: 'Guarda cuspe nas bochechas pro inverno.' }, bull: { n: 'Touro-Sapo', d: 'Vê vermelho. Vê vermelho sempre. Procure um oftalmo.' }, slime: { n: 'Geleia Maior', d: 'Ao ser derrotada, vira duas. É assim que a geleia funciona.' }, mini: { n: 'Geleinha', d: 'Metade do tamanho, dobro da pressa.' }, bomb: { n: 'Sapo-Bomba', d: 'Tem pavio curto. Literalmente. Não abrace.' }, plant: { n: 'Planta Carnívora', d: 'Não anda, não perdoa, não é vegana.' }, snake: { n: 'Cobrinha do Canal', d: 'Nunca andou em linha reta na vida. Nem quer.' }, mosq: { n: 'Mosquito Vampiro', d: 'Zzzzzz no seu ouvido às 3 da manhã.' },
  rat: { n: 'Ratazana', d: 'Arremessa lixo reciclável. Consciente, porém agressiva.' }, ghost: { n: 'Fantasminha', d: 'Atravessa paredes. Pagou o ingresso com isso.' }, spider: { n: 'Aranha Peludinha', d: 'As teias deixam você lento. O charme também.' }, bat: { n: 'Morcego', d: 'Dorme de ponta-cabeça e acorda de mau humor.' }, snail: { n: 'Caracol Blindado', d: 'Só leva dano fora do casco. Introvertido de verdade.' }, totem: { n: 'Totem Dedo-Duro', d: 'Três cabeças, um laser, zero amigos.' }, skull: { n: 'Caveirinha', d: 'Cabeça quente. Solta fogo quando contrariada.' },
};
export const CREDITS = ['*SAPINHOS SAPECAS*', '', 'Criado por', '*Guilherme Fonseca da Silva*', '', 'Nenhum sapo foi ferido', 'durante a produção.', 'Moscas, várias.', '', 'Fontes: Tiny5 e Jersey 10 (OFL)', '', 'E você, que jogou até aqui.', '*uebeti!*'];
