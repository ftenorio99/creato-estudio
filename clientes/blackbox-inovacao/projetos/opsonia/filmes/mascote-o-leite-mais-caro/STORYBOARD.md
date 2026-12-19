# opsonia · mascote · O leite mais caro

Filme curto do mascote 3D (`marca/mascote/PADRAO-3D.md`, modelo v5), 16:9, 14 s, 120 BPM (compasso = 2 s), sem narração. Receita `mascote`; a `linha-editorial.md` manda.

**Ideia:** o mascote quer pegar o leite de sempre, mas o preço subiu; então ele lembra quanto o leite já custou e põe na lista com o preço certo, sem susto.
**Mundo:** um corredor de mercado reduzido ao mínimo, no tema escuro do app (fundo #0f1215, prateleira em fios de 1 px #292e34, produtos em #f3f5f8 e #989fa7). O mascote leva o azul da marca; o azul de ação #4dacf6 só na linha do gráfico e na caixa da lista; o vermelho #f14445 só no selo da alta. A luz é fixa e calma; o vermelho é o único momento quente.
**Motivo:** o leite. Entra na mão, sobe a etiqueta, vira linha da lista e some dentro da cesta.
**Arco do mascote:** contente (andando) → curioso (pega o leite) → preocupado (a alta) → pensa (olha para dentro de si) → calmo e contente (entendeu e anotou).

**Ajuste da ideia aprovada:** o mascote não troca o leite por outro mais barato. A linha editorial proíbe mostrar recompra ou substituto e o opsonia não compara ofertas; o que ele faz é lembrar o histórico do produto e seguir com o preço certo na lista.

**Dados de exemplo** (os mesmos do filme "Da nota à lista"): Leite integral 1 L, R$ 5,18 → R$ 5,49, selo ▲ 6%. Histórico: menor R$ 4,89 (ago), maior R$ 5,49 (dez). Lista "Compras da semana": "Leite integral 1 L ×6 · REF. R$ 5,49/L · R$ 32,94"; total estimado R$ 85,62.

**Texto:** sem legendas (os números do app contam a história) e o slogan no final. Se você preferir as legendas com índice, como nos outros filmes, entram até 5 palavras por plano.

## Planos
Um plano contínuo com a câmera acompanhando o mascote da esquerda para a direita (direção de tela constante), e o final.

```
A  0,0–2,0  [entrada: quadro 0 já com o mascote andando, meio corpo para dentro da tela]
   corredor; o mascote anda para a direita, contente, e para diante do leite · câmera acompanha e assenta
   leituras: 0,0–1,0  quem é: a cesta andando, com rosto
             1,0–2,0  para onde vai: ele olha para o leite (os olhos chegam antes do corpo)

B  2,0–4,0  [continua]
   ACONTECIMENTO: ele estica o braço e pega o leite (antecipação: recua antes de esticar); traz para perto do rosto, curioso
   sobre o leite sobe a etiqueta do app: "R$ 5,18" conta até "R$ 5,49" e o selo vermelho "▲ 6%" acende em 3,5
   leituras: 2,0–3,0  ele pegou o leite
             3,0–4,0  o preço subiu (o olho vai do rosto para a etiqueta, que se move primeiro)

C  4,0–6,0  REAÇÃO: aperta os olhos (antecipação), fica preocupado; a alça cai e balança por último; o corpo comprime de leve
   gota de suor desenhada sai da alça · câmera aproxima devagar (plano médio, mascote em mais de um terço da altura)
   leitura: 4,0–6,0  ele sentiu o aumento (pausa: nada mais se move além dele)

D  6,0–8,0  PENSA: o mascote olha para dentro da cesta; de dentro dela sobe o cartão do histórico do produto
   "LEITE INTEGRAL 1 L": a linha azul do gráfico se desenha mês a mês (ago → dez); "MENOR R$ 4,89 · MAIOR R$ 5,49"
   leituras: 6,0–7,0  ele lembrou (o cartão sai de dentro dele: a memória é a cesta)
             7,0–8,0  o preço já subiu antes, aos poucos (o gráfico)

E  8,0–10,0  ENTENDE: as sobrancelhas sobem, a boca abre um sorriso calmo (passa do ponto e assenta); a alça volta
   ele solta o leite dentro da cesta; ao cair, a linha "Leite integral 1 L ×6 · R$ 32,94" entra no cartão da lista,
   a caixa fica azul, e o total estimado conta até "R$ 85,62"
   leituras: 8,0–9,0  ele está tranquilo
             9,0–10,0 o leite está na lista, com o preço certo (o total)

F  10,0–14,0  [saída: o mascote dá um pulinho contente e sai pela direita; o corredor esvazia]
   FINAL da linha editorial: a alça se desenha (10,5–10,75), a borda assenta (10,75–11,0), as três ripas caem uma a uma
   (11,0 · 11,125 · 11,25, impacto em 11,25); "opsonia" e "Lembre quanto custa sua lista." de 11,0 a 14,0
   leitura: 11,0–14,0  o slogan (3,2 s de leitura, 3,0 no ar + assentamento)
```

**Para o `filme.json`:** `duracao: 14`, `cortes: [10]`, `fim: 10`. Viradas do mascote em 2, 4, 6 e 8 (na batida).

## Como fazer
- O mascote, o corredor e o leite em 3D no Blender (Eevee, 30 qps, fundo #0f1215), a partir de uma cópia de `opsonia-mascote-v5.blend` por filme. Modelo novo: a caixa de leite e a prateleira (formas simples, sem marca).
- A etiqueta, o selo, o cartão do histórico e a lista em HTML, com o mesmo desenho do app de "Da nota à lista", por cima do vídeo do Blender; o final (símbolo, nome, slogan) igual ao dos outros filmes. Render com `npm run filme`.
- Antes de animar: as poses-chave dos planos B, C, D e E paradas, renderizadas como fotos, para você aprovar.
- Grátis. Trilha opcional e paga.
