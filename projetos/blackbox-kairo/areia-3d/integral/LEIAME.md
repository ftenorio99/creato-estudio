# Areia que escapa · simulação integral

Abra `pecas/kairo-areia-rig-v5.blend` no Blender. A areia está no objeto **Areia integral**. A animação já está gravada e funciona sem o compilador e sem o cache externo. A malha de pontos guarda as trajetórias e o modificador de Geometry Nodes gera a superfície dos grãos.

A reserva, a pilha inferior e o jato usam as mesmas 4.500 partículas durante todo o filme. Cada partícula tem raio constante, posição e velocidade próprios. A simulação começa com uma acomodação anterior ao primeiro quadro. Ao atravessar o gargalo, o grão conserva seu índice. Não há emissores nem planos que obriguem a areia a manter determinado nível.

## Física e aparência

O cálculo usa gravidade de 9,81 m/s² e 16 subpassos por quadro. As posições são integradas no espaço do mundo. O cálculo de contatos usa uma grade espacial no referencial da ampulheta e quatro iterações de correção com atrito. As paredes seguem o perfil do vidro e a transformação animada do corpo. Os contatos são aproximados, com pequenas interpenetrações possíveis sob compressão.

A vazão é dirigida para acompanhar os cartões. Há um arraste axial no gargalo e o relógio da simulação avança até 2,35 vezes mais rápido entre saltos. Durante os impulsos, o giro e os pousos o tempo coincide com o do personagem. O resultado é uma interpretação para o filme, sem calibração para medir tempo real.

Para dar textura fina à areia, cada partícula física produz sete amostras visuais em posições próximas da própria trajetória. Os 31.500 pontos visuais têm 4.500 trajetórias independentes. A animação anterior forneceu o movimento do vidro e a curva de vazão. Os níveis são determinados pelas partículas.

## Reprodução

Partindo de `projetos/blackbox-kairo` com Blender 5.3.1, Python com NumPy e Zig 0.13.0 como compilador C, use uma pasta nova. As peças de entrada ficam no PC.

```bash
set -eu
t=$(mktemp -d)
src=areia-3d/integral
zig cc -O3 -shared -fPIC "$src/total.c" -lm -o "$t/total.so"
python3 "$src/simular.py" pecas/kairo-areia-fisica-v1.npz "$t/total.so" "$t/total.npz"
blender -b --factory-startup pecas/kairo-areia-rig-v4.blend --python-exit-code 1 \
  -P "$src/gravar.py" -- "$t/total.npz" "$t/rig.blend"
blender -b --factory-startup "$t/rig.blend" --python-exit-code 1 \
  -P "$src/conferir.py" -- "$t/total.npz"
```

O teste percorre as amostras, compara as trajetórias com o arquivo do Blender e acompanha grupos do interior de cada bulbo nos dois saltos. Para conferir os arquivos já entregues, use `pecas/kairo-areia-rig-v5.blend` e `pecas/kairo-areia-fisica-v2.npz` no último comando. Se a atuação mudar, extraia novamente as matrizes do osso Corpo antes de calcular a física.

## Montagem

Use o rig V5 e seis amostras do Eevee nos dois enquadramentos. Siga a [montagem vertical](../vertical/LEIAME.md) para obter os PNGs em duas resoluções. Para a [montagem horizontal](../atuacao/LEIAME.md), reduza os PNGs maiores a 640 × 810. Copie a faixa AAC da V3 horizontal nos dois filmes.

Na comparação em câmera lenta, observe os quadros 88 a 124 e 354 a 408. A metade esquerda mostra a versão híbrida. Na direita o monte inteiro se solta da base e se desloca para a lateral durante o giro.
