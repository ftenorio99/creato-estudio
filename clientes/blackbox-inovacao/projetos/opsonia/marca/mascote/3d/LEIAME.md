# opsonia · produção do mascote

Para animar uma nova cena, consulte [o guia do modelo padrão](../PADRAO-3D.md). Para ver o filme, abra `mascote-o-leite-mais-caro-16x9-v4.mp4` ou `mascote-o-leite-mais-caro-9x16-v1.mp4` em `projetos/blackbox-opsonia/saida/`. Ambos usam o filme de 14 s, 30 fps, sem trilha e sem narração. O PDF de quatro páginas e o ZIP de recortes estão na pasta `opsonia-mascote-3d-v1`.

O cenário, os movimentos da cesta e a tomada do leite vieram de `cena-anim-v1.blend`, que já continha o corpo V5. A nova atuação e o modelo de biblioteca compartilham os ajustes de superfície e os polegares. O encaixe da alça e a iluminação foram ajustados separadamente para a câmera do filme e o estúdio da folha. O filme preserva o roteiro de “O leite mais caro” e não modifica a versão longa.

## Reprodução local

Na raiz do estúdio, use as dependências do Node, Blender 5.3.1, rust-blender-mcp 0.6.0, Chrome e FFmpeg. Os scripts Python são fragmentos para o modo protegido do MCP. O programa abre processos sem janela e grava cópias verificadas. Os arquivos de entrada ficam no PC.

```bash
set -eu
export HYPERFRAMES_NO_TELEMETRY=1
k="$PWD/clientes/blackbox-inovacao/projetos/opsonia/marca/mascote/3d"
p="$PWD/projetos/blackbox-opsonia"
t=$(mktemp -d "$HOME/opsonia-XXXXXXXX")
mkdir "$t/artes" "$t/frames"
ln -s "$PWD/clientes/blackbox-inovacao/fontes" "$t/fontes"
node "$k/blender.cjs" modelo "$p/pecas/opsonia-mascote-v5.blend" "$t/modelo.blend"
node "$k/blender.cjs" folha "$t/modelo.blend" "$t/folha.blend"
node "$k/blender.cjs" animacao "$p/mascote-o-leite-mais-caro/cena-anim-v1.blend" "$t/filme.blend"
blender -b --factory-startup --gpu-backend opengl -Y "$t/folha.blend" -o "$t/artes/p####" -f 0..29
(cd "$t" && node "$k/prancha.cjs")
blender -b --factory-startup --gpu-backend opengl -Y "$t/filme.blend" -o "$t/frames/q####" -f 0..329
for v in 16x9 9x16; do
  node "$k/montar.mjs" "$t/frames" "$t/$v" "$v"
done
```

A montagem lê o HTML aprovado em `filmes/mascote-o-leite-mais-caro/`, incorpora as fontes e a cópia local do GSAP e usa os PNGs no lugar do vídeo intermediário. No retrato, uma câmera acompanha a cesta. Os cartões passam para cima, a estante ganha novas fileiras e o piso continua até a borda inferior. A revelação do símbolo usa os caminhos SVG do filme. A composição não depende de rede.

Para exportar, informe uma versão livre e execute a verificação em cada formato. Exemplo para a próxima horizontal.

```bash
node "$k/finalizar.mjs" "$t/16x9" 16x9 5
node ferramentas/quadros.mjs blackbox-opsonia mascote-o-leite-mais-caro-16x9-v5.mp4 --qa
```

## Revisão da preensão no filme

A animação v3 usa uma cópia da cena v2 em duas etapas. A abertura leva a embalagem por cima da borda, abre o volume interno e deixa a caixa assentar. A preensão aproxima a mão da lateral da embalagem durante a subida, com extensão IK localizada nesse gesto. Depois de soltar, a mão sai pelo alto antes de baixar. A versão padrão do mascote permanece como entrada para novos filmes.

```bash
node "$k/blender.cjs" abertura "$p/pecas/opsonia-leite-anim-v2.blend" "$t/abertura.blend"
node "$k/blender.cjs" preensao "$t/abertura.blend" "$t/animacao-revista.blend"
blender -b --factory-startup --gpu-backend opengl -Y "$t/animacao-revista.blend" -o "$t/frames/q####" -f 0..329
```

Repita a montagem acima com os novos quadros. Ao exportar uma revisão, indique o MP4 anterior do formato correspondente e a cena de origem após o número da versão.

```bash
node "$k/finalizar.mjs" "$t/16x9" 16x9 5 mascote-o-leite-mais-caro-16x9-v4.mp4 opsonia-leite-anim-v3.blend
node "$k/finalizar.mjs" "$t/9x16" 9x16 2 mascote-o-leite-mais-caro-9x16-v1.mp4 opsonia-leite-anim-v3.blend
```

Na revisão, a inspeção de geometria avaliou os quadros 77–307. A caixa passou sem interseções com borda, alça e núcleo. A menor separação entre palma e a região mais próxima da caixa ficou abaixo de 0,005 unidade Blender nos quadros de levantamento 250–271 quando as superfícies não se encontraram. A soltura acontece depois do quadro 271 e a mão recolhe pelo alto até o quadro 293. As duas saídas têm 14 segundos a 30 fps e ficam sem áudio.
