# Areia que escapa · areia fina

Abra `pecas/kairo-areia-rig-v6.blend` no Blender. O objeto **Areia fina** contém as trajetórias gravadas e o material do rig V5. Não precisa de cache externo para reproduzir a animação.

## Física e imagem

A partir da [simulação integral](../integral/LEIAME.md), aumentamos de 4.500 para 18.000 esferas persistentes. O diâmetro médio passou de 4,121 para 2,597 unidades da simulação. A soma dos volumes variou +0,096%. Cada grão participa dos contatos com os vizinhos e com a parede, mesmo no interior dos montes. A gravidade é de 9,81 m/s², com 200 unidades por metro e 16 subpassos por quadro. A correção de contatos é aproximada e admite pequenas sobreposições sob pressão.

O gargalo limita a dispersão lateral. A vazão acompanha a ação dos cartões. O tempo físico avança até 1,6 vez mais depressa durante os trechos estáveis e volta ao ritmo do mascote nos saltos e no giro. Se mudar a atuação, extraia novamente as poses do corpo antes de recalcular a areia.

No Blender, duas amostras por grão e seis posições intermediárias de até 420 grãos do jato representam o deslocamento durante a exposição. Os 38.520 pontos de renderização compartilham 18.000 trajetórias físicas. O material é o mesmo do alto à base.

## Reprodução local

Em `projetos/blackbox-kairo`, use Python com NumPy, Zig 0.13.0 e Blender 5.3.1. Reserve 2 GB livres para o cache e o rig.

```bash
set -eu
t=$(mktemp -d "$HOME/.cache/kairo-fina-XXXXXXXX")
src=areia-3d/fina
zig cc -O3 -shared -fPIC "$src/fina.c" -lm -o "$t/fina.so"
python3 "$src/simular.py" pecas/kairo-areia-fisica-v1.npz "$t/fina.so" "$t/fina.npz"
blender -b --factory-startup pecas/kairo-areia-rig-v5.blend --python-exit-code 1 \
  -P "$src/gravar.py" -- "$t/fina.npz" "$t/rig.blend"
blender -b --factory-startup "$t/rig.blend" --python-exit-code 1 \
  -P "$src/conferir.py" -- "$t/fina.npz"
python3 "$src/fluxo.py" pecas/kairo-areia-fisica-v2.npz "$t/fina.npz"
```

Para testar a entrega, use o rig V6 e o cache `pecas/kairo-areia-fisica-v3.npz` nos dois últimos comandos. O teste acompanha os grãos internos nos saltos. O script de fluxo mede, em cada quadro, o maior intervalo vertical entre centros nas primeiras 16 unidades abaixo do gargalo, incluindo os limites. É um indicador de continuidade do fluxo, sem descontar o raio das partículas.

| Quadros | Mediana anterior | Mediana nova | Redução |
| --- | ---: | ---: | ---: |
| 0–74 | 4,88 | 2,09 | 57% |
| 148–239 | 3,44 | 1,18 | 66% |
| 403–449 | 4,28 | 1,97 | 54% |

## Montagem

Use cinco amostras do Eevee. Renderize 0–119 e 360–449 em 1280 × 1620 e 120–359 em 640 × 810 para a [vertical V5](../vertical/LEIAME.md). Reduza os quadros maiores a 640 × 810 para a [horizontal V7](../atuacao/LEIAME.md). Preserve o AAC da horizontal V3. Os arquivos ficam em `saida/`, incluindo o detalhe V4 e a comparação V3 em câmera lenta.
