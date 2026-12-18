# kairo · mascote V2

Proposta para revisão, filha da [folha V1](../../clientes/blackbox-inovacao/projetos/kairo/marca/mascote/folha-de-modelo.html) e do símbolo oficial. A V1 continua sendo usada em “Areia que escapa”. O símbolo do app e a linha editorial permanecem intactos.

## Arquivos para uso

- Abra `saida/kairo-3d-v2.html` no navegador para comparar os modelos, girar e ampliar sem conexão. O Tripo aparece de frente graças a uma rotação de 90° aplicada só na visualização.
- A folha em `saida/kairo-folha-v2.png` mostra as oito expressões em desenho plano e três vistas 3D.
- Use `pecas/kairo-neutro-v2.svg` na interface. Os outros sete SVGs seguem os nomes das expressões da V1. Os PNGs têm fundo transparente.
- Para 3D, use `pecas/kairo-mascote-v2.glb` ou abra `pecas/kairo-mascote-v2.blend` no Blender 4.3. O modelo está em pose neutra, com 35 objetos e sem esqueleto. No Blender, o acabamento do vidro varia com a luz. O GLB usa transparência simples para mostrar a areia.

## Origem

1. A folha de modelo V1 enviada pelo Fernando serviu de referência para `pecas/mascote-higgsfield-v2.png`, gerada com Seedream 5.5. A sequência do filme serviu de referência para gestos e cores.
2. O Tripo HD 2.5 gerou `pecas/mascote-tripo-v2.glb` a partir desse PNG. O original tem um material opaco, areia pintada e manchas laterais. Ele usa compressão Meshopt.
3. Os SVGs e a malha final foram desenhados localmente com base na V1 e nos estudos acima. O vidro e a areia ganharam geometrias separadas. As tampas mantêm 140 unidades de largura, com os braços ligados aos bulbos e as sobrancelhas dentro da área do rosto.
4. Os dois lançamentos em `custos.jsonl` registram estimativas em dólares para controle interno. O saldo do Higgsfield diminuiu em 1 crédito. A [tabela do Tripo](https://github.com/Tripo-Developer/Tripo-Studio-MCP/blob/main/skills/tripo-studio-mcp/references/credit-rules.md) indica 15 créditos pela malha e 10 pela textura padrão. O conector não confirma o débito final.

## Reprodução local

Os binários, a folha exportada e o visualizador ficam fora do Git. Em uma cópia limpa com as dependências do estúdio instaladas, execute nesta pasta para reproduzir os SVGs, PNGs, o GLB refinado e o arquivo Blender.

```sh
mkdir -p pecas
node mascote-v2.mjs
uv run --no-project --python 3.11 --with 'numpy<2' --with bpy==4.3.0 python modelo-v2.py "$PWD/pecas" 1440
```

Abra `folha-v2.html` depois de gerar as peças. Os dois scripts recusam sobrescrita. Para uma próxima edição, crie uma nova versão e registre sua origem. Nenhum dos scripts usa créditos.
