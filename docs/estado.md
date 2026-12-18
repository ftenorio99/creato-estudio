# Estado do estúdio (18/12/2026)

Resumo para quem continua o trabalho, no Claude Code do PC ou na nuvem. O histórico detalhado das decisões está nos PRs #1 a #15.

## O que existe
| Área | Ferramentas | Testado |
| --- | --- | --- |
| Custos | `custos`, `saldo` (Kie) | PC, com chave real |
| Imagem | `imagem-gerar` (Seedream), `imagem-editar` (Nano Banana 2.1), `angulos`, `recortar-fundo`, `formatos`, `titulo` | gerar e editar com chave real no PC; ângulos só pelo Higgsfield (ver abaixo) |
| Clipe pago | `video-clipe` (Wan 3.0), `efeitos` (108 efeitos em `config/efeitos.json`) | rascunho 480P com chave real no PC (40 créditos Kie por 5 s) |
| Vídeo por código | `video-promo` (com `--preco`, `--animatic --movimentos`), `video-explicativo`, `video-produto3d`, `filme` | promo, explicativo e 3D no PC; `filme` no PC (opsonia, 18/12) e na nuvem |
| Som | `narrar` (Piper), `trilha` (pedido, conferir, analisar, editar), `finalizar` (-16 LUFS; música abaixa sob a voz) | `trilha` também no PC com o kairo. A V3 foi finalizada diretamente no FFmpeg. |
| Crítica | `quadros`, `detectar` (Impeccable) | na nuvem |
| Clientes | `clientes/<cliente>/projetos/<projeto>/` com linha editorial rígida | Blackbox Inovação: kairo, skopia e opsonia |

Receitas: `anuncio-imagem`, `promo-video`, `explicativo`, `filme-app`.

## Provedores: situação atual
- **Kie** é o provedor das ferramentas (`config/modelos.json`). Funciona com chave real, mas em 17/12 o Fernando não conseguiu pôr mais créditos. Em 18/12 a consulta de saldo indicou chave expirada. Rodar `npm run saldo` antes de qualquer chamada paga.
- **Higgsfield** (plano Starter do Fernando, ativo até 31/12/2026; os créditos se perdem depois) foi usado pelos conectores do Claude e do Codex. Nenhuma ferramenta do repositório chama o Higgsfield. Saldo em 18/12 após o estudo do mascote do kairo: 69,11 créditos. Gastar só com o ok do Fernando, lote por lote.
- **Próximo provedor**: ainda não escolhido. Pesquisados: OpenRouter (preço oficial, cartão com taxa), WaveSpeed (cartão e PayPal, créditos não expiram), fal e Replicate (créditos valem 1 ano). Trocar é mexer em `config/modelos.json` e em `ferramentas/provedores/`.

## O que os testes ensinaram
- **Ângulos** (Nano Banana pelo Higgsfield): três-quartos, de cima, macro e contrapicado saem bons. O perfil pode inventar partes do produto (pernas da poltrona), e detalhes podem mudar entre ângulos (lingueta do tênis). Conferir sempre contra a foto original.
- **Clipes** (Wan 3.0, 720p, 5 s): órbita, aproximação e "acender" com dois quadros funcionam. O giro pode flutuar ou deixar um quadro fantasma. Detalhes em `docs/tecnicas-de-video.md`, seção 8.
- **Partir de um anúncio pronto**: limpar texto e preço com `imagem-editar` antes de animar. O preço volta nítido pelo `--preco`.
- **Animatic antes de pagar**: `video-promo --animatic` simula os movimentos de graça e mostra se a história funciona.
- **Trilha**: em 18/12, pedida com 22 s, a música veio com 102 s (o modelo nem sempre respeita a duração); as seções pedidas (parada, volta, impacto) apareceram em outros pontos e o `trilha editar` montou a ordem certa. O ElevenLabs Music v2.5 (pelo Higgsfield, cerca de 2 créditos por 15 s) acerta a grade de batidas quando o estilo tem percussão marcada. Estilos só com pads ignoram os tempos. Quedas e finais raramente caem no segundo certo: montar com `trilha editar`. Desde 18/12, `conferir` e `analisar` acham a grade de andamento inteira (método do pdoom-video) em vez de picos soltos de volume; nas trilhas do skopia e do kairo deram 120 BPM, e o filme do kairo tem dois cortes fora da grade (3,9 s e 7,7 s; a grade pede 4,0 s e 7,5 s).
- **Som sintetizado** foi rejeitado pelo Fernando (não é comercial). Não reabrir o PR #13.
- **Filme de app**: interface desenhada em código no visual do próprio app, uma virada a cada 2 s, final com símbolo em 12 s. Aprovado com o kairo e o skopia. O do opsonia ("Da nota à lista", celular em pé) está feito e sem trilha, esperando a revisão do Fernando. O segundo do opsonia, "Para onde foi o dinheiro?" (20 s), é o primeiro no fluxo Lemo-Opuscar como diretor de estilo (Dark Tech Keynote): tratamento e storyboard aprovados em 18/12, render no creato, trilha do ElevenLabs Music v2.5 montada por trechos (9 de 9 cortes na batida).
- **HyperFrames no sandbox do Claude Code (PC)**: dentro do sandbox o `/home` aparece como de outro usuário, e a CLI recusa o Chrome do cache e o cache gravável. Funciona apontando o navegador e um cache privado: `HYPERFRAMES_BROWSER_PATH=~/.cache/hyperframes/chrome/chrome-headless-shell/linux-158.0.8127.107/chrome-headless-shell-linux64/chrome-headless-shell HYPERFRAMES_CACHE_DIR=$TMPDIR/hfcache npm run filme -- ...`. Fora do sandbox não precisa.
- **GSAP na checagem**: o HyperFrames barra `transform` no CSS de um elemento que o GSAP anima; ponha o estado inicial com `tl.set` no tempo 0. Um `fromTo` que começa depois do 0 aplica o estado inicial já no quadro 0: use `immediateRender: false`.

## Pendências
- Rodar no PC: `finalizar` e `narrar` (o Piper rodou lá em 18/12 com a voz pt_BR-faber-medium, mas não soou natural; voz padrão agora é a Helena do ElevenLabs, ver docs/narracao.md). `filme` e `quadros` já rodaram no PC.
- Opsonia: o Fernando revisar a linha editorial (slogan "Lembre quanto custa sua lista.", trocado em 18/12) e os dois filmes ("Da nota à lista" e "Para onde foi o dinheiro?", este já com trilha); depois, trilha do "Da nota à lista" (paga, com ok) e as histórias 2 ("Um produto, seis meses") e 3 ("Mês fechado").
- O Fernando revisar as linhas editoriais do kairo, do skopia e do opsonia.
- Escolher o provedor depois do Higgsfield.
- Mascote do kairo: folha de modelo e o filme "Areia que escapa" (15 s, com trilha que bateu 3 de 3 viradas) feitos e aprovados em 18/12; renderizados só na nuvem.
- [Mascote V2 do kairo](../projetos/blackbox-kairo/LEIAME-v2.md) em revisão. Oito expressões em SVG, conceito do Higgsfield e estudo do Tripo HD 2.5. Modelo reconstruído no Blender com areia e vidro separados, exportado em GLB e conferido localmente. A V1 segue no filme original.
- [Areia que escapa em 3D](../projetos/blackbox-kairo/areia-3d/LEIAME.md) em revisão. Armadura de 20 ossos, expressões por chaves de forma e atuação extraída da linha do tempo aprovada. GLB animado, Blender, visualizador e MP4 de 15 s a 30 fps gerados localmente. A cópia 3D está sem áudio. A trilha original não veio com a cena.
- [Articulações e segunda animação 3D do kairo](../projetos/blackbox-kairo/areia-3d/atuacao/LEIAME.md) em revisão. Blender 5.3.1 com IK nos braços, pés independentes e cinco ações reutilizáveis. Eevee na GTX 1650 e composição local em 1080p. Verificados os pulsos e os apoios dos pés nos 450 quadros e a exportação GLB. A V2 sem áudio foi preservada.
- [Areia que escapa em 3D com a trilha original](../projetos/blackbox-kairo/areia-3d/atuacao/trilha-v3.md) em revisão. Música recuperada do Higgsfield e sincronizada localmente na V3. Viradas em 4, 8 e 12 s, volume de −16 LUFS e vídeo da V2 sem recompressão.
- [Areia que escapa para Reels e Stories](../projetos/blackbox-kairo/areia-3d/vertical/LEIAME.md) em revisão. Composição 9:16 em 1080 × 1920, 450 quadros a 30 fps e capa no quadro 434. Confirmada a igualdade dos 705 pacotes AAC e dos tempos em relação à V3 horizontal.
- [Areia animada do kairo](../projetos/blackbox-kairo/areia-3d/areia/LEIAME.md) em revisão. Blender V3 com dois bulbos de vidro e grãos com trajetórias individuais. Horizontal V4, vertical V2 e detalhe quadrado com a trilha sincronizada da horizontal V3.
- [Física da areia do kairo](../projetos/blackbox-kairo/areia-3d/fisica/LEIAME.md) em revisão. Blender V4 com gravidade e contatos entre grãos soltos, vidro e depósito. As massas compactadas mantêm a animação da V3. Horizontal V5, vertical V3 e detalhe V2. Comparação dos saltos em câmera lenta sem áudio.
- [Folha de modelo 3D do kairo](../projetos/blackbox-kairo/areia-3d/folha/LEIAME.md) em revisão. Dez vistas, dez expressões e dez poses do modelo V2. PDF, PNG e recortes locais.
- [Mascote 3D padrão do kairo](../clientes/blackbox-inovacao/projetos/kairo/marca/mascote/PADRAO-3D.md) definido para novos vídeos. Modelo neutro V2, cinco ações, expressões e simulação recalculável. Referência animada V7 preservada.
- [Entrega final de Areia que escapa](../projetos/blackbox-kairo/areia-3d/final/LEIAME.md) em revisão. Pacote local V1 com dois vídeos e capas, slogan em duas linhas e áudio original.
- [Formação do monte de areia do kairo](../projetos/blackbox-kairo/areia-3d/monte/LEIAME.md) em revisão. Rig V7 com atrito variável e medição do escoamento pelas encostas. Horizontal V8, vertical V6, detalhe V5 e comparação V4 locais.
- [Areia fina do kairo](../projetos/blackbox-kairo/areia-3d/fina/LEIAME.md) em revisão. Rig V6 com 18.000 grãos físicos e diâmetro médio 37% menor. Horizontal V7, vertical V5, detalhe V4 e comparação V3 locais.
- [Simulação integral da areia do kairo](../projetos/blackbox-kairo/areia-3d/integral/LEIAME.md) em revisão. Blender V5 com 4.500 partículas persistentes, inclusive no interior de ambos os bulbos. Horizontal V6, vertical V4, detalhe V3 e comparação V2 em câmera lenta. Conferidas as trajetórias e a resposta nos dois saltos.
- Fase 5 (painel visual): candidatos Open Design (Apache-2.0, desktop, usa o Claude Code local) ou adaptar a interface do OpenStudio. Só quando o Fernando pedir.
- Ideias ainda não feitas (doc "Ideias do kb-vault"): copiar o estilo de um vídeo de referência, vocabulário de movimento, checagem de continuidade do produto.
- Biblioteca de estilos: plugin do Lemo-Opuscar instalado no PC em 18/12 (FFmpeg 8.0.1). Primeiro filme no fluxo novo feito em 18/12 ("Para onde foi o dinheiro?", opsonia). No sandbox do Claude Code a biblioteca não cabe em `~/lemo-opuscar` nem instala pacotes (o cache `~/.npm` é só leitura): usar `LEMO_OPUSCAR_HOME` numa pasta temporária; para tratamento e storyboard os pacotes não fazem falta (os quadros saem em HTML com os tokens da marca).

## Onde estão os vídeos de teste
Os vídeos de teste feitos na nuvem estão na biblioteca do projeto Creato no Claude (o filme do opsonia, feito no PC, está em `projetos/blackbox-opsonia/saida/`) (pasta `creato-testes`: tênis, abajur, poltrona, kairo e skopia). As pastas `projetos/*/pecas` e `saida` não vão para o Git.
