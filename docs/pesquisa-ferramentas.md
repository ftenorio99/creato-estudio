# Pesquisa: projetos parecidos, skills, MCPs e ferramentas

Feita em 19/12/2026 no kb-vault do Fernando (13 buscas, cerca de 60 notas, as principais lidas inteiras). Estrelas e
situação são da data em que cada repositório foi catalogado (setembro a dezembro de 2026). Todos os repositórios foram
conferidos de novo em 19/12: só o `LiCinCan/blender-ai-mcp-addon` saiu do ar. A situação de cada item está no fim, em
"Situação em 19/12".

## Projetos parecidos com o creato
Há uma onda de "estúdios de vídeo operados por agente". Nenhum junta provedor trocável, teto de gasto, linha editorial
de cliente e "nada é sobrescrito".

| Projeto | O que faz | O que aproveitar |
|---|---|---|
| [openfilm](https://github.com/openfilm/openfilm) (MIT) | O agente monta o vídeo como páginas web numa timeline HTML; um Studio edita o resultado. | Candidato à fase 5. Checagem de quadros: mídia ausente, fonte quebrada, texto cortado na borda. |
| [reelmimic](https://github.com/edenfunf/reelmimic) (MIT) | Desmonta um vídeo de referência (planos, durações, BPM, transições, cores) e planeja uma animação nova no mesmo estilo. Usa HyperFrames. | A ideia "copiar o estilo de um vídeo de referência". Um agente nunca revisa o próprio plano. |
| mortiflix-oss, frametell, showtime | Briefing → roteiro → quadros de estilo → animatic → render, parando para aprovação. | Confirmam o fluxo do creato. Nenhum controla custo. |
| [agentnativeinc/v2](https://github.com/agentnativeinc/v2) (MIT) | Guarda cada corte com o pedido que o gerou; compara versões e comenta no segundo exato. | Combina com "nada é sobrescrito". Ideia para a fase 5. |
| [Videohub](https://github.com/TensaikunYT/Videohub) (MIT) | Revisão local quadro a quadro, com anotações antes do render. | Candidato à fase 5. |

## Skills
- [win4r/video-director](https://github.com/win4r/video-director) (MIT): scripts de QA para texto ilegível, tela
  travada sem querer e áudio baixo. Dá para somar ao `quadros` e ao `detectar`.
- [Rieranthony/product-film-skill](https://github.com/Rieranthony/product-film-skill) (MIT): filme de produto em
  Remotion com os componentes e a marca reais (`BRAND.md`, beat sheet). Lida em 19/12. Não se adota (o estúdio usa
  HyperFrames), mas tem quatro lições para o mascote do opsonia:
  1. Antes de construir, mostrar o beat sheet, 3 quadros de estilo e uma **folha de poses** do mascote.
  2. O mascote "acorda" no primeiro segundo: algo se mexe logo de cara.
  3. **Uma instância só** no filme inteiro, que salta entre lugares com nome (`placement(t)`), para dar continuidade.
  4. Animar do jeito que o produto já anima, e tudo como função do tempo (nada com relógio próprio).
- howseen-ai/claude-motion-design (MIT): mapa de batidas, 4 quadros aprovados antes do render completo, varredura de
  "pulos". Parecido com o nosso animatic.
- [doorlessai/explainer-video](https://github.com/doorlessai/explainer-video) (MIT): mais de 100 estilos de
  explicativo em Three.js e Canvas, sem custo de IA. Pode enriquecer a receita `explicativo`.
- [feitangyuan/onetake](https://github.com/feitangyuan/onetake): verificador automático de continuidade entre as
  cenas. **Licença não comercial**: aprender o método, não usar o código em trabalho de cliente.

## MCPs
- [earshot](https://github.com/Leonxlnx/earshot) (MIT): "ouvidos" para o agente, por CLI ou MCP, no processador.
  Testado; ver abaixo.
- MCP do Blender: o escolhido é o [rust-blender-mcp](https://github.com/EL4CTEO/rust-blender-mcp) (Apache-2.0,
  v0.6.0, atualizado em 18/12). Ver "MCP do Blender" abaixo. O blender-ai-mcp-addon (MIT) saiu do ar.
- O conector do Higgsfield tem "elements" (personagens, cenários e objetos de referência), para manter o mascote igual
  entre gerações. Consultados em 19/12, só leitura (a biblioteca ainda está vazia):
  - Um element nasce de imagens já geradas ou enviadas ao Higgsfield; criar não gera mídia, mas as imagens de
    referência vão para o provedor. O custo de criar fica para confirmar no primeiro uso.
  - Entra no prompt como `<<<id>>>` e só funciona em alguns modelos: imagem no Nano Banana 2, Nano Banana Pro,
    Seedream 4.5, GPT Image 2.6 e Cinema Studio; vídeo no Seedance 2.0, Cinema Studio Video e Kling 3.0 (este só com
    quadro inicial). **Nenhum dos padrões do estúdio** (Seedream 5.5 na imagem, Wan 3.0 no clipe) aceita element: usar
    um deles muda o modelo e o preço da tarefa.
  - Testado em 19/12 no mascote do opsonia: element `char_mascote-opsonia-cesta` criado com 3 vistas grandes e a
    folha de modelo v2 (criar não custou nada); 3 poses no Nano Banana 2 em 1k, 1,5 crédito cada (4,5 no total,
    cerca de US$ 0,32). O Higgsfield serve o pedido como `nano_banana_flash`. A identidade se manteve nas três: alça,
    borda, ripas com a do meio larga, cores e o rosto na ripa do meio (no perfil, na ripa de fora, como na folha).
    Desvios: os pés viraram pernas nas três, o perfil ganhou uma ripa a mais, as compras vieram coloridas e a vista
    de três-quartos deu volume à cesta. Para usar: descrever os pés e as cores das compras no prompt. Serve bem de
    referência de volume para o 3D.

## Áudio local e grátis (invariante 5)
audio.cpp (um "Ollama para áudio": voz, transcrição e clonagem no PC), KittenTTS 2 (voz leve no processador) e
[ACE-Music V1 Flash](https://github.com/ACE-Music/ACE-Music-V1-Flash) (música gerada no PC, Apache-2.0). Nenhum foi
testado em português; a Helena entrou porque o Piper não soou natural, então só valem depois de uma escuta do Fernando.

## MCP do Blender (19/12/2026)
O mascote 3D do kairo foi feito com scripts Python rodando o Blender sem janela (`blender -b -P`). O MCP deixa o
agente trabalhar no Blender aberto: olhar a cena de vários ângulos, mexer, desfazer e renderizar.

Escolhido: **rust-blender-mcp** 0.6.0 (Apache-2.0). 21 ferramentas tipadas (cena, olhar, medir, objeto, modificador,
material, UV, animação, render, arquivo, desfazer); cada mudança é uma transação com um passo de desfazer; o Python roda
em modo protegido por padrão (`--exec guarded`; `off` desliga). Sem telemetria no código; só fala com bibliotecas de
modelos (Poly Haven, Sketchfab, Poly Pizza) quando alguém pede. Alternativas: o
[baku](https://github.com/anomalyco/baku) (Blender sem janela, sem Python arbitrário) como plano B, e o
[mcp-for-blender](https://github.com/ahujasid/mcp-for-blender), o original, mais lento.

Instalar no PC (fora da sandbox, porque grava no Blender e na configuração do Claude Code) e reiniciar o Claude Code:
`npm install -g @el4cteo/rust-blender-mcp@0.6.0 && rust-blender-mcp install && claude mcp add --scope user blender -- rust-blender-mcp && rust-blender-mcp doctor`

Regras de uso no estúdio:
- Nunca salvar por cima de um `.blend`: abrir, mexer e salvar como versão nova (invariante 1).
- Python só no modo protegido (o padrão); nada de `--exec full`.
- Modelo de biblioteca externa só com a licença conferida: Poly Haven é CC0; Sketchfab e Poly Pizza variam por modelo.

Teste em 19/12, grátis, numa cópia do `kairo-padrao-v2.blend` (o original ficou intacto, conferido pelo SHA-256),
com o Blender 5.3.1 sem janela (`session launch headless`):
- `scene` listou as 27 peças, o esqueleto com IK e as 6 ações; `look` mostrou o mascote de frente, de lado, de cima e
  em perspectiva numa folha só.
- Um `set` na posição do controle `Pulso.D` levantou o braço num aceno: o IK dobrou o cotovelo sem deformar o corpo, e
  o `look` pela câmera da cena confirmou. Cada mudança volta com a lista do que mudou na cena.
- `render` no Eevee da cena: 640x810 com fundo transparente, vidro e areia, em 1,1 s.
- `undo` devolveu as medidas exatas do braço; `file save_copy` com `atomic` e `verify` gravou uma versão nova com o
  SHA-256, sem mexer no arquivo aberto.

Conclusão: serve para o mascote do opsonia. O ganho sobre os scripts do kairo é ver e corrigir a cada passo, sem
renderizar para conferir. Para cenas longas e repetíveis (as 15 s do filme), os scripts Python continuam bons; o MCP
entra para modelar, posar e conferir.

## Teste do earshot (19/12/2026)
Versão 1.0.0, instalada numa pasta temporária, fora do repositório: torch só para processador e os extras `listen`
e `measure`. Os dois modelos de escuta (CLAP e AST, abertos, cerca de 1,1 GB) baixam uma vez e depois rodam offline.
Na sandbox do Claude Code, apontar `EARSHOT_HOME`, `HF_HOME` e `XDG_CACHE_HOME` para uma pasta gravável e liberar
`huggingface.co` e `*.hf.co` no download.

Com o "Da nota à lista" (final v1):
- `earshot measure` (sem modelos): -16,3 LUFS, igual ao FFmpeg do `finalizar`.
- `earshot timeline <video> --cues "2,4,6,8,10,12"` (26 s no processador): 120 BPM com pulso claro, as 6 viradas na
  grade de batidas e desvio mediano de 30 ms. Na música bruta de 21 s, que fez o `conferir` antigo errar o
  contratempo, também acertou: 6 de 6 viradas a 40 ms de um ataque. Também apontou que nenhuma virada cai num
  acento forte, que estão nas caixas do contratempo.
- `earshot critique <video>`: compara com 7 filmes de lançamento profissionais. Deu "perto" (18 de 23 métricas na
  faixa) e pediu menos acentos fortes, volume em -14 LUFS, mais grave e um final com mais energia. São escolhas de
  estilo: o alvo de -16 LUFS e o final que se apaga no símbolo são do estúdio, então a crítica é conselho, não regra.

Conclusão: serve como segunda opinião local para o `trilha conferir` e para a crítica do som, e o `make` dá efeitos
sonoros livres para uso comercial (o Fernando rejeitou o som sintetizado do PR #13 por não soar comercial; os efeitos do
earshot ainda não foram ouvidos por ele). O Fernando decidiu em 19/12 que ele entra como segunda opinião do som: `npm run ouvir` (ver AGENTS.md).

## Situação em 19/12
| Item | Situação |
|---|---|
| earshot | Entrou como segunda opinião do som: `npm run ouvir`. |
| video-director | Os testes de QA entraram no `quadros --qa`. |
| rust-blender-mcp | Instalado; primeiro uso de verdade no mascote do opsonia. |
| Elements do Higgsfield | Testado no mascote do opsonia: mantém a identidade; os pés e as cores pedem prompt explícito. |
| product-film-skill | Lida; as quatro lições valem para o mascote. Não se adota o código (Remotion). |
| reelmimic | Depois, quando for a vez de "copiar o estilo de um vídeo de referência". |
| openfilm, Videohub, v2 | Fase 5, ao lado do Open Design e do OpenStudio. |
| explainer-video | Quando houver um explicativo para fazer. |
| claude-motion-design | Nada a adotar: é o mesmo que o nosso animatic. |
| onetake | Só o método (licença não comercial). |
| Áudio local (audio.cpp, KittenTTS 2, ACE-Music) | Espera uma escuta do Fernando em português. |
| blender-ai-mcp-addon | Saiu do ar. |

Próximo passo: o mascote do opsonia, que serve de teste do MCP do Blender e dos elements.
