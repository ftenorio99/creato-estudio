# Estado do estúdio (18/12/2026)

Resumo para quem continua o trabalho, no Claude Code do PC ou na nuvem. O histórico detalhado das decisões está nos PRs #1 a #15.

## O que existe
| Área | Ferramentas | Testado |
| --- | --- | --- |
| Custos | `custos`, `saldo` (Higgsfield ou Kie) | PC: Kie com chave real; Higgsfield pela CLI em 18/12 |
| Imagem | `imagem-gerar` (Seedream), `imagem-editar` (Nano Banana 2.1), `angulos`, `recortar-fundo`, `formatos`, `titulo` | gerar e editar no PC pelo Kie (16/12) e pelo Higgsfield (18/12); ângulos só pelo conector do Higgsfield (ver abaixo) |
| Clipe pago | `video-clipe` (Wan 3.0), `efeitos` (108 efeitos em `config/efeitos.json`) | rascunho 480p no PC: Kie (40 créditos por 5 s) e Higgsfield (1,5 crédito por 2 s, 18/12) |
| Vídeo por código | `video-promo` (com `--preco`, `--animatic --movimentos`), `video-explicativo`, `video-produto3d`, `filme` | promo, explicativo e 3D no PC; `filme` no PC (opsonia, 18/12) e na nuvem |
| Som | `narrar` (Piper, ou ElevenLabs pelo Higgsfield com `--voz helena`), `trilha` (pedido, gerar, conferir, analisar, editar), `finalizar` (-16 LUFS; música abaixa sob a voz) | `trilha` também no PC (kairo e opsonia). O kairo 3D foi finalizado direto no FFmpeg. |
| Crítica | `quadros`, `detectar` (Impeccable) | na nuvem |
| Clientes | `clientes/<cliente>/projetos/<projeto>/` com linha editorial rígida | Blackbox Inovação: kairo, skopia e opsonia |

Receitas: `anuncio-imagem`, `promo-video`, `explicativo`, `filme-app`, `mascote`.

**Mascote do kairo**, aprovado em 18/12: folha de modelo e filme "Areia que escapa" (15 s) em 2D, feitos na nuvem, e a versão em 3D no Blender, feita no PC. Cada etapa do 3D (esqueleto, articulações, areia simulada, formatos 16:9 e 9:16) tem um LEIAME em [`projetos/blackbox-kairo/areia-3d/`](../projetos/blackbox-kairo/areia-3d/LEIAME.md).
- **Modelo 3D padrão** para novos vídeos: `kairo-padrao-v2.blend` (campo `mascote_3d_padrao` do `projeto.json` do kairo), com cinco ações, controles faciais e areia de 18.000 grãos recalculada por tomada. Regras em [`PADRAO-3D.md`](../clientes/blackbox-inovacao/projetos/kairo/marca/mascote/PADRAO-3D.md); como animar em [`areia-3d/padrao/LEIAME.md`](../projetos/blackbox-kairo/areia-3d/padrao/LEIAME.md).
- **Entrega final** de "Areia que escapa" em 3D: horizontal e vertical (Reels e Stories), 15 s a 30 fps, com a trilha original e capas, em `projetos/blackbox-kairo/saida/areia-que-escapa-final-v1/`. Como reproduzir: [`areia-3d/final/LEIAME.md`](../projetos/blackbox-kairo/areia-3d/final/LEIAME.md).
- Os `.blend`, o cache da areia e os vídeos ficam só neste PC: `pecas/` e `saida/` não vão para o Git.

## Provedores: situação atual
- **Higgsfield** é o provedor principal desde 18/12 (decisão do Fernando: melhor custo-benefício). Plano Starter mantido: US$ 19 por mês, 270 créditos que se renovam a cada mês e não acumulam, cerca de US$ 0,07 por crédito. Teto mensal do estúdio subiu para US$ 20 (`config/limites.json`). Desde 18/12 é o provedor padrão das ferramentas pagas (`imagem-gerar`, `imagem-editar`, `angulos`, `video-clipe`, `narrar --voz` e `trilha gerar`), pela CLI oficial `@higgsfield/cli`, que usa os créditos do plano. Prova com créditos reais em 18/12 (projeto `teste`): Seedream 5.5 em 1k (1 crédito, 1024 px), Nano Banana 2.1 em 1k (1,5) e Wan 3.0 em 480p por 2 s (1,5, 640 × 640, sem som); o custo real lido no extrato bateu com a queda do saldo. Narração e trilha pela ferramenta também provadas em 18/12: Helena com "Leve como o seu dia." (0,15 crédito, MP3 de 1,28 s) e trilha de 10 s (1,46). A primeira chamada mostrou que o `generate create` da CLI 1.2.2 devolve só a lista de números das tarefas, e o adaptador foi corrigido. A API do Higgsfield foi descartada: cobra à parte, num saldo em dólar, e não tem Nano Banana nem áudio avulso. Saldo em 18/12 após o estudo do mascote do kairo: 69,11 créditos. Gastar só com o ok do Fernando, lote por lote.
- **Kie** fica como alternativa (`--provedor kie`). Funcionou com chave real, mas em 17/12 o Fernando não conseguiu pôr mais créditos e em 18/12 a consulta de saldo indicou chave expirada.
- **Alternativas** (se o Higgsfield deixar de valer): pesquisados OpenRouter (preço oficial, cartão com taxa), WaveSpeed (cartão e PayPal, créditos não expiram), fal e Replicate (créditos valem 1 ano). Trocar é mexer em `config/modelos.json` e em `ferramentas/provedores/`.

## O que os testes ensinaram
- **Ângulos** (Nano Banana pelo Higgsfield): três-quartos, de cima, macro e contrapicado saem bons. O perfil pode inventar partes do produto (pernas da poltrona), e detalhes podem mudar entre ângulos (lingueta do tênis). Conferir sempre contra a foto original.
- **Clipes** (Wan 3.0, 720p, 5 s): órbita, aproximação e "acender" com dois quadros funcionam. O giro pode flutuar ou deixar um quadro fantasma. Detalhes em `docs/tecnicas-de-video.md`, seção 8.
- **Partir de um anúncio pronto**: limpar texto e preço com `imagem-editar` antes de animar. O preço volta nítido pelo `--preco`.
- **Animatic antes de pagar**: `video-promo --animatic` simula os movimentos de graça e mostra se a história funciona.
- **Trilha**: em 18/12, pedida com 22 s, a música veio com 102 s (o modelo nem sempre respeita a duração); as seções pedidas (parada, volta, impacto) apareceram em outros pontos e o `trilha editar` montou a ordem certa. O ElevenLabs Music v2.5 (pelo Higgsfield, cerca de 2 créditos por 15 s) acerta a grade de batidas quando o estilo tem percussão marcada. Estilos só com pads ignoram os tempos. Quedas e finais raramente caem no segundo certo: montar com `trilha editar`. O `trilha gerar` cobra pela duração pedida e confere a música assim que ela chega, no andamento do pedido: na prova de 18/12 (promo de 10 s do `teste`, 1,46 crédito, MP3 de 10,08 s), a detecção solta achou 91 BPM, dois terços dos 137 pedidos, e errou os dois cortes; no andamento pedido os dois caíram no começo de um compasso. Desde 18/12, `conferir` e `analisar` acham a grade de andamento inteira (método do pdoom-video) em vez de picos soltos de volume; nas trilhas do skopia e do kairo deram 120 BPM, e o filme do kairo tem dois cortes fora da grade (3,9 s e 7,7 s; a grade pede 4,0 s e 7,5 s).
- **Som sintetizado** foi rejeitado pelo Fernando (não é comercial). Não reabrir o PR #13.
- **Filme de app**: interface desenhada em código no visual do próprio app, uma virada a cada 2 s, final com símbolo em 12 s. Aprovado com o kairo e o skopia. O do opsonia ("Da nota à lista", celular em pé) está feito e sem trilha, esperando a revisão do Fernando. O segundo do opsonia, "Para onde foi o dinheiro?" (20 s), é o primeiro no fluxo Lemo-Opuscar como diretor de estilo (Dark Tech Keynote): tratamento e storyboard aprovados em 18/12, render no creato, trilha do ElevenLabs Music v2.5 montada por trechos (9 de 9 cortes na batida).
- **HyperFrames no sandbox do Claude Code (PC)**: dentro do sandbox o `/home` aparece como de outro usuário, e a CLI recusa o Chrome do cache e o cache gravável. Funciona apontando o navegador e um cache privado: `HYPERFRAMES_BROWSER_PATH=~/.cache/hyperframes/chrome/chrome-headless-shell/linux-158.0.8127.107/chrome-headless-shell-linux64/chrome-headless-shell HYPERFRAMES_CACHE_DIR=$TMPDIR/hfcache npm run filme -- ...`. Fora do sandbox não precisa.
- **GSAP na checagem**: o HyperFrames barra `transform` no CSS de um elemento que o GSAP anima; ponha o estado inicial com `tl.set` no tempo 0. Um `fromTo` que começa depois do 0 aplica o estado inicial já no quadro 0: use `immediateRender: false`.

## Pendências
- Rodar no PC: `narrar` e o `finalizar` com narração (o Piper rodou lá em 18/12 com a voz pt_BR-faber-medium, mas não soou natural; voz padrão agora é a Helena do ElevenLabs, ver docs/narracao.md). `filme`, `quadros`, `trilha` e `finalizar` só com música (opsonia, 18/12) já rodaram no PC.
- Opsonia: linha editorial decidida pelo Fernando em 18/12 (lista de compras com memória; não é comparador de preços). A última legenda do "Para onde foi o dinheiro?" virou "A próxima lista, já somada." (final v2, com a mesma trilha). A interface segue a do "Da nota à lista" nos dois filmes: barra com 5 abas e as mesmas lojas (final v3). Falta: trilha do "Da nota à lista" (paga, com ok) e as histórias 2 ("Um produto, seis meses") e 3 ("Mês fechado").
- O Fernando revisar as linhas editoriais do kairo e do skopia.
- Fase 5 (painel visual): candidatos Open Design (Apache-2.0, desktop, usa o Claude Code local) ou adaptar a interface do OpenStudio. Só quando o Fernando pedir.
- Ideias ainda não feitas (doc "Ideias do kb-vault"): copiar o estilo de um vídeo de referência, vocabulário de movimento, checagem de continuidade do produto.
- Biblioteca de estilos: plugin do Lemo-Opuscar instalado no PC em 18/12 (FFmpeg 8.0.1). Primeiro filme no fluxo novo feito em 18/12 ("Para onde foi o dinheiro?", opsonia). No sandbox do Claude Code a biblioteca não cabe em `~/lemo-opuscar` nem instala pacotes (o cache `~/.npm` é só leitura): usar `LEMO_OPUSCAR_HOME` numa pasta temporária; para tratamento e storyboard os pacotes não fazem falta (os quadros saem em HTML com os tokens da marca).

## Onde estão os vídeos de teste
Os vídeos de teste feitos na nuvem estão na biblioteca do projeto Creato no Claude (o filme do opsonia, feito no PC, está em `projetos/blackbox-opsonia/saida/`) (pasta `creato-testes`: tênis, abajur, poltrona, kairo e skopia). As pastas `projetos/*/pecas` e `saida` não vão para o Git.
