# opsonia · Para onde foi o dinheiro?

Tratamento do filme de 20 s, 16:9, sem narração. Estilo de referência: Dark Tech Keynote (Lemo-Opuscar), adaptado a este filme. A `linha-editorial.md` do opsonia manda em cores, fontes, slogan, voz das legendas e no que o app faz; onde o estilo e a linha discordam, vale a linha (tabela no fim). Render no creato, com HyperFrames, pela receita `filme-app`.

Storyboard: `storyboard.jpg` (fonte em HTML na pasta de trabalho, `projetos/blackbox-opsonia/para-onde-foi-o-dinheiro/`, fora do Git).

## O que o filme pode mostrar
"Para onde foi o dinheiro" pede um gasto por categoria, mas o opsonia **não tem** esse quadro: o painel traz o gasto do mês, a variação, a inflação pessoal, o gráfico por mês, até 5 altas de preço e as 5 notas recentes, e a categoria por palavras-chave ainda erra (PRD, "Importação" e "Painel"). Então o filme responde à pergunta com o caminho que o app faz de verdade: **total do mês → notas → itens → altas de preço → lista com preço de referência**. Nenhum anel de categorias, nenhum ranking de lojas.

## 1. Três estruturas candidatas
1. **O número primeiro (escolhida).** Um valor grande demais abre o filme sozinho e se desmonta: vira notas, uma nota vira itens, três itens acendem como altas. O que sobra é a lista. A pergunta é respondida descendo de escala, como quem abre uma gaveta dentro da outra.
2. **Lado a lado.** O mesmo carrinho em novembro e em dezembro, em tela dividida; os itens iguais passam de uma metade à outra e a diferença se acumula num contador. Bom para "inflação pessoal", mas força uma comparação que o app só mostra como percentual, e dois quadros em 20 s deixam tudo pequeno.
3. **Escada de zoom.** Um centavo → um item → uma nota → o mês → o ano, um fato por degrau. Vai na direção oposta (sobe de escala) e termina num número que assusta, o contrário da voz calma da marca.

**Por que a 1:** abre com o gancho mais forte em 0 s (o número), cada corte é um elemento da interface se abrindo no seguinte (a gramática de transição do estilo) e termina com uma rima: o número do passado (R$ 1.098,20) contra o número do futuro (total estimado R$ 114,32), no mesmo enquadramento.

## 2. Logline e arco
**Logline:** o gasto de dezembro se desmonta na tela, nota por nota e item por item, até mostrar onde o mês pesou; o que sobra é uma lista que já sabe quanto custa.

- **Começo (0–8 s):** o número sozinho; ele cai no painel do celular; o gasto se esvazia em cinco notas, que somam o mês no palco.
- **Virada (8–12 s):** a nota se abre; a luz acende os itens; o som some e os itens sem alta saem. Ficam três, em vermelho. O dinheiro foi para **as mesmas coisas, mais caras**.
- **Fim (12–20 s):** o painel se desmonta e os itens viram a lista no celular, no enquadramento do começo; a cesta se monta e o slogan fecha.

## 3. Referências (só gramática)
- **Filmes de lançamento de ferramentas de software com fundo escuro e um acento só.** Aprender: movimento preso à grade, fios de 1 px, cada corte sendo a interface se abrindo, uma ideia por tela. Não tirar: interface, fontes, cores, música ou plano de ninguém.
- **Apresentações de cartão de crédito que mostram "para onde vai o seu dinheiro".** Aprender: o valor como protagonista e a descida do total ao detalhe. Não tirar: o anel de categorias por cor (o opsonia não faz) nem qualquer tom de alarme.

## 4. Lista de planos

| # | Tempo | Enquadramento | Câmera | O que acontece | Por quê |
|---|---|---|---|---|---|
| 1 | 0,0–2,0 | Detalhe, frontal | Travada | "R$ 1.098,20" sai do ruído de dígitos e trava um dígito por semicolcheia; rótulo mono "GASTO DO MÊS · DEZEMBRO". Sem legenda | O gancho é o número; a câmera parada dá a ele a tela inteira |
| 2 | 2,0–4,0 | Geral do palco | Travada; quem se move é o número | O número sai uma batida antes e cai na vaga dele no cartão do painel em 2,0 (1,55–2,0); o celular em pé se monta em volta. Legenda 1 | O número é do seu mês, dentro do app; a câmera parada deixa o movimento para a interface |
| 3 | 4,0–6,0 | Geral | Travada | **Movimento-assinatura:** o cartão do gasto sai do celular e se esvazia. Cada nota que voa (curvas do mesmo lado, acelerando) desconta do contador e soma no total do palco: 1.098,20 → 0,00 de um lado, 0,00 → 1.098,20 do outro | A resposta à pergunta, vista: o dinheiro sai do número e vai para as notas. Nada se perde no caminho |
| 4 | 6,0–8,0 | Médio | Travada | Soma "DEZEMBRO · 5 NOTAS · R$ 1.098,20" fecha embaixo; a nota do Mercado São Jorge ganha o contorno azul. Legenda 2 | Um respiro para ler; o azul aponta para onde vamos |
| 5 | 8,0–10,0 | Médio | A linha se expande na nota; travelling vertical lento acompanhando a luz | A linha azul vira a nota inteira (12 itens); uma faixa de luz desce e acende um item por semicolcheia | Ler a nota como o olho lê: de cima para baixo |
| 6 | 10,0–12,0 | Médio | Travada | 10,0–10,5 trilha a zero e os itens sem alta se recolhem, um por semicolcheia. Em 10,5, 11,0 e 11,5 acendem as altas: café ▲ 18,6%, leite ▲ 7,2%, azeite ▲ 12,4%. Legenda 3 | Subtração: tirando o resto, sobra a resposta |
| 7 | 12,0–13,0 | Geral | Travada | Recolher: os selos vermelhos se retraem (o vermelho não volta), os itens voam para o celular, que volta ao lugar do plano 2 | Desmontar uma peça por batida; voltar ao quadro do começo |
| 8 | 13,0–16,0 | Geral (mesmo do plano 2) | Travada | Lista "Compras da semana" com 4 itens e preço de referência; o café é marcado (caixa azul, risco); o total estimado conta até R$ 114,32. Legenda 4 | Rima: o mesmo quadro, agora com o número do futuro |
| 9 | 16,0–20,0 | Geral, centro | Travada | O celular se fecha num ponto (achatado, não some); a alça da cesta se desenha, a borda assenta, as três ripas caem uma a uma (impacto em 16,75); nome e slogan de 16,5 a 20,0 | Final fixo da linha editorial; o ponto vira o símbolo |

## 5. Folha de batidas (120 BPM, compasso = 2 s)

| Compasso | Tempo | Imagem | Legenda (índice) |
|---|---|---|---|
| 1 | 0,0 | Ruído de dígitos já na tela (quadro 0 nunca vazio) | — |
| 1 | 0,25–0,875 | Dígitos travam, um por 0,125 s; o número sai em 1,55 e pousa no painel em 2,0 | — |
| 2 | 2,0 | Afastamento; celular entra | 01 / 04 · O MÊS: "Dezembro / custou isso." (2,0–6,0) |
| 3 | 4,0 | Gasto sai do celular; notas pousam em 4,5 · 5,0 · 5,25 · 5,5 · 5,75, e o contador desconta a cada pouso (0,00 em 5,75) | — |
| 4 | 6,0 | Soma fecha; contorno azul em 7,0 | 02 / 04 · NOTAS: "Foi em / cinco notas." (6,0–10,0) |
| 5 | 8,0 | Linha se expande (8,0–8,5); luz e câmera descem 8,5–10,0 (12 itens) | — |
| 6 | 10,0 | Silêncio 10,0–10,5 e itens sem alta saem; altas em 10,5 · 11,0 · 11,5 | 03 / 04 · ALTAS: "Pagou mais / pelo mesmo." (10,0–13,0) |
| 7 | 12,0 | Recolher, uma peça por 0,25 s | — |
| 7–8 | 13,0 | Lista no celular; caixa marcada em 14,0; total conta 14,0–15,0 | 04 / 04 · LISTA: "A próxima / lista, já somada." (13,0–16,0; trocada em 18/12 pela regra de foco da linha editorial, antes "Compre / sabendo o preço.") |
| 8 | 15,5–16,0 | Celular se achata num ponto; quase silêncio | — |
| 9–10 | 16,0–20,0 | Alça 16,0–16,25 · borda 16,25–16,5 · ripas 16,5 · 16,625 · 16,75 · nome e slogan 16,5 | Slogan: "Lembre quanto custa sua lista." |

**Para o `filme.json`:** `duracao: 20`, `cortes: [2, 4, 6, 8, 10, 12, 13, 16]`, `fim: 16`. Todos os cortes caem na grade de 0,5 s; as viradas grandes em múltiplos de 2 s, menos a entrada da lista em 13,0 (tempo anotado).

**Tempo de leitura** (letras ÷ 15 + 1,5 s): legenda 1 = 2,8 s (no ar 4,0); 2 = 2,5 s (4,0); 3 = 2,7 s (3,0); 4 = 2,8 s (3,0); slogan = 3,2 s (3,5). Todas passam.

## 6. Mapa de deixas
- **Andamento:** 120 BPM, 10 compassos de 2 s, sem mudar de andamento. A aceleração vem de dividir a batida (pousos das notas em colcheias, itens em semicolcheias), não de acelerar.
- **Processo da música (aditivo, com um corte):** compassos 1–2, só um pulso grave e o clique dos dígitos; no compasso 3, **cada nota que pousa acrescenta uma voz** (marimba, vibrafone, caixa seca, shaker, clap); 4–5 a música cheia sustenta a leitura; **10,0: zero absoluto por meio segundo**; 10,5–12,0 só um sino a cada alta; **12,0 a pulsação volta inteira e firme** sob a lista (a solução soa organizada); 15,5–16,0 quase silêncio; **impacto em 16,75** (última ripa) e um acorde que segura até 20,0.
- **Cortes e ações na batida:** 2,0 · 4,0 · 6,0 · 8,0 · 10,0 · 12,0 · 13,0 · 16,0; travas dos dígitos, pousos das notas, itens acesos, altas e ripas, todos na grade.

## 7. Som

| Trecho | Fundo | Ações | Música |
|---|---|---|---|
| 0–4 s | Sala quieta | Grãos de dígitos travando | Pulso grave sozinho |
| 4–8 s | Sala | Pousos secos das notas, contador descontando | Uma voz nova a cada pouso |
| 8–10 s | Sala | Brilho da faixa de luz, um tique por item | Música cheia, percussão marcada da linha |
| 10–12 s | **Zero absoluto 10,0–10,5** | Itens recolhendo; um sino grave por alta | Só os sinos |
| 12–16 s | Sala | Peças voando para a lista, clique da caixa marcada, total contando | Pulsação inteira de volta |
| 16–20 s | Quase silêncio até 16,0 | Alça, borda, três ripas | Impacto em 16,75; acorde final |

**Como isso vira som no creato:** sem narração. A trilha é gerada (paga, cerca de 2 créditos por tentativa) a partir do `npm run trilha -- pedido`, pedindo eletrônica leve com marimba e percussão seca a 120 BPM e o impacto em 16,75. O silêncio de 10,0 e o quase silêncio de 15,5 saem do `trilha editar` (trecho `:noite` ou corte no compasso). O estúdio ainda não tem ferramenta de efeitos sonoros, então os tiques e pousos ficam a cargo da percussão na grade; ver Dúvidas.

## 8. Legendas e títulos
- À esquerda (x 150), índice em JetBrains Mono 28 px ("01 / 04 · O MÊS"), fio de 2 px e a legenda em Archivo 800, 80 px, duas linhas, até 5 palavras, terminando em ponto. Uma palavra em azul de ação no máximo ("mesmo").
- O número do plano 1 fica sozinho: sem legenda por cima. Valores sempre em JetBrains Mono, no formato R$ 1.098,20.
- Entrada da legenda: sobe 16 px e aparece em 0,4 s (power3.out); a troca é a anterior subindo e saindo. Nada pisca.
- Final: símbolo 260 px, "opsonia" em Archivo 800 170 px, fio de 560 px, slogan em Archivo 600 44 px com "sua lista" no azul da marca (#7da7ee).

## 9. Dados de exemplo (inventados)
- Dezembro: 5 notas que somam R$ 1.098,20: Atacado do Largo 16/12 R$ 398,70; Mercado São Jorge 13/12 R$ 186,40 (12 itens); Padaria Aurora 10/12 R$ 23,50; Sacolão da Vila 07/12 R$ 64,90; Atacado do Largo 03/12 R$ 424,70.
- Nota do Mercado São Jorge (soma R$ 186,40): café torrado 500 g 21,90; arroz 5 kg 27,90; leite integral 1 L ×6 32,94; banana prata 1,2 kg 8,38; azeite 500 ml 42,40; pão de forma 9,49; feijão carioca 1 kg 8,99; ovos 12 un 14,90; tomate 1 kg 7,48; macarrão 500 g 4,59; iogurte natural 7,43.
- Altas (acima de 5% em 3 meses, como o app): café ▲ 18,6%, azeite ▲ 12,4%, leite ▲ 7,2%. Inflação pessoal 3,1% (no painel do plano 2).
- Lista "Compras da semana": café 17,80; arroz 27,90; leite ×6 30,72; azeite 37,90; total estimado R$ 114,32.
- Nomes de loja escolhidos para não lembrar redes reais.

## 10. Estilo × linha editorial (a linha manda)

| Ponto | Estilo pede | Fica |
|---|---|---|
| Acento | Uma cor nova (lima, violeta, laranja) | Azul de ação #4dacf6, um destaque por tela; azul da marca só no final |
| Fontes | Inter, Inter Tight, JetBrains Mono | Archivo (800 nos títulos) e JetBrains Mono nos valores |
| Legendas | Pílula embaixo, ao centro | Coluna à esquerda com índice mono (receita `filme-app`) |
| Cor do problema | Vermelho só enquanto houver problema | Igual: o vermelho só existe no plano 6 e sai no 7, sempre com seta e percentual |
| Superfícies | Sombra suave, brilho no palco | Cartões chapados, fio de 1 px, sem sombra nem degradê; palco com a grade de fios e sem brilho fixo |
| Movimento | Entrada de 0,2–0,3 s com pequeno passo além | 0,3–0,6 s, power3.out; voos em curva mantidos |
| Celular | Interface solta no palco, sem aparelho | O celular em pé aparece nos planos 2, 7 e 8; no meio, a interface se abre no palco |
| Quadros por segundo | 24 | Padrão do estúdio, salvo pedido de 60 fps |

## 11. Conferência com o filme de demonstração do estilo
Feita depois do tratamento, como o Lemo pede (pelo menos 4 de 6 diferentes). A primeira versão repetia o congelamento como plano-assinatura e o caminho de câmera (afastamento brusco, mergulho com corte casado); os dois foram trocados.

| Ponto | Demo do estilo | Este filme |
|---|---|---|
| Estrutura | Acúmulo de bagunça → um clique organiza | Um total que desce de escala até a resposta |
| Abertura | Cursor digitando em silêncio | O número saindo do ruído |
| Plano-assinatura | Tudo voa para uma grade de uma vez | O gasto se esvazia nota por nota enquanto o palco soma |
| Caminho de câmera | Afastamento contínuo, inserts, empurrão, afastamento brusco, mergulho | Quase toda parada; a interface se move; um travelling vertical |
| Forma da trilha | Duas marimbas defasando até um acorde, depois subtração | Uma voz por nota que pousa, corte a zero, pulsação de volta |
| Final | O cursor sozinho na tela vazia | A cesta se monta, nome e slogan |

Em comum ficam só a volta ao enquadramento anterior (aqui é a rima dos dois números) e um silêncio antes da virada, que o próprio guia de direção pede.

## 12. Dúvidas para o Fernando
1. **Sem efeitos sonoros.** O estúdio não tem ferramenta de foley; os tiques, pousos e o impacto saem da percussão da trilha gerada, presa à grade. Serve, ou vale procurar uma biblioteca de efeitos livre?
2. **Faixa de luz do plano 5.** É um brilho suave em movimento, não um degradê parado num cartão; li a regra "sem degradê" como regra das superfícies. Se valer para tudo, a revelação vira linhas acendendo uma a uma, sem faixa.
3. **Inflação pessoal 3,1%** aparece no painel do plano 2 só como contexto. Dá para tirar se poluir.
