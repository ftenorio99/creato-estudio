# opsonia: linha editorial

Regras fixas para toda peça do opsonia. Mudar uma regra é decisão do Fernando, registrada aqui.

## Mensagem
- O que é: a lista de compras com memória. A pessoa importa a nota fiscal da compra e o app guarda quanto cada produto custou, mostra o histórico de cada um e monta a próxima lista com esses preços (ὀψωνία, as compras do mercado).
- Foco: gestão da lista de compras e histórico de preço de cada produto. Não é um pesquisador ou comparador de preços: a loja aparece como parte do histórico, não como busca de oferta. Decidido pelo Fernando em 18/12/2026 (substituiu "um caderno de contas no celular").
- Promessa: "Lembre quanto custa sua lista." É o slogan de fechamento; não inventar outro (escolhido pelo Fernando em 18/12/2026; substituiu "Da nota fiscal ao preço certo.").
- Provas que podem aparecer: importar a nota em PDF ou foto, a prévia com loja, data, itens e total, o painel do mês (gasto, variação, inflação pessoal, gráfico por mês), a alta de preço com selo e percentual, o histórico de um produto com menor, maior e preço por loja, e a lista de compras com preço de referência, itens marcados e total estimado.
- Nunca mostrar o que o opsonia não faz: editar a nota na prévia, editar ou excluir uma nota salva, alertas de oportunidade, recompra ou substituto, resumo semanal, notificação no celular, comparação com marketplaces, impostos da nota, modo claro, entrada com Google.
- O nome é sempre "opsonia". "NoteWise" não aparece em nenhuma peça.
- Sem discurso de inteligência artificial: a extração aparece como algo que simplesmente acontece ("Lendo a nota..."), sem "IA", "mágica" ou "inteligente".

## Voz das legendas
- Português, até 5 palavras, em duas linhas, terminando em ponto ("Fotografe a nota.").
- Prática e calma: ajuda a economizar sem ansiedade. Sem exclamação, sem alarme, sem métricas heroicas.
- Valores em reais, no formato brasileiro (R$ 12,49), sempre na fonte mono.
- Índice em mono acima da legenda: "01 / 05 · IMPORTAR".
- Uma palavra por legenda pode ir na cor de marca.

## Visual
- Tema escuro do app: fundo #0f1215, cartões #171b1f, popover #1b2025, campos #20252a, texto #f3f5f8, secundário #989fa7, fios #292e34.
- Azul de ação #4dacf6 só no que é ação ou dado confiável: botão de importar, aba ativa, linha do gráfico, item marcado. Um destaque por tela.
- Alta de preço em vermelho #f14445 e economia em verde #54bf5c, sempre com ícone (seta) e percentual, nunca só a cor.
- Archivo para texto (800 nos títulos e no nome do final), JetBrains Mono para valores, datas, percentuais e rótulos em caixa alta.
- O celular aparece em pé (o app é feito para uma mão, no corredor do mercado), com moldura simples; cartões com cantos de 8 px, fios de 1 px, sem sombra, sem degradê, sem vidro fosco.
- O azul da marca (#7da7ee e #d6e6fb no escuro) aparece só no final, no símbolo e no slogan.
- Dados de exemplo plausíveis (loja de bairro, itens de mercado, preços de 2026); nunca dados reais do Fernando.

## Movimento e som
- Movimentos do próprio app: rolagem vertical, a nota entrando, linhas da prévia aparecendo uma a uma, caixa sendo marcada, número contando.
- Entradas curtas (0,3 a 0,6 s, power3.out); nada piscando ou girando sem motivo. Movimento ligado a estado, como no app.
- Uma virada a cada 2 s, na batida (120 BPM).
- Final: a alça da cesta se desenha, a borda assenta e as três ripas caem uma a uma; depois o nome e o slogan.
- Trilha: eletrônica leve com percussão marcada (caixa seca, clap ou shaker), sensação de supermercado bem organizado; impacto no símbolo.

## Mascote
Decisão do Fernando em 19/12/2026: o opsonia tem um mascote, a cesta do símbolo com rosto, braços e pés. Desenho, expressões e poses em `marca/mascote/` (`mascote.js` e a folha de modelo v2, aprovada).
- O corpo é o símbolo escuro (alça e borda #d6e6fb, ripas #7da7ee), com a ripa do meio alargada para o rosto caber: 56 de largura e vãos de 8, contra 40 e 16 no símbolo. O contorno de fora da cesta não muda.
- O rosto mora na ripa do meio, no azul-marinho #17234e; nunca atravessa um vão entre ripas. No perfil, passa para a ripa de fora.
- Por ser o símbolo, o mascote leva o azul da marca para fora do final: é a única exceção à regra do azul só no final.
- No 3D (`marca/mascote/PADRAO-3D.md`), a borda e a alça têm a espessura da parede da cesta e a borda fica rente às ripas, como numa cesta de verdade (decisão do Fernando em 19/12/2026).
- No final, quando o mascote vira o símbolo, as ripas voltam às medidas oficiais antes do desenho do logo; o símbolo do fim é sempre o oficial.
