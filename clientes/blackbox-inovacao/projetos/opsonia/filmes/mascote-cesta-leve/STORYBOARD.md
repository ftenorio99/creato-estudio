# opsonia · mascote · Cesta cheia, cabeça leve

Filme mais longo do mascote 3D (`marca/mascote/PADRAO-3D.md`, modelo v5), 16:9, 30 s, 120 BPM (compasso = 2 s), sem narração. Mostra o caminho que o app faz de verdade, da nota à lista, e termina com o mascote leve. Receita `mascote`; a `linha-editorial.md` manda.

**Ideia:** o mascote quer lembrar de tudo o que comprou, mas carrega tudo "de cabeça": as compras se empilham acima da borda e ele cambaleia; então ele importa a nota no opsonia, cada item vira uma linha com preço guardado, a pilha esvazia e ele segue leve.
**Mundo:** o mesmo palco escuro do app (fundo #0f1215). O mascote à esquerda; o celular em pé à direita, com a interface de "Da nota à lista". O azul de ação #4dacf6 só no que é ação; o vermelho só nas altas; o azul da marca no mascote e no final.
**Motivo:** a pilha de compras. Cresce no começo, desce item por item no meio, some no fim.
**Arco do mascote:** sobrecarregado e preocupado → curioso (a nota) → atento (os itens viram linhas) → surpreso (as altas) → aliviado e contente (a lista pronta, a cesta leve).

**Dados de exemplo** (os mesmos de "Da nota à lista"): Mercado Bom Preço, 13/12/2026, nota 048213, 12 itens, R$ 186,40. Altas: café 500 g ▲ 18%, azeite 500 ml ▲ 9%, leite 1 L ▲ 6%. Lista "Compras da semana", 4 itens, total estimado R$ 85,62.

**Legendas:** este filme explica um processo, então leva as legendas com índice, como os outros filmes de app (até 5 palavras, duas linhas, ponto final).

## Planos

```
A  0,0–6,0  [entrada: quadro 0 com o mascote já carregando a pilha]
   PROBLEMA: compras empilhadas muito acima da borda (leite, café, arroz, pão, azeite...). Ele anda para a direita,
   a pilha balança com atraso, ele cambaleia, para, a alça cai: preocupado. Uma caixa escorrega e ele segura com um braço.
   leituras: 0,0–2,0  a cesta carrega coisas demais
             2,0–4,0  é pesado (cambaleia; comprime e estica)
             4,0–6,0  ele está preocupado (pausa na cara dele)
   sem legenda

B  6,0–10,0  [passagem: o celular entra pela direita, acompanhando o olhar dele]
   IMPORTAR: do topo da pilha ele tira a nota fiscal comprida e a mostra ao celular; a tela fotografa
   ("Lendo a nota..." como algo que simplesmente acontece, sem IA)
   leituras: 6,0–8,0  ele tem a nota
             8,0–10,0 a nota entra no app
   legenda 01 / 04 · IMPORTAR: "Fotografe / a nota."

C  10,0–16,0  LER: a prévia do app monta loja, data e itens, linha por linha (uma por semicolcheia). A cada linha
   que aparece, o item igual sai do topo da pilha e some dentro da cesta: a pilha desce enquanto a lista cresce
   (causa no celular, efeito na pilha). Total R$ 186,40 fecha em 15,0.
   leituras: 10,0–12,0  cada item vira uma linha
             12,0–14,0  a pilha está descendo (o mascote olha para ela, aliviado aos poucos)
             14,0–16,0  a nota inteira, com o total
   legenda 02 / 04 · LER: "Cada item, / com seu preço."

D  16,0–20,0  HISTÓRICO: três linhas acendem em vermelho (café 18%, azeite 9%, leite 6%), uma por batida;
   o mascote se surpreende a cada uma (pulinho curto, olhos grandes); o último item da pilha, o leite, abre o
   histórico do produto (gráfico azul, menor e maior)
   leituras: 16,0–18,0  três coisas ficaram mais caras
             18,0–20,0 o app lembra quanto cada uma custou
   legenda 03 / 04 · LEMBRAR: "O preço / de cada produto."

E  20,0–24,0  LISTA: "Compras da semana" com 4 itens e preço de referência; o café é marcado (caixa azul, risco);
   o total estimado conta até R$ 85,62. A pilha acabou: o mascote endireita, respira (estica e assenta), contente
   leituras: 20,0–22,0  a próxima lista já tem preço
             22,0–24,0 a cesta está leve (o corpo dele mostra, sem texto)
   legenda 04 / 04 · LISTA: "A próxima / lista, já somada."

F  24,0–30,0  [saída: o celular se achata num ponto; o mascote anda leve para a direita, um passo saltado, e sai]
   FINAL da linha editorial: a alça se desenha (25,0–25,25), a borda assenta (25,25–25,5), as ripas caem uma a uma
   (25,5 · 25,625 · 25,75); "opsonia" e "Lembre quanto custa sua lista." de 25,5 a 30,0
```

**Para o `filme.json`:** `duracao: 30`, `cortes: [6, 10, 16, 20, 24]`, `fim: 24`.

**Tempo de leitura** (letras ÷ 15 + 1,5 s): legenda 1 = 2,6 s (no ar 4,0); 2 = 2,8 s (6,0); 3 = 2,9 s (4,0); 4 = 2,8 s (4,0); slogan = 3,2 s (4,5). Todas passam.

## Como fazer
- O mascote e a pilha de compras em 3D no Blender (Eevee, 30 qps), a partir de uma cópia de `opsonia-mascote-v5.blend`. Modelos novos: 6 a 8 produtos simples (caixa de leite, pacote de café, arroz, pão, azeite, banana), sem marca, nas cores neutras do app, e a nota fiscal.
- O celular, a prévia, as altas, o histórico, a lista e o final em HTML, reaproveitando a interface de "Da nota à lista", por cima do vídeo do Blender. Render com `npm run filme`.
- Antes de animar: poses-chave de A (cambaleando), C (pilha descendo), D (surpreso) e E (leve) como fotos, para você aprovar.
- Grátis. Trilha opcional e paga.
