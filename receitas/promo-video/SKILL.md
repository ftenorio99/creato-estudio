---
name: promo-video
description: Monta um vídeo promocional curto a partir de imagens já aprovadas, com frases animadas, narração e música, sem gastar créditos. Use quando o Fernando pedir promo, reels, vídeo de produto ou anúncio em vídeo.
---
# Receita: promo em vídeo

Objetivo: transformar de 1 a 6 imagens ou clipes aprovados num vídeo de 8 a 25 s, em 9:16, 1:1 ou 16:9. Tudo roda no PC e custa US$ 0. Só as imagens, se ainda não existirem, custam (receita `anuncio-imagem`).

## Passos
1. **Roteiro.** Escrever no `brief.md` uma frase curta por imagem (até 70 caracteres, de preferência até 30) e a chamada do cartão final. Mostrar o roteiro e esperar o ok antes de renderizar. Incluir no brief as cinco linhas de direção de arte de `docs/direcao-de-arte.md`.
2. **Imagens no formato certo.** O vídeo preenche o quadro cortando a foto pelo centro. Para 9:16, gerar a imagem já em 9:16 ou passar antes por `node ferramentas/formatos.mjs <projeto> <arquivo> --formatos 9:16`. Usar imagens **sem título**: o texto é do vídeo.
3. **Narração (opcional).** `node ferramentas/narrar.mjs <projeto> --texto "..."`. Anotar a duração que o comando informa.
4. **Duração.** O vídeo dura `fotos × segundos + 3`. Com narração, escolher `--segundos` para o total passar da narração em pelo menos 1 s.
5. **Montar e renderizar.** `node ferramentas/video-promo.mjs <projeto> --fotos a.jpg,b.jpg --frases "Frase 1|Frase 2" --chamada "..." [--assinatura "..."] [--formato 9:16] [--segundos 3.5] [--cor "#5B21B6" --cor-suave "#E6DDFB"] [--preco "De R$ 199,90|Por R$ 149,90|ou 3x de R$ 49,97"]`. O render de 15 s leva perto de 1 minuto. Com `--preco`, o cartão final mostra o preço antigo riscado, o atual e as parcelas, e passa a durar 4,5 s. Prefira cores tiradas da própria cena (`--cor` escura, `--cor-suave` clara) ao roxo do creato.

   **Partindo de um anúncio pronto:** antes de tudo, passe a imagem pelo `imagem-editar` pedindo para apagar todo texto, preço, selo e logo e completar o fundo. Texto embutido deforma no vídeo; o texto volta nítido pelas frases e pelo `--preco`.
6. **Crítica.** `node ferramentas/quadros.mjs <projeto> <video.mp4>` gera uma folha de quadros em `saida/`; com `--qa`, o controle de qualidade e as folhas do celular e do começo. Olhar a folha e responder à lista de crítica de `docs/direcao-de-arte.md`: texto legível, produto inteiro, nada cortado, nada sobrando. Se algo estiver errado, corrigir e renderizar de novo (sai uma versão nova). Rodar também `node ferramentas/detectar.mjs <projeto>` e, com a skill instalada, `/impeccable critique` na cena (ver "Impeccable na crítica" no mesmo documento).
7. **Som.** Trilha sincronizada com os cortes:
   - `node ferramentas/trilha.mjs pedido <projeto> <video.mp4> [--estilo "..."]` monta o pedido de música com os segundos de cada corte e um andamento em que cada cena dura compassos inteiros. Grátis.
   - Gerar a música num provedor de música (testado: ElevenLabs Music v2.5, 27 s por cerca de 4 créditos do Higgsfield, em 18/12/2026). **É pago: dizer o custo e pedir ok antes.** Salvar em `pecas/` (ex.: `trilha-v1.mp3`).
   - `node ferramentas/trilha.mjs conferir <projeto> <video.mp4> trilha-v1.mp3 [--bpm <o do pedido>]` acha a grade de batidas da música e mostra em quais cortes ela bate. Se avisar contraste abaixo de 4, a música não tem pulso marcado: gerar outra com percussão. Se o cartão final e metade dos cortes baterem, já serve; senão, montar por trechos (`trilha editar`, pontos de corte dados por `trilha analisar`) ou gerar outra.
   - `node ferramentas/finalizar.mjs <projeto> <video.mp4> [--narracao narracao-v1.wav] [--musica trilha-v1.mp3]` junta tudo. Sem narração, a música entra em volume cheio; com narração, fica baixa e ainda abaixa mais enquanto a voz fala. O volume final sai em -16 LUFS (medido e ajustado com ganho fixo, sem bombear). Depois, `npm run ouvir -- <projeto> <video-final.mp4> --critica` dá a segunda opinião do som (grátis).
   - Antes de publicar, conferir se o provedor dá direito de uso comercial da música.
8. **Outros formatos.** Repetir os passos 5 a 7 com `--formato 1:1` e `16:9` só depois de o primeiro ser aprovado.
9. **Entrega.** Informar os arquivos em `saida/` e que o gasto foi zero.

## Produto em 3D (opcional, grátis)
Para um plano de abertura com profundidade: o produto recortado flutua num cenário 3D enquanto a câmera se aproxima.
1. Recortar o produto: `node ferramentas/recortar-fundo.mjs <projeto> <arquivo>`.
2. `node ferramentas/video-produto3d.mjs <projeto> <recorte.png> --frase "..." --chamada "..." [--formato 9:16] [--segundos 6]`.
3. Passar pela crítica como qualquer vídeo. O resultado é um MP4 completo, com cartão final; não entra como cena do `video-promo`.
- O produto é uma imagem plana: funciona de frente. Não serve para girar o produto.

## Mais tomadas da mesma foto (barato)
Antes de pensar em clipe: `npm run angulos -- <projeto> <foto> --angulos tres-quartos,close,de-cima --sujeito "..."` gera outros ângulos da foto aprovada (cerca de US$ 0,02 cada, dizer o total antes). As fotos novas entram em `--fotos` do `video-promo`.

## Animatic antes de pagar (grátis, obrigatório quando houver clipe pago)
Antes de gerar qualquer clipe, montar o vídeo inteiro só com fotos e o movimento planejado de cada cena:
`node ferramentas/video-promo.mjs <projeto> --animatic --fotos a.jpg,b.jpg,c.jpg --movimentos "acender,-,orbita" --frases "..." --chamada "..."`
- `--movimentos` leva um item por foto: o nome do efeito do catálogo que será pago depois (`orbita`, `aproximacao`, `flutuar`...) ou uma simulação (`aproximar`, `afastar`, `panoramica`, `subir`, `descer`, `girar`, `acender`). `-` deixa o zoom lento padrão. O efeito vira a simulação mais parecida (órbita vira panorâmica, flutuar vira subir).
- Cada cena leva a etiqueta "Animatic · clipe: <efeito>", e o arquivo sai como `animatic-<formato>-vN.mp4`.
- Para `acender`, use a foto **acesa**: a simulação começa escura e clareia.
- Mostrar o animatic ao Fernando com o custo total dos clipes planejados. Só com o ok dele gerar os clipes e trocar cada foto pelo `.mp4` no mesmo comando, sem `--animatic`.
- `--movimentos` também serve no vídeo final, para dar movimento a fotos que não vão virar clipe.

## Clipe generativo (opcional, pago)
Usar só quando o movimento fizer diferença e **só em imagem já aprovada**: é a chamada mais cara do estúdio.
1. Dizer o custo antes: rascunho custa US$ 0,04 por segundo (5 s = US$ 0,20) e final custa US$ 0,08 por segundo (5 s = US$ 0,40). Conferir `npm run saldo` e esperar o ok.
2. Rascunho com um efeito pronto: `npm run efeitos` lista o catálogo (`config/efeitos.json`) e `node ferramentas/video-clipe.mjs <projeto> <arquivo> --efeito orbita --sujeito "the white sneaker"` gera. Efeitos marcados "precisa do último quadro" pedem `--ate fim.jpg`, criado antes com o `imagem-editar` na mesma foto.
   Ou com prompt próprio: `--prompt "..." --segundos 5`, escrito na ordem de `docs/tecnicas-de-video.md` (câmera, um movimento, ritmo, proibições, sujeito, fundo, fim, negativos). O prompt descreve o **movimento**, não a imagem.
3. Mostrar o rascunho com `npm run quadros`. Se saiu ruim, diagnosticar pela seção 5 de `docs/tecnicas-de-video.md` antes de tentar de novo. Só com o movimento aprovado, repetir com `--final` (720P com áudio).
4. Usar o `.mp4` em `--fotos` do `video-promo`, no lugar da foto. O clipe precisa durar pelo menos `--segundos` + 0,5 s da cena.
- A imagem de entrada não pode ter transparência: usar a peça com fundo, não o recorte.
- Não enviar foto de pessoas ou de documentos sem o ok do Fernando.

## Regras
- Para mudar o desenho ou a animação, editar `modelos-de-cena/promo/modelo.html` (vale para os próximos vídeos) ou o `index.html` da pasta `.cena` (vale só para aquele) e renderizar com `npx hyperframes render` dentro dela.
- Regras do HyperFrames ao editar: animações com `fromTo`, nada de `Date.now()`, sorteio ou rede, tempos em `data-start` e `data-duration`.
- Não rodar `hyperframes events`, `usage`, `memory`, `share` nem `cloud`, mesmo que a skill do HyperFrames peça (ver AGENTS.md).
