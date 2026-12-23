# 🐸 Sapinhos Sapecas

**Vocês quebraram, vocês consertam.**

Toda noite a Lua descia pra tomar banho na Lagoa Lamosa. Aí seis sapinhos resolveram usar ela de bola, e o chute foi parar no Poço Sem Fundo. Agora alguém tem que descer lá e buscar.

Um roguelite de ação em pixel art, engraçado, em português, pra jogar sozinho ou em dupla. Roda no navegador (computador e celular) e vira programa de Windows com um comando.

## O que tem no jogo

- **7 sapos**, cada um com arma, passiva e uma "Sapequice" (o golpe especial). Dois já vêm liberados.
- **5 andares** gerados na hora, com salas de combate, elite, loja, baú, evento e altar, e um chefe em cada um.
- **Builds de verdade**: 43 mutações em 7 linhagens. Juntar 2 ou 4 da mesma linhagem dá bônus, e certos pares viram uma das 10 **fusões**. O corpo do sapo muda junto.
- **Acampamento** entre as partidas: chás do Xamã (melhorias fixas), runas, chapéus, espantalho de treino e a Brejopédia.
- **História** com abertura, conversas, falas dos chefes e final.
- **Depois do final**: Fervura (dificuldade extra), Desafio do Dia e conquistas.
- **Dupla** no mesmo computador ou online por código de sala.
- **Controles**: teclado e mouse (teclas trocáveis), controle e toque.

## Controles

| Ação | Teclado e mouse | Controle | Celular |
| --- | --- | --- | --- |
| Andar | `WASD` | analógico esquerdo | lado esquerdo da tela |
| Mirar e atacar | mouse e clique | analógico direito e `RT` | lado direito da tela |
| Pular (desvia de tudo) | `Espaço` | `A` | botão azul |
| Língua (puxa e engole) | `Shift` ou clique direito | `LT` | botão vermelho |
| Sapequice, com o papo cheio | `Q` | `Y` | botão verde |
| Interagir | `E` | `X` | botão que aparece |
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

TypeScript e Canvas 2D numa tela de 640x360, sem engine. Sprites, efeitos, músicas e sons são gerados por código; só o logo vem de imagem.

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
