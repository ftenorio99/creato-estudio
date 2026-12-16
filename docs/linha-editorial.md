# Linha editorial visual da família de apps (rascunho v3, paleta pastel)

Base: os sistemas do **opsonia** (o seu preferido) e do **kairo**, lidos em `opsonia/docs/design.md` e `kairo/docs/design.md`. Ideia: **um visual só para todos os apps; muda apenas a cor de marca.**

## 1. O que opsonia e kairo têm em comum (vira a regra da família)
- **Tinta sobre fundo neutro.** Quase tudo é neutro; a cor de marca aparece pouco e por isso chama a atenção.
- **Estrutura por fios de 1 px e troca de fundo**, nunca por sombra. Sem gradiente, sem vidro fosco, sem texto em degradê.
- **Números como dados:** valores, horários e datas em **fonte mono** (JetBrains Mono), alinhados como numa tabela.
- **Rótulos curtos em mono, caixa alta e espaçados** (o rótulo de "corredor" do opsonia).
- **Denso, mas organizado:** espaçamento em base 4 px, cada elemento com um motivo.
- **A cor nunca fala sozinha:** erro, alta ou atraso vêm sempre com texto ou ícone.
- **Contraste mínimo de 4,5:1** em todo texto, conferido por teste (o kairo já faz isso).

## 2. Onde os dois divergem (decisões)
| | opsonia | kairo | Proposta da família |
|---|---|---|---|
| Tema | Só escuro | Claro + escuro, segue o sistema | **Claro + escuro**, seguindo o sistema. O opsonia pode continuar abrindo no escuro por padrão |
| Cantos | Arredondados de 4 a 12 px | Retos, zero | **Decidido: 4 px** em tudo (botões, campos, cards, ícone do app proporcional) |
| Fonte do texto | system-ui | Archivo | **Archivo** em todos: tem personalidade e não é uma das fontes "de IA" que o Impeccable aponta |
| Fundo escuro | Azulado (oklch 0.18, matiz 250) | Neutro quente #121212 | **Neutro #121212**, para a cor de marca ser a única coisa que muda |

## 3. Tokens comuns (iguais em todos os apps)
Os neutros do kairo, que já passam no teste de contraste:

| Token | Claro | Escuro |
|---|---|---|
| `--background` | #ffffff | #121212 |
| `--card` | #ffffff | #1d1d1c |
| `--muted` | #f4f4f1 | #2b2b29 |
| `--accent` (faixas, hover) | #e6e6e1 | #2b2b29 |
| `--foreground` | #121212 | #f2f2ee |
| `--muted-foreground` | #6a6a64 | #b9b9b2 |
| `--border` | #c9c9c2 | #3d3d3a |
| `--rule` (fios fortes) | #121212 | #f2f2ee |
| `--warning` | #b45309 | #f5a524 |

## 4. A única coisa que muda: a cor do app, em três tons
Depois da v1 ("muito simples"), a direção virou **moderna, minimalista e em tons leves/pastel**. Cada app tem três tons do mesmo matiz:

| App | `--brand-soft` (pastel) | `--brand-mid` (médio) | `--brand` (profundo) |
|---|---|---|---|
| kairo | #FBDDE2 | #F08A9F | #9F1239 |
| kineo | #D3F2DF | #6FCF97 | #166534 |
| ankyra | #F7E7C6 | #E0B05A | #854D0E |
| opsonia | #D6E6FB | #7DA7EE | #1E40AF |
| creato | #E6DDFB | #A98BF0 | #5B21B6 |

**Como cada tom é usado**
- **Pastel (`--brand-soft`):** superfícies leves. Fundo do ícone, item ativo da navegação, etiquetas, destaque de linha. Nunca é cor de texto.
- **Médio (`--brand-mid`):** forma do símbolo, gráficos e ilustrações. No tema escuro vira a cor de ação, com texto #121212 em cima (6,8 a 9,9:1).
- **Profundo (`--brand`):** texto da marca, links e botão principal no tema claro, com texto branco (6,9 a 9,0:1). Sobre o pastel dá 5,6 a 6,9:1.

**Contraste conferido:** todos os pares de texto passam de 4,5:1 com folga. O tom médio não pode ser usado como texto sobre fundo claro.

A marca continua aparecendo pouco: ícone, ação principal ou item ativo, barra do navegador/PWA e gráficos principais. O resto da interface segue neutro (seção 3).

## 5. Ícones e logotipos
- **Logotipo:** o nome em caixa baixa, Archivo 800, tracking -0,025em. Sobre o pastel, em `--brand`; sobre branco, em #121212; sobre escuro, em #F2F2EE.
- **Ícone (v3, mescla A, escolhida em 16/12):** cantos contínuos (squircle), fundo pastel com luz suave no topo, símbolo em camadas de tom com sombra curta. É o único lugar da marca com degradê; nas telas continua sem degradê nem sombra.
- **Símbolo (decidido: pelo significado do nome):**
  - kairo: ampulheta (o tempo escorrendo até o momento certo). Escolhida por você em 16/12.
  - kineo: halter de academia inclinado (treino em movimento). Escolhido por você em 16/12.
  - ankyra: colunas crescendo sobre uma base firme (investimento seguro e sólido). Escolhido por você em 16/12.
  - opsonia: cesta de feira em ripas.
  - creato: faísca de quatro pontas.
- **Arquivos:** `marcas/final/` (SVGs, folha PNG e `gerar.py`, que redesenha tudo a partir da paleta).

## 6. Próximos passos
1. Você aprova ou ajusta os símbolos da v2.4.
2. Exporto o pacote final de cada app: SVG, PNGs (16 a 512), favicon e ícone PWA.
3. Escrevo um `design-familia.md` comum e, se você quiser, abro em cada repositório uma issue (pela sua fábrica) para aplicar os tokens.
