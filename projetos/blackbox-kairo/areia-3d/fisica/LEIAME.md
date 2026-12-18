# Areia que escapa · física da areia

O Blender V4 contém as trajetórias gravadas. Para assistir, basta abrir `pecas/kairo-areia-rig-v4.blend` e tocar a linha do tempo. Observe o susto nos quadros 96 a 110 e o impulso, giro e aterrissagem entre 360 e 405. O nome do objeto animado é **Grãos físicos**.

## O que foi simulado

O script do Blender lê a transformação do osso Corpo e as duas superfícies da V3. O módulo em C calcula o movimento em coordenadas de mundo com gravidade de 9,81 m/s² e 12 subpassos por quadro. A cada subpasso, resolve os contatos em três iterações, com atrito entre partículas e nas superfícies móveis. A orientação do bico influencia a saída. Os grãos já em voo mantêm sua inércia quando o corpo gira.

O modelo é híbrido. Uma camada de 790 partículas fica sobre a reserva. Outras 1.610 posições são reutilizadas pelo emissor e pelo depósito. A vazão segue a animação. Os grãos que chegam à base perdem visibilidade em até 1,2 s, mas ainda podem sustentar a camada solta até a reutilização. O miolo compactado continua seguindo as malhas animadas da V3. Um mesmo grão não é rastreado da tampa à base.

A animação gravada dispensa bibliotecas externas na reprodução. Ao mudar os saltos ou a escala do rig, recalcule as trajetórias com uma cópia da V3 que contenha o novo movimento.

## Reproduzir no Linux

A partir de `projetos/blackbox-kairo`, com Blender 5.3.1 e um compilador C local, use uma pasta temporária nova. A produção usou Zig 0.13.0 como compilador de C. O módulo compilado deve corresponder ao código ao lado do script.

```bash
set -eu
t=$(mktemp -d)
src=areia-3d/fisica
zig cc -O3 -shared -fPIC "$src/contato.c" -lm -o "$t/contato.so"
blender -b --factory-startup pecas/kairo-areia-rig-v3.blend --python-exit-code 1 \
  -P "$src/simular.py" -- "$t/contato.so" "$t/rig.blend"
blender -b --factory-startup "$t/rig.blend" --python-exit-code 1 \
  -P "$src/conferir.py" -- "$t/rig.npz"
```

Para testar a entrega existente, use o arquivo Blender V4 e `pecas/kairo-areia-fisica-v1.npz` no último comando. A verificação compara as posições dos 450 quadros com o cálculo, confere os limites do vidro, os contatos e a resposta ao salto e ao giro. Um contato persistente pode ser registrado em vários subpassos.

## Saídas

A [montagem das duas versões](../areia/LEIAME.md) usa o rig V4, oito amostras no Eevee e a faixa AAC da V3 horizontal. Os nomes dos novos vídeos são `areia-que-escapa-3d-v5.mp4`, `areia-que-escapa-3d-vertical-v3.mp4` e `areia-que-escapa-3d-areia-v2.mp4` (detalhe). Os vídeos e a capa ficam em `saida/`.
