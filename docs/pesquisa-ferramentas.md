# Pesquisa: projetos parecidos, skills, MCPs e ferramentas

Feita em 19/12/2026 no kb-vault do Fernando (13 buscas, cerca de 60 notas, as principais lidas inteiras). Estrelas e
situação são da data em que cada repositório foi catalogado (setembro a dezembro de 2026): conferir o repositório antes
de adotar. Só o earshot foi instalado e testado (ver abaixo).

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
- Rieranthony/product-film-skill (MIT): filme de produto com os componentes e a marca reais (`BRAND.md`, beat sheet),
  com animação de mascote. Referência para o mascote do opsonia.
- howseen-ai/claude-motion-design (MIT): mapa de batidas, 4 quadros aprovados antes do render completo, varredura de
  "pulos". Parecido com o nosso animatic.
- [doorlessai/explainer-video](https://github.com/doorlessai/explainer-video) (MIT): mais de 100 estilos de
  explicativo em Three.js e Canvas, sem custo de IA. Pode enriquecer a receita `explicativo`.
- [feitangyuan/onetake](https://github.com/feitangyuan/onetake): verificador automático de continuidade entre as
  cenas. **Licença não comercial**: aprender o método, não usar o código em trabalho de cliente.

## MCPs
- [earshot](https://github.com/Leonxlnx/earshot) (MIT): "ouvidos" para o agente, por CLI ou MCP, no processador.
  Testado; ver abaixo.
- MCP do Blender: [blender-ai-mcp-addon](https://github.com/LiCinCan/blender-ai-mcp-addon) (MIT) e
  [rust-blender-mcp](https://github.com/EL4CTEO/rust-blender-mcp) (Apache-2.0). O mascote do kairo foi feito em
  Blender, então entram no plano do mascote do opsonia.
- O conector do Higgsfield já tem "elements" (personagens de referência), úteis para manter o mascote igual entre
  gerações.

## Áudio local e grátis (invariante 5)
audio.cpp (um "Ollama para áudio": voz, transcrição e clonagem no PC), KittenTTS 2 (voz leve no processador) e
[ACE-Music V1 Flash](https://github.com/ACE-Music/ACE-Music-V1-Flash) (música gerada no PC, Apache-2.0). Nenhum foi
testado em português; a Helena entrou porque o Piper não soou natural, então só valem depois de uma escuta do Fernando.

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
earshot ainda não foram ouvidos por ele). Falta decidir se entra no estúdio. Se entrar, instalar no PC com
`uv tool install "earshot[listen,mcp] @ git+https://github.com/Leonxlnx/earshot@v1.0.0"` (ou pipx).

## Sugestão de ordem
1. earshot como segunda opinião do som (testado; falta a decisão de adotar).
2. QA do video-director dentro do `quadros` (código pequeno e grátis).
3. Mascote do opsonia com o MCP do Blender e os elements do Higgsfield na mesa.
4. reelmimic quando for a vez de "copiar o estilo de um vídeo de referência".
5. Fase 5: openfilm, Videohub e v2 ao lado do Open Design e do OpenStudio.
