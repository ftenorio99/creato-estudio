# Areia que escapa · Reels e Stories

O vídeo vertical em `saida/areia-que-escapa-3d-vertical-v1.mp4` tem 1080 × 1920 px, 30 fps e 15 s. A base é o [filme com a trilha original](../atuacao/trilha-v3.md). O arquivo horizontal fica intacto.

A abertura e o aceno usam o personagem renderizado em dobro no Eevee. Os cartões caem acima dele, depois entram na agenda à direita. O mascote volta ao centro durante o giro. A marca e o slogan ocupam o espaço sob a linha do chão, com margem para os controles do celular. O quadro 434 serve de capa.

## Gerar outra cópia de conferência

A partir de `projetos/blackbox-kairo`, com os arquivos locais do Blender e do filme horizontal, execute em uma pasta temporária nova. Se os PNGs da montagem horizontal estiverem disponíveis, use a pasta deles no lugar de `$t/base` e pule a primeira renderização.

```bash
set -eu
export HYPERFRAMES_NO_TELEMETRY=1
t=$(mktemp -d)
rig=pecas/kairo-areia-rig-v2.blend
blender -b --factory-startup "$rig" -o "$t/base/####" -s 120 -e 359 -a
blender -b --factory-startup "$rig" --python-exit-code 1 \
  --python-expr 'import bpy; r=bpy.context.scene.render; r.resolution_x=1280; r.resolution_y=1620' \
  -o "$t/hd/####" -f 0..119,360..449
node areia-3d/vertical/montar.mjs "$t/base" "$t/hd" "$t/frames"
ffmpeg -nostdin -n -v error -framerate 30 -i "$t/frames/%04d.png" \
  -i saida/areia-que-escapa-3d-v3.mp4 -map 0:v -map 1:a:0 \
  -vf 'scale=out_color_matrix=bt709,format=yuv420p,setsar=1' \
  -c:v libx264 -threads 8 -crf 14 -preset medium \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -c:a copy -movflags +faststart "$t/reels.mp4"
echo "$t/reels.mp4"
```

Para uma prévia rápida, passe uma lista como `0,100,165,240,340,375,434` como último argumento de `montar.mjs` e use outra pasta de destino. A prévia gera apenas os PNGs selecionados.

## Revisão

Confira a queda aos 4 s, o encaixe aos 8 s e o salto aos 12 s. A agenda precisa mostrar os cinco horários e o giro deve caber por inteiro. Compare a faixa AAC e os tempos dos pacotes com a V3. O arquivo de capa sai do PNG antes da compressão do vídeo.
