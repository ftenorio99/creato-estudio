# Areia que escapa · formação do monte

O rig V7 contém a animação da areia em **Areia fina**. O cache V4 guarda as posições dos mesmos 18.000 grãos durante os 15 segundos. A câmera, a atuação e o áudio seguem a [versão anterior](../fina/LEIAME.md).

O leito inicial usa uma distribuição afunilada antes dos 180 subpassos de acomodação. A partir daí, a altura e a largura do monte dependem exclusivamente do movimento das partículas. O atrito entre os grãos do bulbo inferior é maior quando o deslocamento relativo é pequeno. Nos contatos em movimento o atrito diminui, o que permite que o material recém-chegado desça pelas laterais. A perda de velocidade depende do número de contatos e é calculada em relação ao vidro móvel. Os grãos em queda livre continuam sob gravidade. O modelo é uma aproximação visual sem calibração para um tipo específico de areia.

## Reproduzir

Use as dependências da V6. Na pasta `projetos/blackbox-kairo`, o gerador da areia fina recebe o mesmo arquivo base V5 e uma nova simulação completa. Isso evita duplicar a malha da V6.

```bash
set -eu
t=$(mktemp -d "$HOME/.cache/kairo-monte-XXXXXXXX")
src=areia-3d/monte
base=areia-3d/fina
zig cc -O3 -shared -fPIC "$src/monte.c" -lm -o "$t/monte.so"
python3 "$base/simular.py" pecas/kairo-areia-fisica-v1.npz "$t/monte.so" "$t/monte.npz"
blender -b --factory-startup pecas/kairo-areia-rig-v5.blend --python-exit-code 1 \
  -P "$base/gravar.py" -- "$t/monte.npz" "$t/monte.blend"
blender -b --factory-startup "$t/monte.blend" --python-exit-code 1 \
  -P "$base/conferir.py" -- "$t/monte.npz"
python3 "$src/medir.py" pecas/kairo-areia-fisica-v3.npz "$t/monte.npz"
```

Siga a montagem da V6 com o rig V7. A horizontal V8 e a vertical V6 mantêm a faixa AAC original. O detalhe V5 amplia a ampulheta. A comparação V4 exibe os quadros 32–67, 183–218 e 399–434 a um terço da velocidade.

## Conferir o deslizamento

O script divide a superfície em setores e anéis radiais. Estima a inclinação pela diferença entre as alturas medianas dos setores a 5–10 e 25–30 unidades do eixo. Essa leitura inclui irregularidades do jato próximo ao topo e não representa o ângulo de repouso de laboratório.

A cada janela de seis quadros, o teste identifica os grãos expostos que avançam mais de um diâmetro para fora e descem mais de meio diâmetro. As janelas se sobrepõem e podem acompanhar o mesmo grão várias vezes.

| Trecho | Inclinação V6 → V7 | Descidas por janela V6 → V7 |
| --- | ---: | ---: |
| Abertura | 29,9° → 31,4° | 22,7 → 23,4 |
| Fluxo rápido | 31,6° → 38,4° | 104,4 → 113,3 |
| Antes do giro | 32,2° → 37,0° | 57,0 → 59,9 |
| Depois do giro | 18,2° → 20,2° | 52,7 → 73,2 |
