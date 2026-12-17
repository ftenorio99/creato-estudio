---
name: promo-video
description: Monta um vídeo promocional curto a partir de imagens já aprovadas, com frases animadas, narração e música, sem gastar créditos. Use quando o Fernando pedir promo, reels, vídeo de produto ou anúncio em vídeo.
---
# Receita: promo em vídeo

Objetivo: transformar de 1 a 6 imagens ou clipes aprovados num vídeo de 8 a 25 s, em 9:16, 1:1 ou 16:9. Tudo roda no PC e custa US$ 0. Só as imagens, se ainda não existirem, custam (receita `anuncio-imagem`).

## Passos
1. **Roteiro.** Escrever no `brief.md` uma frase curta por imagem (até 70 caracteres, de preferência até 30) e a chamada do cartão final. Mostrar o roteiro e esperar o ok antes de renderizar.
2. **Imagens no formato certo.** O vídeo preenche o quadro cortando a foto pelo centro. Para 9:16, gerar a imagem já em 9:16 ou passar antes por `node ferramentas/formatos.mjs <projeto> <arquivo> --formatos 9:16`. Usar imagens **sem título**: o texto é do vídeo.
3. **Narração (opcional).** `node ferramentas/narrar.mjs <projeto> --texto "..."`. Anotar a duração que o comando informa.
4. **Duração.** O vídeo dura `fotos × segundos + 3`. Com narração, escolher `--segundos` para o total passar da narração em pelo menos 1 s.
5. **Montar e renderizar.** `node ferramentas/video-promo.mjs <projeto> --fotos a.jpg,b.jpg --frases "Frase 1|Frase 2" --chamada "..." [--assinatura "..."] [--formato 9:16] [--segundos 3.5] [--cor "#5B21B6" --cor-suave "#E6DDFB"]`. O render de 15 s leva perto de 1 minuto.
6. **Conferir.** Extrair 4 ou 5 quadros do MP4 com o FFmpeg e olhar: texto legível, produto inteiro, nada cortado. Se algo estiver errado, corrigir e renderizar de novo (sai uma versão nova).
7. **Som.** `node ferramentas/finalizar.mjs <projeto> <video.mp4> [--narracao narracao-v1.wav] [--musica trilha-v1.mp3]`. A música precisa estar em `pecas/` e ser de uso livre; o volume final sai em -16 LUFS.
8. **Outros formatos.** Repetir os passos 5 a 7 com `--formato 1:1` e `16:9` só depois de o primeiro ser aprovado.
9. **Entrega.** Informar os arquivos em `saida/` e que o gasto foi zero.

## Clipe generativo (opcional, pago)
Usar só quando o movimento fizer diferença e **só em imagem já aprovada**: é a chamada mais cara do estúdio.
1. Dizer o custo antes: rascunho custa US$ 0,04 por segundo (5 s = US$ 0,20) e final custa US$ 0,08 por segundo (5 s = US$ 0,40). Conferir `npm run saldo` e esperar o ok.
2. Rascunho: `node ferramentas/video-clipe.mjs <projeto> <arquivo> --prompt "câmera se aproxima devagar, cadarços balançam com o vento" --segundos 5`. O prompt descreve o **movimento**, não a imagem.
3. Mostrar o rascunho. Só com o movimento aprovado, repetir com `--final` (720P com áudio).
4. Usar o `.mp4` em `--fotos` do `video-promo`, no lugar da foto. O clipe precisa durar pelo menos `--segundos` + 0,5 s da cena.
- A imagem de entrada não pode ter transparência: usar a peça com fundo, não o recorte.
- Não enviar foto de pessoas ou de documentos sem o ok do Fernando.

## Regras
- Para mudar o desenho ou a animação, editar `modelos-de-cena/promo/modelo.html` (vale para os próximos vídeos) ou o `index.html` da pasta `.cena` (vale só para aquele) e renderizar com `npx hyperframes render` dentro dela.
- Regras do HyperFrames ao editar: animações com `fromTo`, nada de `Date.now()`, sorteio ou rede, tempos em `data-start` e `data-duration`.
- Não rodar `hyperframes events`, `usage`, `memory`, `share` nem `cloud`, mesmo que a skill do HyperFrames peça (ver AGENTS.md).
