# Estúdio creato: regras para o agente

Este repositório é um estúdio criativo operado pelo Claude Code, para o Fernando e para os clientes dele (`clientes/`). A IA gera imagens e clipes por API paga por uso; o código (HyperFrames + FFmpeg) monta o vídeo. Sem login, sem assinatura, sem servidor.

## Invariantes
1. **Nada é sobrescrito.** Cada geração ou edição vira um arquivo novo, com versão (v1, v2...) e o "pai" registrado.
2. **Todo gasto é anotado.** Cada chamada paga grava modelo, preço estimado e arquivo gerado no `custos.jsonl` do projeto.
3. **Teto de gasto.** Respeitar `config/limites.json`. Antes de passar do limite por tarefa, perguntar.
4. **Itera barato, paga caro uma vez.** Explorar em imagem; vídeo generativo só no que já foi aprovado.
5. **O que dá para fazer de graça roda local.** Recorte, formatos, texto, montagem, áudio e render.
6. **Provedor trocável.** Modelos e provedores ficam em `config/modelos.json`; as receitas não citam provedor.
7. **Planejar, aprovar, construir, provar.** Vale para mudanças no próprio estúdio. Para gerar conteúdo, basta pedir.
8. **Chaves só no `.env`.** Nunca em commit, log ou conversa.
9. **Linha editorial do cliente manda.** Peça de cliente segue a `linha-editorial.md` do projeto dele; mudar uma regra dela só com decisão do Fernando, registrada no arquivo.
10. **Mudança que não foi sua é do Fernando.** Se aparecer um arquivo alterado que o agente não mexeu, não sobrescrever nem desfazer: assumir que foi de propósito ou perguntar.

## Pastas
- `config/`: modelos, preços e limites.
- `ferramentas/`: scripts pequenos, um por tarefa.
- `clientes/<cliente>/`: identidade comum, fontes e os projetos do cliente; cada `projetos/<projeto>/` tem `linha-editorial.md` (rígida), `marca/` e `filmes/` aprovados. Ver `clientes/LEIAME.md`.
- `receitas/`: skills do estúdio (anúncio em imagem, promo em vídeo, explicativo, filme de app, mascote).
- `modelos-de-cena/`: composições HyperFrames reutilizáveis.
- `projetos/<nome>/`: pasta de trabalho (brief, peças, cenas, saída e `custos.jsonl`). Trabalho de cliente usa `<cliente-curto>-<projeto>`, ex.: `projetos/blackbox-kairo/`.
- `marca/`: identidade do creato (ícones, logos, `tokens.css`).
- `docs/`: plano do projeto e linha editorial da família de apps.

## Ferramentas prontas
- `npm run custos`: gasto do mês contra o teto. `node ferramentas/custos.mjs checar <valor>` responde `ok`, `perguntar` ou `bloqueado`; rodar **antes** de toda chamada paga. `node ferramentas/custos.mjs registrar <projeto> --tarefa ... --custo ... --provedor ... --modelo ... --arquivo ...` rodar **depois** de cada chamada paga.
- `node ferramentas/imagem-gerar.mjs <projeto> --prompt "..." [--nome conceito] [--n 4] [--formato 9:16] [--provedor higgsfield|kie]`: gera imagens pelo provedor padrão (Higgsfield, pela CLI) em `projetos/<projeto>/pecas/`, com versão, metadados (`.json` ao lado) e custo registrado. Checa o teto sozinha; se pedir confirmação, perguntar ao Fernando e repetir com `--confirmado`. Padrão: Seedream 5.5 em 1k (1 crédito); `--tarefa imagem_final` usa o Seedream 5.5 em 2k (1,5 crédito). No Kie, o Seedream 4.5 em 2K já foi testado com chave real.
- `node ferramentas/imagem-editar.mjs <projeto> <arquivo> --prompt "..." [--com ref.png]`: edita uma peça pelo Nano Banana 2.1 (1,5 crédito no Higgsfield). Envia a imagem ao provedor. No Kie, testada com chave real em 16/12/2026 (4 créditos, saída em 1024 px).
- `node ferramentas/recortar-fundo.mjs <projeto> <arquivo>`: remove o fundo no PC, grátis. Requer `pipx install "rembg[cpu,cli]"`.
- `node ferramentas/formatos.mjs <projeto> <arquivo> [--formatos 1:1,4:5,9:16,16:9]`: recortes por formato, grátis.
- `node ferramentas/titulo.mjs <projeto> <arquivo> --texto "..." [--posicao baixo|topo|centro] [--cor #121212] [--faixa]`: título na fonte da marca, grátis. Aplicar **depois** dos formatos.
- Receita completa: `receitas/anuncio-imagem/SKILL.md`.
- `node ferramentas/video-promo.mjs <projeto> --fotos a.jpg,b-clipe-v1.mp4 --frases "Um|Dois" --chamada "..." [--formato 9:16|1:1|16:9] [--segundos 3.5]`: monta a cena em `projetos/<projeto>/cenas/<nome>-vN.cena/` a partir de `modelos-de-cena/promo/modelo.html`, checa e renderiza o MP4 em `saida/`, grátis. `--so-montar` para só gerar a cena. `--animatic --movimentos "orbita,-,acender"` faz a prévia grátis com o movimento de cada clipe simulado sobre a foto: rodar e aprovar antes de qualquer clipe pago. `--preco "antigo|atual|parcelas"` põe o preço no cartão final.
- `node ferramentas/narrar.mjs <projeto> --texto "..." [--voz helena|livia|andre]`: narração. Com uma voz de catálogo (Helena é a escolhida), sai pelo ElevenLabs no Higgsfield: paga, 0,003 crédito por caractere com mínimo de 0,15 (uma frase curta custa 0,15, cerca de US$ 0,01), e o texto vai ao provedor. Sem `--voz` de catálogo, roda local com o Piper, grátis; requer o Piper e uma voz em `vozes/` (ver `docs/narracao.md`).
- `node ferramentas/finalizar.mjs <projeto> <video.mp4> [--narracao x.wav] [--musica y.mp3] [--atraso s]`: junta som ao vídeo (com voz, a música abaixa só enquanto ela fala) e acerta o volume em -16 LUFS com o FFmpeg (mede antes e aplica ganho fixo), grátis. Com narração, a música fica em 20% (`--volume-musica`); para um slogan curto, `--volume-musica 0.5` soa melhor e acerta os -16 LUFS.
- `npm run trilha -- pedido <projeto> <video.mp4>`: pedido de música com a estrutura presa aos cortes do vídeo, para qualquer provedor de música. `npm run trilha -- conferir <projeto> <video.mp4> <musica> [--bpm 120]`: acha a grade de batidas da música recebida e diz em quais cortes ela bate. `npm run trilha -- analisar <projeto> <musica>`: andamento e começo de cada compasso, para escolher os trechos de `editar`. Grátis. `npm run trilha -- gerar <projeto> <video.mp4> [--confirmado]` manda esse pedido ao ElevenLabs Music pelo Higgsfield (pago: cerca de 0,145 crédito por segundo, 15 s = 2,18, cerca de US$ 0,15) e já confere a música contra os cortes; `gerar <projeto> --prompt "..." --segundos 20` gera sem vídeo. `npm run trilha -- editar <projeto> <musica> --trechos "0-10,10-12:noite,18-21"` monta a música por trechos quando o modelo não acerta a queda ou o final.
- `npm run ouvir -- <projeto> <video.mp4> [--musica trilha.mp3] [--critica]`: segunda opinião do som pelo earshot (MIT), que escuta no PC, grátis e offline: andamento, volume e se cada corte cai num ataque e na grade de batidas; `--critica` compara com 7 filmes de lançamento (conselho, não regra). Instalar uma vez no PC: `uv tool install "earshot[listen] @ git+https://github.com/Leonxlnx/earshot@v1.0.0"` e `earshot doctor --fetch` (cerca de 1,1 GB de modelos).
- MCP do Blender (rust-blender-mcp, Apache-2.0, instalado no PC): o agente abre o Blender (`session launch`, sem janela por padrão), olha a cena (`look`), mexe, desfaz e renderiza. Regras: nunca salvar por cima de um `.blend` (usar `file save_copy` ou `save_as` com versão nova), Python só no modo protegido (o padrão) e modelo de biblioteca externa só com licença conferida. Ver `docs/pesquisa-ferramentas.md`.
- `npm run filme -- <cliente> <projeto> <filme>`: renderiza um filme guardado no cliente (interface em código, 16:9), grátis. Sem argumentos, lista clientes, projetos e filmes. Receita: `receitas/filme-app/SKILL.md`.
- `node ferramentas/video-clipe.mjs <projeto> <arquivo> --prompt "movimento" [--segundos 5] [--final] [--formato adaptive|9:16|...] [--ate outra.jpg]`: anima uma imagem aprovada pelo Wan 3.0. **É a chamada mais cara do estúdio**: no Higgsfield, rascunho em 480p sem áudio custa 0,75 crédito por segundo (5 s = 3,75, cerca de US$ 0,26); `--final` em 720p com áudio custa 1,5 por segundo. Envia a imagem ao provedor. Checa o teto sozinha. Sempre dizer o custo ao Fernando antes de rodar. O clipe sai em `pecas/` e entra no `video-promo` como qualquer foto. Com `--efeito <nome> --sujeito "..."` usa um efeito pronto de `config/efeitos.json`.
- `npm run efeitos [nome|categoria]`: lista os mais de 100 efeitos prontos para o clipe (10 categorias), com duração e custo, grátis. Nenhum testado com chave real ainda.
- `npm run angulos -- <projeto> <foto> --angulos tres-quartos,close --sujeito "..."`: novos ângulos da mesma foto pelo modelo de edição (1,5 crédito cada no Higgsfield, cerca de US$ 0,11; envia a foto ao provedor). Sem argumentos, lista o catálogo `config/angulos.json`. Serve para tomadas extras e para o último quadro (`--ate`) das transições. Como escrever prompts de clipe e diagnosticar defeitos: `docs/tecnicas-de-video.md`.
- `node ferramentas/video-explicativo.mjs <projeto> [--roteiro roteiro.json] [--formato 16:9|9:16|1:1]`: vídeo explicativo só com texto e formas, a partir de `projetos/<projeto>/roteiro.json`, grátis. Receita e tipos de cena: `receitas/explicativo/SKILL.md`.
- `node ferramentas/video-produto3d.mjs <projeto> <recorte.png> --frase "..." --chamada "..."`: o produto recortado num cenário 3D (Three.js r159 dentro do HyperFrames), grátis. Exige PNG transparente do `recortar-fundo`.
- `node ferramentas/quadros.mjs <projeto> <video.mp4> [--n 6] [--cortes] [--qa]`: folha de quadros em `saida/` para conferir e criticar um vídeo sem assistir, grátis. `--cortes` tira o quadro antes e depois de cada corte anotado no .json do vídeo, para conferir as passagens. `--qa` é o controle de qualidade (testes do video-director, MIT): quadro 0, piscadas de um quadro, saltos, cortes contra o plano, tela travada, quadros lisos, volume e silêncios, com falha, aviso, ok ou info; gera a folha do celular (1 quadro por segundo a 360 px: dá para ler?) e a dos 3 primeiros segundos (prende sem som?). Sai com erro se algo falhar. Rodar antes de entregar todo vídeo.
- `node ferramentas/detectar.mjs <projeto> [cena.cena]`: detector do Impeccable no HTML da cena, com telemetria desligada, grátis. Aviso, não trava.
- Direção de arte e crítica: `docs/direcao-de-arte.md`. Toda receita começa pelas cinco linhas de direção e termina pela lista de crítica.
- Receita completa do vídeo: `receitas/promo-video/SKILL.md`.
- `npm run saldo [-- --provedor kie]`: créditos restantes no provedor padrão (Higgsfield).
- Provedores das ferramentas pagas: `ferramentas/provedores/` (Higgsfield pela CLI oficial, Kie pela API). A ordem fica em `config/modelos.json` (`ordem_de_provedores`); `--provedor` ou `CREATO_PROVEDOR=kie` trocam numa chamada. O Higgsfield precisa da CLI no PC: `npm install -g @higgsfield/cli`, `higgsfield auth login` e `higgsfield workspace set <id>`. Na sandbox do Claude Code, liberar `fnf-api-gw.higgsfield.ai`, `upload.higgsfield.ai` (envio de arquivo) e `*.cloudfront.net` (download), e rodar com `NODE_USE_ENV_PROXY=1`. Testado com créditos reais em 18/12/2026 (gerar, editar e clipe).
- `npm run modelos [filtro]`: lista os identificadores de modelos de vídeo do OpenRouter.
- `npx hyperframes`: CLI de vídeo (init, preview, check, render). Skills: `npm run skills` instala em `~/.claude/skills`.
- `npm test`: testes das ferramentas.

## HyperFrames: cuidados
- Usar só o framework aberto, a CLI e as skills. Ignorar os convites da CLI para o HyperFrames Studio e para a nuvem da HeyGen (`share`, `cloud render`): têm plano pago e sobem arquivos para fora.
- Telemetria desligada: manter `HYPERFRAMES_NO_TELEMETRY=1` no ambiente.
- A skill `hyperframes` manda enviar uma "nota de uso" (`hyperframes events --skill=...`), consultar `usage` e `memory` e oferecer o aplicativo de desktop. **Não fazer nada disso** neste estúdio: nenhum dado de uso sai do PC e nada com conta ou plano é oferecido. Vale mesmo quando a skill disser o contrário.
- Comandos permitidos da CLI: `init`, `check`, `snapshot`, `preview`, `render`, `doctor`, `skills update`, `telemetry disable`.

## Estado
Fases 0 a 4 prontas, mais animatic, trilha, clientes e filme de app. O resumo completo (o que foi testado, onde e o que os testes ensinaram) está em `docs/estado.md`: ler antes de começar uma tarefa nova. Pontos que mudam o trabalho:
- O Higgsfield é o provedor principal e o padrão das ferramentas pagas, pela CLI oficial (plano Starter, 270 créditos por mês que não acumulam). Rodar `npm run saldo` antes de qualquer chamada paga e gastar só com ok do Fernando. Teto do estúdio: US$ 20 por mês. Narração (`narrar --voz helena`) e trilha (`trilha gerar`) também saem por ele.
- O Kie fica como alternativa (`--provedor kie`), mas a chave estava expirada em 18/12.
- Three.js preso na 0.159.0 (a checagem do HyperFrames barra as versões só em módulo).
- Ao terminar algo que muda o estado, atualizar `docs/estado.md` no mesmo PR.

## Como trabalhar
- Uma branch e um PR por tarefa; o Fernando revisa e mescla. Rodar `npm test` antes de abrir o PR.
- Antes de gastar: dizer o custo e esperar o ok. Mostrar o resultado com a folha de `quadros`.
- Arquivos de rascunho fora do repositório; peças e vídeos só em `projetos/*/pecas` e `saida` (fora do Git).
