# kairo · folha de modelo 3D

A entrega V1 em `saida/kairo-folha-3d-v1/` documenta o [modelo padrão V2](../padrao/LEIAME.md). O PDF tem quatro páginas. A visão geral em PNG tem 5000 × 3125 px. O ZIP contém as 30 figuras com fundo transparente.

A câmera percorre oito posições a cada 45 graus e mostra topo e base. As expressões cansado e dormindo combinam controles faciais. A caminhada usa a ação Andar, no quadro 8. As demais poses vêm do rig V7 de Areia que escapa. A folha 2D permanece intacta.

Para gerar uma prova em uma pasta nova, use Blender 5.3.1, Chrome e as dependências do estúdio a partir da raiz do repositório.

```bash
set -eu
t=$(mktemp -d "$HOME/kairo-folha-XXXXXXXX")
k="$PWD/projetos/blackbox-kairo"
src="$k/areia-3d/folha"
ln -s "$PWD/clientes/blackbox-inovacao/fontes" "$t/fontes"
for rig in kairo-padrao-v2/kairo-padrao-v2 kairo-areia-rig-v7; do
  blender -b --factory-startup "$k/pecas/$rig.blend" --python-exit-code 1 -P "$src/render.py" -- "$t/artes"
done
(cd "$t" && node "$src/montar.cjs")
```
