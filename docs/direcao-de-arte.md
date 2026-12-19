# Direção de arte e crítica

Duas etapas curtas que valem para toda receita: decidir o visual **antes** de gerar, e criticar os quadros **antes** de entregar. As duas são gratuitas. Servem para o resultado não sair com cara de modelo pronto.

## 1. Direção de arte (antes de gerar)
Escrever no `brief.md` do projeto, em cinco linhas:
1. **Uma ideia.** O que a pessoa deve lembrar depois de 3 segundos. Se precisar de "e", são duas peças.
2. **Cor.** A cor da marca do projeto em três tons (suave, médio, profundo) e os neutros. Nenhuma outra cor entra sem motivo.
3. **Tipografia.** A fonte da marca para títulos. No máximo dois tamanhos por quadro.
4. **Ritmo.** Quantas cenas, quanto tempo cada uma e onde está a pausa. Texto precisa de 1 segundo a cada 3 palavras.
5. **O que fica de fora.** Listar o que não entra: efeito, selo, segundo produto, terceira frase.

## 2. Crítica (antes de entregar)
Rodar `node ferramentas/quadros.mjs <projeto> <video.mp4>` e olhar a folha de quadros. Para imagem, olhar a própria peça em tamanho de celular.

No vídeo pronto, rodar também `node ferramentas/quadros.mjs <projeto> <video.mp4> --qa`. Toda **falha** se conserta antes de entregar (quadro 0 liso, piscada de um quadro, corte mais de 0,2 s fora do plano, volume fora de -16 LUFS ±1 ou pico acima de -1 dBTP). Cada **aviso** se olha nos quadros: pode ser de propósito. Os números pegam o que está quebrado, não o que está feio; por isso olhar também a folha do celular (o texto principal se lê a 360 px?) e a dos 3 primeiros segundos (sem som, dá para dizer o que é?).

Responder com sim ou não, e corrigir cada não:
- **Hierarquia:** dá para dizer em um segundo o que é mais importante em cada quadro?
- **Leitura:** todo texto tem contraste com o fundo e cabe no tempo em que fica na tela?
- **Produto:** está inteiro, na cor certa e idêntico à foto original? O modelo de vídeo não inventou detalhe?
- **Margens:** nada encosta na borda; texto dentro de 8% de margem.
- **Sobras:** existe algum elemento que pode sair sem fazer falta? Se sim, sai.
- **Consistência:** mesma cor, mesma fonte e mesmo alinhamento do começo ao fim?
- **Movimento:** cada animação tem uma razão (entrar, destacar, sair)? Nada se mexe só para se mexer.
- **Som** (vídeo com música): `npm run ouvir -- <projeto> <video.mp4> --critica` dá a segunda opinião do earshot, ouvindo no PC: os cortes caem na grade de batidas? Há um ataque em cada corte? A crítica contra filmes de lançamento é conselho; o alvo de -16 LUFS e o final que se apaga no símbolo são escolhas do estúdio. Quem decide é o ouvido do Fernando.

## Vocabulário para o prompt de imagem
Depois das cinco linhas, o prompt de imagem (`imagem-gerar`) fica melhor com termos que o modelo reconhece. Escolha **um** de cada linha, no máximo; misturar dois looks ou duas luzes deixa o resultado genérico. Termos em inglês, porque os modelos foram treinados assim. Seleção a partir da lista "112 códigos para imagens" (Human Academy), com descrições nossas.

| Grupo | Termos | Quando usar |
| --- | --- | --- |
| Ângulo | `low angle`, `high angle`, `eye level`, `bird's eye view`, `worm's eye view`, `dutch angle`, `isometric` | baixo engrandece; alto mostra o todo; olho é neutro |
| Plano | `extreme close-up`, `close-up`, `medium shot`, `full body`, `wide shot` | close para textura; aberto para contexto |
| Composição | `centered composition`, `rule of thirds`, `symmetry`, `negative space`, `foreground framing` | espaço negativo quando vai ter título |
| Luz | `golden hour`, `blue hour`, `soft light`, `hard light`, `rim light`, `backlight`, `chiaroscuro`, `spotlight`, `high key`, `low key`, `volumetric light` | uma fonte, uma direção, uma cor |
| Look | `cinematic film still`, `anamorphic`, `35mm film grain`, `medium format`, `polaroid`, `film noir`, `neon noir` | um look por projeto, repetido em todas as peças |
| Produto | `hero product shot`, `packshot on seamless background`, `macro product detail`, `floating product with soft shadow`, `exploded view`, `flat lay` | packshot para e-commerce; hero para anúncio |
| Lente | `85mm f/1.8 shallow depth of field`, `35mm`, `telephoto compression`, `macro lens`, `tilt-shift`, `fisheye` | grande-angular distorce produto: evitar em close |

Para outro ângulo **da mesma foto**, não gere de novo: use `npm run angulos` (seção de ângulos em `docs/tecnicas-de-video.md`).

## Sinais de "cara de IA" a evitar
- Degradê roxo com azul, brilho neon e vidro fosco sem motivo.
- Tudo centralizado, com o mesmo peso.
- Três frases onde uma resolve; adjetivos como "incrível" e "revolucionário".
- Ícones e emojis decorando o texto.
- Sombra em tudo e cantos muito arredondados.
- Movimento constante em todos os elementos ao mesmo tempo.

## Impeccable na crítica
O Impeccable (Apache 2.0) entra em dois pontos, sempre depois de montar a cena e antes de entregar. As cenas do estúdio são HTML, então ele consegue lê-las.

1. **Detector automático.** `node ferramentas/detectar.mjs <projeto> [cena.cena]` passa as regras do Impeccable no `index.html` da cena e lista os pontos por linha. Já vem instalado pelo `npm install`, em versão fixa, e roda com a telemetria desligada. É aviso, não trava: as regras foram feitas para páginas da web, e um título grande com entrelinha justa costuma ser intencional.
2. **Crítica do agente.** Com a skill do Impeccable instalada no Claude Code, pedir `/impeccable critique` apontando para o `index.html` da cena e para a folha de quadros. Usar a resposta junto com a lista de crítica acima. Outros comandos úteis em cena: `/impeccable typeset` (tipografia), `/impeccable layout` (espaços), `/impeccable animate` (movimento), `/impeccable distill` (tirar sobras) e `/impeccable polish` (acabamento).

Regras de uso no estúdio:
- Correção que vale para todos os vídeos vai no `modelos-de-cena/<modelo>/modelo.html`. Correção de um vídeo só vai no `index.html` da pasta `.cena`, seguida de novo render.
- Toda mudança respeita as regras do HyperFrames: `fromTo`, nada de relógio, sorteio ou rede.
- Telemetria: antes do primeiro uso da skill, rodar uma vez `npx impeccable telemetry off`. O detector do estúdio já roda com `DO_NOT_TRACK=1`. Mesmo desligada, a skill ainda busca um catálogo de direções visuais no site dela quando começa um design novo; por isso, no estúdio, a direção de arte vem deste documento e do `brief.md`, e o Impeccable entra só para criticar e ajustar.
- Não usar `/impeccable live` nem a extensão de navegador em cenas: são feitos para páginas da web em execução.

## Desfoque de movimento
O HyperFrames já faz o desfoque no render; não há ferramenta nossa para isso. Ligar com `data-motion-blur="on"` no `#root` do filme, só quando algo atravessa a tela depressa. `data-motion-blur="off"` num elemento tira ele do efeito (por exemplo, texto que precisa ficar nítido).
- Testado em 18/12/2026 no "Areia que escapa": a coluna que se recolhe aos 12 s ganhou rastro, e o mascote, que se move devagar, não mudou. O render levou 44 s contra 39 s sem o efeito.
- Giros e zooms ficam só mais macios, sem rastro. Conferir com `quadros --cortes` antes de entregar.
- Não usar em todo filme: movimento lento com desfoque parece imagem fora de foco.

## Biblioteca de estilos (Lemo-Opuscar)
Quando um filme pede uma linguagem que o estúdio ainda não tem (aquarela, giz, risografia, mapa de metrô, keynote escuro, interface voando sobre a mesa…), consultar o Lemo-Opuscar (github.com/lemomo-ai/lemo-opuscar): 99 estilos, cada um com um filme de demonstração e as regras do estilo. Galeria: lemomo-ai.github.io/lemo-opuscar.

- **Como usar**: pelo plugin do Claude Code no PC do Fernando (`claude plugin marketplace add lemomo-ai/lemo-opuscar` e `claude plugin install lemo-opuscar@lemolab`; a biblioteca vai para `~/lemo-opuscar`). Exige FFmpeg 7 ou mais novo (o do Ubuntu 24.04 é 6.1).
- **Licença**: o código é MIT, mas os textos dos estilos (`STYLE.md`, guias, prompts) são CC BY-NC 4.0 com uma permissão extra para fazer filmes próprios e de cliente. Podemos ler, seguir e adaptar para um filme e entregar a versão adaptada junto dele; **não copiar esses textos para este repositório** nem redistribuí-los. Os filmes feitos com eles são nossos.
- **No estúdio**: a `linha-editorial.md` do projeto pode nomear um estilo de referência (ex.: "Estilo de referência: Dark Tech Keynote, do Lemo-Opuscar") e dizer o que dele vale e o que a marca proíbe. A linha editorial continua mandando: cores, fontes e símbolo são do cliente.
- **Divisão de papéis (decidido em 18/12/2026)**: o Lemo é o **diretor de estilo**; o creato é o **motor**. O Lemo escreve o tratamento, o storyboard e as regras do filme; o render é sempre no creato, com HyperFrames, para manter um motor só. O motor próprio do Lemo (`engine.js`, `film.js`, `build.sh`) não entra no estúdio. Motivo: o teste do opsonia ("Para onde foi o dinheiro?", 18/12) saiu ótimo, mas num motor paralelo, fora do repositório e preso a uma biblioteca que some num reboot.
- **Fluxo**:
  1. No PC, numa sessão do Claude Code com o plugin, pedir só a direção: *"Use o lemo-opuscar no estilo X para o filme Y do projeto Z. Siga `clientes/<cliente>/projetos/<projeto>/linha-editorial.md` (ela manda em cores, fontes, slogan e no que o app faz). Entregue TREATMENT.md (estruturas candidatas, logline, lista de planos e folha de batidas com tempos) e o storyboard em imagem. Pare aí: não escreva código do filme nem renderize."*
  2. Guardar o `TREATMENT.md` adaptado e o `storyboard.jpg` na pasta do filme, `clientes/<cliente>/projetos/<projeto>/filmes/<filme>/`. É a versão adaptada para aquele filme, o que a licença permite entregar junto dele; o `STYLE.md` e os guias do Lemo continuam fora do repositório.
  3. Seguir `receitas/filme-app` a partir da cena: a folha de batidas do tratamento vira os `cortes` do `filme.json` e a timeline GSAP. 60 fps quando pedido: `data-fps="60"` no `#root`.
  4. Conferir com `quadros --cortes` e, nos textos, o tempo de leitura do tratamento (o quadro segura depois de cada revelação).
- **Fica de fora**: o personagem Clawd e as narrações de seis demos (não licenciados), e os três estilos marcados com ✦, que pedem um gerador de imagem externo.

## Outras referências
O Taste Skill (MIT) é voltado a sites e traz links de afiliado no material dele; aqui só as ideias foram aproveitadas, na lista de sinais acima.
