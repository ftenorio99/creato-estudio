---
name: filme-app
description: Faz o filme curto (15 s, 16:9) de um app ou produto digital de um cliente, com a interface desenhada em código, trilha sincronizada e o símbolo no final. Use quando o Fernando pedir vídeo, lançamento ou showreel de um app, como os do kairo e do skopia.
---
# Receita: filme de app

Objetivo: um filme de 15 s em 16:9 que mostra o app em uso, feito só em código (US$ 0). Só a trilha é paga (cerca de 2 créditos por tentativa).

## Antes de começar
1. **Cliente e projeto.** Ler `clientes/<cliente>/identidade.md` e `clientes/<cliente>/projetos/<projeto>/linha-editorial.md`. A linha editorial do projeto é rígida: mensagem, slogan, voz das legendas, cores e movimento saem dela. Se o projeto ainda não existe, criar a pasta com `projeto.json`, `marca/` (símbolo e `tokens.css` copiados da marca oficial) e uma `linha-editorial.md`, e mostrar ao Fernando antes de seguir.
2. **O produto de verdade.** Ler o PRD e o `docs/design.md` do repositório do app (no PC do Fernando, só leitura). Só mostrar o que o app faz; dados de exemplo, nunca dados reais dele.

## Passos
1. **História.** Propor três histórias diferentes em uma linha cada e deixar o Fernando escolher (ex.: "um dia em 15 s", "dois apps viram um", "showreel de especificações").
   Se a linha editorial nomear um estilo do Lemo-Opuscar, a história, o tratamento e o storyboard vêm dele (fluxo em `docs/direcao-de-arte.md`, seção "Biblioteca de estilos"); o render continua aqui.
   Depois da escolha, escrever o storyboard (planos com tempos e, em cada um, as leituras na ordem em que o espectador precisa entender; formato em `receitas/mascote/SKILL.md`) e mostrar antes de codificar.
2. **Cena.** Copiar o filme mais parecido de `clientes/<cliente>/projetos/*/filmes/` para `clientes/<cliente>/projetos/<projeto>/filmes/<filme>/` e trocar interface, legendas e final. Regras do formato:
   - quadro 0 já com a interface na tela;
   - uma virada a cada 2 s (ou em tempos fixos anotados), com legenda curta à esquerda. Os tempos ficam na grade da música: a 120 BPM, múltiplos de 0,5 s, e as viradas grandes em múltiplos de 2 s (começo de compasso). Corte fora da grade não bate com nenhuma trilha;
   - final por volta de 12 s com símbolo animado, nome e slogan, no ar por 3 s;
   - texto de leitura com pelo menos 28 px; detalhes da interface podem ser menores.
   Anotar no `filme.json`: `app`, `formato`, `duracao`, `fontes` (de `clientes/<cliente>/fontes/`), `arquivos` (símbolos de `marca/`), `cortes` e `fim`.
3. **Render.** `npm run filme -- <cliente> <projeto> <filme>`. Checa e renderiza. Se algo atravessa a tela depressa (cartões voando, coluna que recolhe), ligar o desfoque de movimento do próprio HyperFrames com `data-motion-blur="on"` no `#root` (ver `docs/direcao-de-arte.md`); a cena vai para a pasta de trabalho do projeto (`projetos/<cliente-curto>-<projeto>/`).
4. **Crítica.** `node ferramentas/quadros.mjs <pasta-de-trabalho> <video.mp4>` e, para as passagens, a mesma com `--cortes` (quadro antes e depois de cada virada). Rodar também `--qa` (controle de qualidade: falhas se consertam, avisos se olham; as pausas de leitura e o cartão final parado saem como info). Olhar as folhas: textos sobrepostos, interface cortada, tela vazia no começo, final curto. Corrigir no `index.html` do cliente e renderizar de novo.
5. **Trilha (paga, pedir ok).**
   - `npm run trilha -- pedido <pasta-de-trabalho> <video.mp4>` monta o pedido com os tempos do `filme.json`. Ajustar o estilo à linha editorial, sempre com percussão marcada (pads sozinhos ignoram os tempos).
   - Gerar a música (testado: ElevenLabs Music v2.5 pelo Higgsfield, cerca de 2 créditos por 15 s) e salvar em `pecas/`.
   - `npm run trilha -- conferir <pasta-de-trabalho> <video.mp4> <musica> --bpm <o do pedido>` mostra quais viradas bateram e se a música tem pulso (contraste 4 ou mais).
   - Se faltar a queda ou o impacto final, montar por trechos, sem custo: `npm run trilha -- editar <pasta-de-trabalho> <musica> --trechos "0-10,10-12:noite,18-21"` (cada trecho é ini-fim da música original; `:noite` abafa e baixa; o último trecho costuma ser o tempo final da música com a cauda). Cortar sempre no começo de um compasso: `npm run trilha -- analisar <pasta-de-trabalho> <musica>` lista esses tempos.
6. **Mixar.** `node ferramentas/finalizar.mjs <pasta-de-trabalho> <video.mp4> --musica <trilha>`: volume em -16 LUFS. Depois, `npm run ouvir -- <pasta-de-trabalho> <video-final.mp4> --critica` como segunda opinião do som (grátis). Com narração (voz padrão: Helena, ver `docs/narracao.md`), somar `--narracao <arquivo> --atraso <s>`; a música abaixa sozinha sob a voz.
7. **Entrega.** O MP4 final e o custo (créditos da trilha). Se o Fernando aprovar, o filme fica guardado no cliente como modelo.
