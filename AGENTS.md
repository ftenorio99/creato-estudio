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

## Pastas
- `config/`: modelos, preços e limites.
- `ferramentas/`: scripts pequenos, um por tarefa.
- `receitas/`: skills do estúdio (anúncio em imagem, promo em vídeo, explicativo).
- `modelos-de-cena/`: composições HyperFrames reutilizáveis.
- `projetos/<nome>/`: brief, peças, cenas, saída e `custos.jsonl`.
- `marca/`: identidade do creato (ícones, logos, `tokens.css`).
- `docs/`: plano do projeto e linha editorial da família de apps.

## Ferramentas prontas
- `npm run custos`: gasto do mês contra o teto. `node ferramentas/custos.mjs checar <valor>` responde `ok`, `perguntar` ou `bloqueado`; rodar **antes** de toda chamada paga. `node ferramentas/custos.mjs registrar <projeto> --tarefa ... --custo ... --provedor ... --modelo ... --arquivo ...` rodar **depois** de cada chamada paga.
- `node ferramentas/imagem-gerar.mjs <projeto> --prompt "..." [--nome conceito] [--n 4] [--formato 9:16]`: gera imagens pelo Kie em `projetos/<projeto>/pecas/`, com versão, metadados (`.json` ao lado) e custo registrado. Checa o teto sozinha; se pedir confirmação, perguntar ao Fernando e repetir com `--confirmado`. Padrão: Seedream 5.5 em 1K (rascunho barato); `--tarefa imagem_final` usa o Seedream 4.5 em 2K, já testado com chave real.
- `npm run saldo`: créditos restantes no Kie.
- `npm run modelos [filtro]`: lista os identificadores de modelos de vídeo do OpenRouter.
- `npx hyperframes`: CLI de vídeo (init, preview, check, render). Skills: `npm run skills` instala em `~/.claude/skills`.
- `npm test`: testes das ferramentas.

## HyperFrames: cuidados
- Usar só o framework aberto, a CLI e as skills. Ignorar os convites da CLI para o HyperFrames Studio e para a nuvem da HeyGen (`share`, `cloud render`): têm plano pago e sobem arquivos para fora.
- Telemetria desligada: manter `HYPERFRAMES_NO_TELEMETRY=1` no ambiente.

## Estado
Fase 0 concluída. Fase 1 (motor de imagem) em andamento: provedor escolhido = **Kie**; adaptador e `imagem-gerar` escritos e testados só com respostas simuladas. Falta: primeiro teste real com a chave do Kie, conferir preços no painel, e as ferramentas `imagem-editar`, `recortar-fundo`, `formatos` e `titulo`. Ver `docs/plano.md`.
