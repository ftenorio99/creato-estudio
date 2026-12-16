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

## Estado
Fase 0 (fundação) iniciada: estrutura, regras e configuração. Nenhuma ferramenta implementada ainda. Ver `docs/plano.md`.
