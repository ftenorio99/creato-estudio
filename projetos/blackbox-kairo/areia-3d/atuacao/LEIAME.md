# kairo · Areia que escapa · segunda animação 3D

Para assistir ao filme, abra `saida/areia-que-escapa-3d-v2.mp4`. A montagem mantém os cartões, a tipografia e as viradas em 4, 8 e 12 segundos. A trilha aprovada não estava na cópia local da cena. O vídeo está sem áudio.

Para inspecionar o personagem em movimento, abra `saida/kairo-esqueleto-v2.html` em um navegador com WebGL. O arquivo inclui o modelo. O GLB tem 22 ossos e a animação do filme já calculada. Os quatro controles auxiliares de cinemática inversa (IK) e a biblioteca de ações ficam nos arquivos do Blender.

## Editar no Blender

Abra `pecas/kairo-areia-rig-v2.blend` para editar os 450 quadros do personagem. Os cartões e o fundo entram depois da renderização. Para começar outra cena, use `pecas/kairo-rig-neutro-v2.blend` e salve uma cópia com outro nome.

No modo Pose, os sufixos E e D correspondem aos lados da tela com o mascote de frente.

| Controle | Como usar |
| --- | --- |
| Pulso | Mova com G para alcançar um ponto e gire com R para orientar a mão. O braço dobra sem esticar. |
| Guia | Mova o círculo menor para indicar a direção da dobra do cotovelo. |
| Dedo | Gire para abrir ou fechar o polegar. |
| Corpo | Incline a ampulheta e ajuste a compressão mantendo os pés apoiados. |
| Pe | Posicione cada pé de forma independente. |
| Raiz | Desloque ou gire o personagem inteiro, inclusive os pés. |

No arquivo neutro, selecione a armadura e abra o **Dope Sheet → Action Editor**. Escolha uma ação com o prefixo `kairo |`. Ajuste o intervalo de reprodução para a ação escolhida e pressione Espaço.

| Ação | Quadros a 30 fps |
| --- | --- |
| Andar no lugar | 0–30 |
| Pular e girar | 0–43 |
| Acenar | 0–48 |
| Comemorar | 0–61 |
| Apontar | 0–66 |

Para repetir a caminhada, o quadro 30 já corresponde ao primeiro quadro do próximo ciclo. As ações controlam o corpo. As expressões usam chaves de forma nos objetos do rosto. No arquivo do filme elas já estão animadas.

## Reproduzir no estúdio

A base é `pecas/kairo-areia-rig-v1.blend`, gerada na primeira versão. Com Blender 5.3.1, Chrome, FFmpeg e as dependências do repositório, rode a partir de `projetos/blackbox-kairo`. Cada execução usa uma nova pasta temporária.

```bash
set -eu
export HYPERFRAMES_NO_TELEMETRY=1
tmp=$(mktemp -d)
src=areia-3d/atuacao
blender -b --factory-startup pecas/kairo-areia-rig-v1.blend --python-exit-code 1 \
  -P "$src/atuar.py" -P "$src/biblioteca.py" -- "$tmp"
for arquivo in "$tmp"/*.blend; do
  blender -b --factory-startup "$arquivo" --python-exit-code 1 -P "$src/conferir.py"
done
filme="$tmp/kairo-areia-rig-v2.blend"
blender -b --factory-startup "$filme" --python-exit-code 1 \
  -P "$src/exportar.py" -- "$tmp/kairo-areia-rig-v2.glb"
node areia-3d/visor.mjs "$tmp/kairo-areia-rig-v2.glb" "$tmp/kairo-esqueleto-v2.html"
blender -b --factory-startup "$filme" -o "$tmp/quadros/####" -s 0 -e 449 -a
node "$src/montar.mjs" "$tmp/quadros" "$tmp/composicao"
ffmpeg -n -framerate 30 -i "$tmp/composicao/%04d.png" \
  -vf 'scale=out_color_matrix=bt709,format=yuv420p' -c:v libx264 -crf 13 \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart \
  "$tmp/areia-que-escapa-3d-v2.mp4"
echo "$tmp"
```
