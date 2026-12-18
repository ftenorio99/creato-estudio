---
name: anuncio-imagem
description: Transforma um pedido ou uma foto de produto em anúncios prontos em vários formatos, gastando o mínimo. Use quando o Fernando pedir anúncio, post, banner ou imagem de produto.
---
# Receita: anúncio em imagem

Objetivo: sair de um pedido ("anúncio do tênis branco para o Instagram") e chegar a imagens finais em 1:1, 4:5, 9:16 e 16:9, com título, registrando cada gasto.

## Passos
1. **Brief e direção de arte.** Criar `projetos/<nome>/brief.md` com produto, público, tom, texto do título e formatos pedidos. Se faltar o título ou o produto, perguntar antes de gastar. Incluir as cinco linhas de `docs/direcao-de-arte.md` (ideia, cor, tipografia, ritmo e o que fica de fora).
2. **Saldo e teto.** Rodar `npm run custos` e `npm run saldo`. Dizer quanto a rodada deve custar.
3. **Conceitos (barato).** `node ferramentas/imagem-gerar.mjs <projeto> --prompt "..." --n 4`. Deixar espaço livre na composição para o título. Mostrar os 4 e pedir a escolha.
4. **Ajustes.** Se o escolhido precisar de mudança, `node ferramentas/imagem-editar.mjs <projeto> <arquivo> --prompt "..."`. Para foto real do produto, pôr a foto em `pecas/` e partir da edição, não da geração.
5. **Recorte (opcional, grátis).** `node ferramentas/recortar-fundo.mjs <projeto> <arquivo>` quando o produto for entrar em outro fundo ou num vídeo.
6. **Formatos (grátis).** `node ferramentas/formatos.mjs <projeto> <arquivo>`. Conferir cada recorte: o produto precisa estar inteiro.
7. **Título (grátis).** Em cada formato, `node ferramentas/titulo.mjs <projeto> <arquivo-do-formato> --texto "..."`. Usar `--faixa` se o fundo atrapalhar a leitura. **Sempre depois dos formatos**: recortar uma imagem já titulada corta o texto.
8. **Crítica.** Olhar cada final em tamanho de celular e responder à lista de crítica de `docs/direcao-de-arte.md`. Corrigir cada "não" antes de entregar.
9. **Entrega.** Copiar os finais para `projetos/<nome>/saida/`, listar os arquivos e informar o gasto da rodada (`npm run custos`).

## Regras
- Nunca apagar nem sobrescrever peças; cada passo cria uma versão nova com o `pai` no `.json` ao lado.
- Imagem final em alta só depois da escolha: `--tarefa imagem_final`.
- Se uma ferramenta responder "Precisa de confirmação", perguntar ao Fernando e só então repetir com `--confirmado`.
- A edição envia a imagem ao provedor (Higgsfield, ou Kie com `--provedor kie`). Não enviar fotos de pessoas ou documentos sem o ok dele.
