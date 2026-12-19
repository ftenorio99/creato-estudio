---
name: explicativo
description: Transforma uma ideia ou um texto num vídeo explicativo curto, só com tipografia e formas animadas, sem gastar créditos. Use quando o Fernando pedir vídeo explicativo, resumo em vídeo, "explica isso em vídeo" ou motion graphics.
---
# Receita: vídeo explicativo

Objetivo: sair de um assunto e chegar a um vídeo de 15 a 60 s, em 16:9, 9:16 ou 1:1, só com texto e formas. Tudo roda no PC e custa US$ 0.

## Passos
1. **Roteiro.** Escrever `projetos/<nome>/roteiro.json` (modelo em `receitas/explicativo/roteiro-exemplo.json`). Uma ideia por cena, de 3 a 8 cenas. Mostrar o roteiro em texto e esperar o ok antes de renderizar.
2. **Montar e renderizar.** `node ferramentas/video-explicativo.mjs <projeto> [--formato 16:9]`. Um vídeo de 20 s leva perto de 1 minuto.
3. **Crítica.** `node ferramentas/quadros.mjs <projeto> <video.mp4> --n <número de cenas>` gera uma folha de quadros; `--qa` roda o controle de qualidade. Olhar e responder à lista de crítica de `docs/direcao-de-arte.md`: nada cortado, texto legível, sem palavra órfã feia. Rodar também `node ferramentas/detectar.mjs <projeto>` e, com a skill instalada, `/impeccable critique` na cena (ver "Impeccable na crítica" no mesmo documento).
4. **Narração e som (opcional).** `node ferramentas/narrar.mjs` com o texto falado, depois `node ferramentas/finalizar.mjs`. Ajustar `segundos` das cenas para o vídeo passar da narração em pelo menos 1 s.
5. **Outros formatos.** Só depois de o primeiro ser aprovado, repetir com `--formato 9:16` ou `1:1`.

## Tipos de cena
| tipo | campos | limite |
|---|---|---|
| `titulo` | `texto`, `apoio` (opcional) | 60 e 110 caracteres |
| `topicos` | `titulo`, `itens` (2 a 5) | 60, e 48 por item |
| `numero` | `valor`, `legenda` | 12 e 110 |
| `frase` | `texto` | 110 |
| `fim` | `texto`, `apoio` (opcional) | 60 e 110; fundo na cor da marca |

Toda cena aceita `segundos` (de 2 a 15). Sem ele: 3,5 s, ou 2,5 s mais 1,3 s por tópico, e 3 s no fim. No topo do roteiro, `cor` e `cor_suave` trocam a cor da marca (padrão: roxo do creato).

## Regras
- Escrever para ser lido em 3 segundos: frases curtas, um número por cena, nada de parágrafo.
- Números e fatos vêm do Fernando ou de fonte conferida. Não inventar dado para preencher cena.
- Para mudar o desenho, editar `modelos-de-cena/explicativo/modelo.html` e conferir de novo os três formatos com o texto mais longo permitido.
- Vale o mesmo do `promo-video` sobre o HyperFrames: `fromTo`, sem `Date.now()`, sem rede, e nada de `events`, `usage`, `memory`, `share` ou `cloud`.
