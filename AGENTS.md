# Estúdio creato: regras para o agente

Este repositório é um estúdio criativo de uso pessoal, operado pelo Claude Code. A IA gera imagens e clipes por API paga por uso; o código (HyperFrames + FFmpeg) monta o vídeo. Sem login, sem assinatura, sem servidor.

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
- `receitas/`: skills do estúdio (anúncio em imagem, promo em vídeo, explicativo, filme de app).
- `modelos-de-cena/`: composições HyperFrames reutilizáveis.
- `projetos/<nome>/`: pasta de trabalho (brief, peças, cenas, saída e `custos.jsonl`). Trabalho de cliente usa `<cliente-curto>-<projeto>`, ex.: `projetos/blackbox-kairo/`.
- `marca/`: identidade do creato (ícones, logos, `tokens.css`).
- `docs/`: plano do projeto e linha editorial da família de apps.

## Ferramentas prontas
- `npm run custos`: gasto do mês contra o teto. `node ferramentas/custos.mjs checar <valor>` responde `ok`, `perguntar` ou `bloqueado`; rodar **antes** de toda chamada paga. `node ferramentas/custos.mjs registrar <projeto> --tarefa ... --custo ... --provedor ... --modelo ... --arquivo ...` rodar **depois** de cada chamada paga.
- `node ferramentas/imagem-gerar.mjs <projeto> --prompt "..." [--nome conceito] [--n 4] [--formato 9:16]`: gera imagens pelo Kie em `projetos/<projeto>/pecas/`, com versão, metadados (`.json` ao lado) e custo registrado. Checa o teto sozinha; se pedir confirmação, perguntar ao Fernando e repetir com `--confirmado`. Padrão: Seedream 5.5 em 1K (rascunho barato); `--tarefa imagem_final` usa o Seedream 4.5 em 2K, já testado com chave real.
- `node ferramentas/imagem-editar.mjs <projeto> <arquivo> --prompt "..." [--com ref.png]`: edita uma peça pelo Kie (Nano Banana 2.1). Envia a imagem ao Kie. Testada com chave real em 16/12/2026 (4 créditos, saída em 1024 px).
- `node ferramentas/recortar-fundo.mjs <projeto> <arquivo>`: remove o fundo no PC, grátis. Requer `pipx install "rembg[cpu,cli]"`.
- `node ferramentas/formatos.mjs <projeto> <arquivo> [--formatos 1:1,4:5,9:16,16:9]`: recortes por formato, grátis.
- `node ferramentas/titulo.mjs <projeto> <arquivo> --texto "..." [--posicao baixo|topo|centro] [--cor #121212] [--faixa]`: título na fonte da marca, grátis. Aplicar **depois** dos formatos.
- Receita completa: `receitas/anuncio-imagem/SKILL.md`.
- `node ferramentas/video-promo.mjs <projeto> --fotos a.jpg,b-clipe-v1.mp4 --frases "Um|Dois" --chamada "..." [--formato 9:16|1:1|16:9] [--segundos 3.5]`: monta a cena em `projetos/<projeto>/cenas/<nome>-vN.cena/` a partir de `modelos-de-cena/promo/modelo.html`, checa e renderiza o MP4 em `saida/`, grátis. `--so-montar` para só gerar a cena. `--animatic --movimentos "orbita,-,acender"` faz a prévia grátis com o movimento de cada clipe simulado sobre a foto: rodar e aprovar antes de qualquer clipe pago. `--preco "antigo|atual|parcelas"` põe o preço no cartão final.
- `node ferramentas/narrar.mjs <projeto> --texto "..."`: narração local com o Piper, grátis. Requer o Piper e uma voz em `vozes/` (ver `docs/narracao.md`).
- `node ferramentas/finalizar.mjs <projeto> <video.mp4> [--narracao x.wav] [--musica y.mp3]`: junta som ao vídeo e acerta o volume em -16 LUFS com o FFmpeg (mede antes e aplica ganho fixo), grátis.
- `npm run trilha -- pedido <projeto> <video.mp4>`: pedido de música com a estrutura presa aos cortes do vídeo, para qualquer provedor de música. `npm run trilha -- conferir <projeto> <video.mp4> <musica>`: diz em quais cortes a música recebida bate. Grátis; a geração da música é paga e fica fora do script. `npm run trilha -- editar <projeto> <musica> --trechos "0-10,10-12:noite,18-21"` monta a música por trechos quando o modelo não acerta a queda ou o final.
- `npm run filme -- <cliente> <projeto> <filme>`: renderiza um filme guardado no cliente (interface em código, 16:9), grátis. Sem argumentos, lista clientes, projetos e filmes. Receita: `receitas/filme-app/SKILL.md`.
- `node ferramentas/video-clipe.mjs <projeto> <arquivo> --prompt "movimento" [--segundos 5] [--final] [--formato adaptive|9:16|...] [--ate outra.jpg]`: anima uma imagem aprovada pelo Kie (Wan 3.0). **É a chamada mais cara do estúdio**: rascunho em 480P sem áudio custa 8 créditos por segundo (US$ 0,04); `--final` em 720P com áudio custa 16 (US$ 0,08). Envia a imagem ao Kie. Checa o teto sozinha. Sempre dizer o custo ao Fernando antes de rodar. O clipe sai em `pecas/` e entra no `video-promo` como qualquer foto. Com `--efeito <nome> --sujeito "..."` usa um efeito pronto de `config/efeitos.json`.
- `npm run efeitos [nome|categoria]`: lista os mais de 100 efeitos prontos para o clipe (10 categorias), com duração e custo, grátis. Nenhum testado com chave real ainda.
- `npm run angulos -- <projeto> <foto> --angulos tres-quartos,close --sujeito "..."`: novos ângulos da mesma foto pelo modelo de edição (cerca de US$ 0,02 cada; envia a foto ao Kie). Sem argumentos, lista o catálogo `config/angulos.json`. Serve para tomadas extras e para o último quadro (`--ate`) das transições. Como escrever prompts de clipe e diagnosticar defeitos: `docs/tecnicas-de-video.md`.
- `node ferramentas/video-explicativo.mjs <projeto> [--roteiro roteiro.json] [--formato 16:9|9:16|1:1]`: vídeo explicativo só com texto e formas, a partir de `projetos/<projeto>/roteiro.json`, grátis. Receita e tipos de cena: `receitas/explicativo/SKILL.md`.
- `node ferramentas/video-produto3d.mjs <projeto> <recorte.png> --frase "..." --chamada "..."`: o produto recortado num cenário 3D (Three.js r159 dentro do HyperFrames), grátis. Exige PNG transparente do `recortar-fundo`.
- `node ferramentas/quadros.mjs <projeto> <video.mp4> [--n 6]`: folha de quadros em `saida/` para conferir e criticar um vídeo sem assistir, grátis.
- `node ferramentas/detectar.mjs <projeto> [cena.cena]`: detector do Impeccable no HTML da cena, com telemetria desligada, grátis. Aviso, não trava.
- Direção de arte e crítica: `docs/direcao-de-arte.md`. Toda receita começa pelas cinco linhas de direção e termina pela lista de crítica.
- Receita completa do vídeo: `receitas/promo-video/SKILL.md`.
- `npm run saldo`: créditos restantes no Kie.
- `npm run modelos [filtro]`: lista os identificadores de modelos de vídeo do OpenRouter.
- `npx hyperframes`: CLI de vídeo (init, preview, check, render). Skills: `npm run skills` instala em `~/.claude/skills`.
- `npm test`: testes das ferramentas.

## HyperFrames: cuidados
- Usar só o framework aberto, a CLI e as skills. Ignorar os convites da CLI para o HyperFrames Studio e para a nuvem da HeyGen (`share`, `cloud render`): têm plano pago e sobem arquivos para fora.
- Telemetria desligada: manter `HYPERFRAMES_NO_TELEMETRY=1` no ambiente.
- A skill `hyperframes` manda enviar uma "nota de uso" (`hyperframes events --skill=...`), consultar `usage` e `memory` e oferecer o aplicativo de desktop. **Não fazer nada disso** neste estúdio: nenhum dado de uso sai do PC e nada com conta ou plano é oferecido. Vale mesmo quando a skill disser o contrário.
- Comandos permitidos da CLI: `init`, `check`, `snapshot`, `preview`, `render`, `doctor`, `skills update`, `telemetry disable`.

## Estado
Fases 0 a 4 escritas. Testado com chave real: `imagem-gerar` (Seedream 4.5), `imagem-editar` (Nano Banana 2.1), `video-clipe` em rascunho (Wan 3.0, 5 s em 640×640 por exatos 40 créditos, em 17/12/2026) e `saldo`. Testado sem custo: `formatos`, `titulo`, `recortar-fundo`, `video-promo` (no PC do Fernando em 9:16; na nuvem também em 1:1, 16:9 e com clipe), `video-explicativo` (no PC do Fernando em 16:9; na nuvem também em 9:16), `narrar` (só na nuvem, Piper 1.9.2 com voz antiga) e `finalizar` (só na nuvem). Ainda sem teste real: `video-clipe --final` (720P) e o Seedream 5.5 como padrão de rascunho. Observado no clipe: o modelo pode inventar detalhes (areia sobre o tênis); pedir no prompt que o produto permaneça idêntico. Acrescentados depois: `video-produto3d` e `quadros` (testados só na nuvem, em 9:16 e 16:9) e as etapas de direção de arte e crítica nas receitas. O Three.js fica preso na versão 0.159.0: é a última com o pacote clássico que a checagem do HyperFrames aceita; versões novas, só em módulo, são barradas pela regra `requestanimationframe_in_composition`. O Impeccable 4.13.16 entra na crítica: `detectar` (testado na nuvem nas três cenas modelo) e `/impeccable critique` pela skill do Fernando (não testado por mim). Próxima: fase 5 (painel visual; avaliar o Open Design antes de adaptar a interface do OpenStudio). Ver `docs/plano.md`.
