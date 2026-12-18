# kairo · Areia que escapa em 3D

A animação vem do [filme aprovado](../../../clientes/blackbox-inovacao/projetos/kairo/filmes/areia-que-escapa/index.html). O personagem vem do [modelo V2](../LEIAME-v2.md). A interface, os cartões, a câmera, a íris, o nome e o slogan continuam na cena original. O movimento lateral no salto pertence à composição. Assim, o personagem continua centralizado quando aberto sozinho no Blender ou no visualizador.

## Arquivos locais

- `pecas/kairo-rig-neutro-v1.blend` abre em Pose Mode com os 20 ossos e as chaves de forma disponíveis para outra animação.
- `pecas/kairo-areia-rig-v1.blend` contém a armadura, as malhas, os materiais e a atuação editável. O intervalo de reprodução é de 0 a 449 a 30 fps. Os marcadores indicam os principais gestos.
- `pecas/kairo-areia-rig-v1.glb` contém o personagem com uma animação de 15 s. O instante de 15 s fecha a interpolação. A versão para tempo real usa transparência simples no vidro.
- `saida/kairo-esqueleto-v1.html` funciona offline. Permite ver a hierarquia dos ossos, escolher um gesto, girar a câmera e avançar quadro a quadro.
- `saida/areia-que-escapa-3d-v1.mp4` é o filme completo de imagem, sem som. O repositório registra a trilha de marimba e pizzicato, mas não contém o áudio.

## Como editar

Selecione a armadura no Blender e entre em Pose Mode. As rotações dos braços usam cinemática direta. Os lados E e D seguem a tela na vista frontal. A sobreposição do visualizador liga cada articulação ao seu osso pai.

| Controle | Uso |
| --- | --- |
| Raiz, Corpo | Salto e giro, compressão e alongamento |
| Rosto | Desliza a expressão sobre o bulbo girando em torno do eixo vertical |
| Ombro, Cotovelo, Mao, Pe | Controles de cada lado. As malhas dos braços têm pesos graduais nos cotovelos. |
| Fluxo, Pilha, G0 a G6 | Largura e altura do jato, nível da areia e deslocamento dos grãos |

Os olhos, brilhos, sobrancelhas e boca usam chaves de forma em Object Data Properties. Cada parte tem os controles que afetam seu desenho. As expressões do filme são contente, surpreso, preocupado, curioso e orgulhoso. Há controles para piscar, apertar os olhos e olhar para baixo. A pose neutra é a base. Para criar outra atuação, use a cópia neutra em que essas ações já foram desvinculadas.

## Reproduzir

Na pasta `projetos/blackbox-kairo`, com as dependências do estúdio instaladas, use o Blender da V2 como entrada. Em um checkout novo, gere essa entrada com [modelo-v2.py](../modelo-v2.py). O Chrome vem de `HYPERFRAMES_BROWSER_PATH` ou de `/usr/bin/google-chrome`. Em máquinas sem aceleração gráfica, defina `KAIRO_CPU=1`.

```bash
set -eu
export HYPERFRAMES_NO_TELEMETRY=1
tmp=$(mktemp -d)
v=v1
rig=pecas/kairo-areia-rig-$v
filme=areia-que-escapa-3d-$v.mp4
node areia-3d/cena.mjs "$tmp/poses.json"
uv run --no-project --python 3.11 --with 'numpy<2' --with bpy==4.3.0 python areia-3d/rig.py pecas/kairo-mascote-v2.blend "$tmp/poses.json" "$rig"
uv run --no-project --python 3.11 --with 'numpy<2' --with bpy==4.3.0 python areia-3d/neutro.py "$rig.blend" "pecas/kairo-rig-neutro-$v.blend"
node areia-3d/visor.mjs "$rig.glb" "saida/kairo-esqueleto-$v.html"
node areia-3d/render.mjs "$rig.glb" "$tmp/quadros"
ffmpeg -nostdin -v error -framerate 30 -i "$tmp/quadros/%04d.png" -vf 'scale=out_color_matrix=bt709,format=yuv420p' -c:v libx264 -crf 14 -preset medium -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart -n "saida/$filme"
node ../../ferramentas/quadros.mjs blackbox-kairo "$filme" --tempos 0.12,0.9,3.35,4.8,5.4,7.6,8.7,10.5,11.6,12.4,12.8,14.5
```

Use uma versão livre para novas edições e registre o pai ao lado dos arquivos. Os PNGs temporários podem ser descartados depois da conferência. A captura usa GSAP local do HyperFrames, Puppeteer, Three.js e FFmpeg. Cada quadro é definido pelo tempo da composição e da animação GLB. O render e a montagem são locais.
