# 🐸 Sapinhos Sapecas

**Vocês quebraram, vocês consertam.**

Toda noite a Lua descia pra tomar banho na Lagoa Lamosa. Aí seis sapinhos resolveram usar ela de bola, e o chute foi parar no Poço Sem Fundo. Agora alguém tem que descer lá e buscar.

Um roguelite de ação em pixel art, engraçado, em português, pra jogar sozinho ou em dupla. Roda no navegador (computador e celular) e vira programa de Windows com um comando.

## O que tem no jogo

- **7 sapos**, cada um inspirado numa espécie de verdade (do sapo-de-chifre à perereca-de-vidro), com arma, passiva, "Sapequice" (o golpe especial) e manias próprias quando fica parado. Dois já vêm liberados.
- **5 andares** gerados na hora, com salas de combate, elite, loja, baú, evento e altar, e um chefe em cada um.
- **Builds de verdade**: 43 mutações em 7 linhagens, mais 5 **exclusivas de cada sapo** (35). Juntar 2 ou 4 da mesma linhagem dá bônus, e certos pares viram uma das 10 **fusões**. Toda mutação aparece no corpo do sapo, nas 8 direções.
- **Acampamento** entre as partidas: chás do Xamã (melhorias fixas), runas, chapéus, espantalho de treino e a Brejopédia.
- **História** com abertura, conversas, falas dos chefes e final.
- **Depois do final**: Fervura (dificuldade extra), Desafio do Dia e conquistas.
- **Dupla** no mesmo computador ou online por código de sala.
- **Controles**: teclado e mouse (teclas trocáveis), controle e toque.

## Controles

| Ação | Teclado e mouse | Controle | Celular |
| --- | --- | --- | --- |
| Andar | `WASD` | analógico esquerdo | lado esquerdo da tela |
| Mirar e atacar | mouse e clique | analógico direito e `RT` | mira sozinho; arraste o botão grande pra mirar |
| Pular (desvia de tudo) | `Espaço` | `A` | botão da perna |
| Língua (puxa e engole) | `Shift` ou clique direito | `LT` | botão da língua |
| Sapequice, com o papo cheio | `Q` | `Y` | botão do sapo |
| Interagir | `E` | `X` | o botão grande vira "usar" |
| Pausa e build | `Esc` | `Start` | botão no topo |

Engolir um inimigo fraco enche o papo mais rápido.

## Rodar no seu computador

Precisa do [Node.js](https://nodejs.org) 22.18 ou mais novo.

```bash
npm install
```

```bash
npm run dev
```

Depois abra `http://localhost:3000`.

| Comando | O que faz |
| --- | --- |
| `npm run build` | gera a versão web em `dist/` |
| `npm test` | testes da masmorra, das mutações e do save |
| `npm run desktop` | abre o jogo como programa de computador |
| `npm run exe:dir` | gera a pasta do Windows em `release/win-unpacked` |
| `npm run exe` | gera o `.exe` portátil e um `.zip` em `release/` |

## Publicar

**Web (itch.io, Netlify, GitHub Pages):** rode `npm run build` e envie o conteúdo de `dist/`. Os caminhos são relativos, então funciona em qualquer pasta.

**Steam:** rode `npm run exe:dir` e envie a pasta `release/win-unpacked` como depot, com `Sapinhos Sapecas.exe` como executável de início. Ainda falta fazer, e depende de uma conta no Steamworks:

- pagar a taxa do app e montar a página da loja (cápsulas, trailer, classificação etária);
- ligar as conquistas do jogo às da Steam (por exemplo com `steamworks.js`);
- configurar o Steam Cloud. O save fica em `%APPDATA%\Sapinhos Sapecas`;
- assinar o `.exe`, se for distribuir fora da Steam. Sem assinatura, o Windows mostra um aviso.

O modo online usa o servidor público gratuito do PeerJS pra juntar os jogadores. Pra um lançamento pago, vale hospedar um próprio.

## Como é feito

TypeScript e Canvas 2D numa tela de 640x360, sem engine. Tudo é gerado por código: sprites, logo, efeitos, músicas e sons.

```
src/core    entrada, som, save, matemática
src/gfx     sprites, cenários, fontes, paleta
src/data    sapos, mutações, runas, eventos, história
src/game    mundo, jogador, inimigos, chefes, salas
src/ui      menus e telas
src/scenes  título, história, partida
src/net     dupla online
electron    programa de computador
tests       testes automáticos
tools       robô que joga sozinho, gerador do ícone e das fontes
referencias imagens antigas do projeto (não entram no jogo)
```

## Quem fez

Criado por **Guilherme Fonseca da Silva**.

uebeti 🐸
