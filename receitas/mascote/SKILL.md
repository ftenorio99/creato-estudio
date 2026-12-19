---
name: mascote
description: Faz um filme curto com o símbolo de um projeto virando personagem animado (mascote), com storyboard aprovado antes do código. Use quando o Fernando pedir mascote, personagem ou o ícone de um app ganhando vida.
---
# Receita: mascote animado

Objetivo: o símbolo do projeto (a ampulheta do kairo, o halter do kineo, a cesta do opsonia, o painel do skopia) vira um personagem que sente e age, num filme de 8 a 20 s feito só em código (US$ 0). A trilha é opcional e paga.

Base: o guia de animação de personagem do ClaudeAnimationBase (github.com/JohnHeibel/ClaudeAnimationBase, MIT), reescrito para o nosso motor (HyperFrames + GSAP, SVG). O personagem de lá (Clawd) é da Anthropic: não usar, nem como referência visual.

Para um filme com o mascote 3D, use também o [roteiro de produção no Blender](PRODUCAO-3D.md). As instruções de SVG e GSAP abaixo valem para a produção em 2D.

## Antes de começar
1. Ler `clientes/<cliente>/identidade.md` e a `linha-editorial.md` do projeto. Ela manda: se pedir legenda ou slogan, entram, mesmo que esta receita prefira sem texto.
2. **Folha de modelo do mascote** (uma vez por projeto, guardada em `clientes/<cliente>/projetos/<projeto>/marca/mascote/`):
   - `mascote.js`: desenha o símbolo oficial em SVG, sem mudar a forma, com olhos, boca e, se couber, braços e pés nas cores da marca (nada de preto puro). Expressões, braços, giro, pulo e comprimir/esticar são números que o GSAP anima; `Mascote.mudar` já faz a antecipação e o assentamento. Modelo pronto: `clientes/blackbox-inovacao/projetos/kairo/marca/mascote/mascote.js` (copiar e trocar o desenho).
   - Virar: se o símbolo é igual de todos os lados (como a ampulheta), o rosto desliza; senão, desenhar as vistas (frente, três-quartos, perfil) e trocar com um quadro de passagem. Nunca girar em 3D.
   - 6 a 8 expressões (neutro, curioso, surpreso, contente, cansado, orgulhoso…).
   - `folha-de-modelo.html` mostra tudo parado; a foto dela (`folha-de-modelo.jpg`) vai ao Fernando, e só se segue com o ok dele.

## Passos
1. **Três ideias.** Uma linha cada, no formato "o mascote quer ___, mas ___, então ___", ligadas ao que o app faz. O Fernando escolhe.
2. **Storyboard antes do código.** Escrever `STORYBOARD.md` na pasta do filme e mostrar ao Fernando antes de animar:
   ```
   Ideia: uma frase.  Mundo: lugar, 3 a 4 cores da marca, como a luz muda.  Motivo: o que volta no fim.
   Arco do mascote: as expressões ao longo do filme.
   Planos:
     A  0,0–3,5  [entrada: ___]  o que se vê · o ACONTECIMENTO · a reação · câmera
        leituras: 0,0–1,2  a primeira coisa que o espectador precisa entender
                  1,2–2,4  a seguinte (para onde o olho está indo?)
     B  3,5–...  [passagem: ___] ...
     [saída: ___]
   ```
   As **leituras** são a folha de tempo: cada uma precisa de tempo para o olho achar, entender e registrar. Duas leituras importantes nunca ao mesmo tempo. Se não cabem no plano, alongar o plano ou cortar uma leitura.
3. **Poses-chave primeiro.** Montar cada plano parado nas poses principais e conferir como fotos (`quadros --tempos`). Se a pose não se lê parada, o movimento não salva.
4. **Movimento.** Só depois das poses, animar entre elas com GSAP, plano por plano, na ordem. O filme mora em `clientes/<cliente>/projetos/<projeto>/filmes/<filme>/` (`index.html`, `filme.json` com `"arquivos": {"mascote.js": "marca/mascote/mascote.js"}` e, no HTML, `<script src="assets/mascote.js">`, `STORYBOARD.md`) e renderiza com `npm run filme -- <cliente> <projeto> <filme>`, como o filme de app.
5. **Conferir.** Folha do filme inteiro (`quadros`), controle de qualidade (`quadros --qa`, pega piscada e salto de um quadro), folha das passagens (`quadros --cortes`), e para cada momento-chave (virada, susto, pulo, passagem) uma folha com quadros a cada 0,04 s (`quadros --tempos`). Ler em ordem perguntando "para onde o espectador olha agora, e já entendeu?".
6. **Trilha (paga, pedir ok)** e mixagem como no `filme-app`, com os tempos das ações na grade da música.

## Regras de animação
- **Algo acontece em todo plano**: quer, acha, tenta, falha, reage ou consegue. Causa primeiro, reação depois, nunca juntas.
- **Tempo do espectador**: ação pode ser rápida se for antecipada; o significado precisa de pausa. Contraste entre rápido e parado dá ritmo; velocidade única deixa chato. O último plano também precisa de tempo para assentar.
- **Guiar o olho**: antes de uma leitura importante, o mascote olha para lá, a câmera vai para lá ou aquilo se move ou acende primeiro.
- **Vivo**: nada fica parado (respiração, piscar, câmera derivando devagar). Expressão muda com antecipação (aperta os olhos) e passa um pouco do ponto antes de assentar; nunca troca de um quadro para o outro.
- **Princípios clássicos**: antecipação, comprimir e esticar mantendo o volume, entrada e saída suaves (nunca `ease: "none"` em personagem), peso (pesado demora a começar e parar), arcos em vez de linhas retas, partes com atraso entre si (olhos lideram, corpo segue, alças e acessórios assentam por último), sem gêmeos (dois olhos ou duas alças nunca idênticos no mesmo instante), exagero (sutil some num filme curto), mostrar o pensamento (nota, pensa, age).
- **Mascote grande**: em plano médio ocupa pelo menos um terço da altura. Pequeno só em plano aberto de abertura.
- **Toda emenda tem passagem**: entrada, entre planos e saída (íris, varrida, corte no movimento, câmera que continua). Corte seco só no meio de uma ação.
- **Um filme só**: um mundo, um motivo que rima o fim com o começo, direção de tela constante (se anda para a direita, continua para a direita).
- **Sem texto por padrão**: mostrar em vez de escrever; reações são sinais desenhados (!, ?, gota de suor, coração), não palavras. A linha editorial pode pedir legenda ou slogan no final.

## Erros comuns (conferir na folha)
Placa ou legenda repetindo a história; mascote parado sorrindo sem nada acontecer; tudo na mesma velocidade, sem pausas; momento que acaba antes de ser entendido; expressão que troca de repente; movimento de máquina (linear, tudo ao mesmo tempo, espelhado); poses tímidas; giro em 3D; cortes secos em todo lugar; filme que começa e termina sem entrada e saída.

## Entrega
O MP4, a folha de quadros e o custo (zero, ou os créditos da trilha). Se o Fernando aprovar, a folha de modelo fica em `marca/mascote/` para os próximos filmes.
