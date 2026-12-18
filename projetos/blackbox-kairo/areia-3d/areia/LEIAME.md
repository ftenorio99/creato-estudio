# Areia que escapa · fluxo de areia

A versão 3 do arquivo Blender contém três malhas com chaves de forma absolutas. Reserva acompanha a parede do vidro e esvazia a partir da superfície. Cascata contém 290 partículas com trajetórias defasadas, aceleração, rebote e dispersão. Depósito forma uma encosta com inclinação constante até encostar na parede. As três usam o material Areia | framboesa.

O script integra o perfil interno para estimar a transferência de volume, com cinco quadros de atraso na base. A tabela de vazão acompanha o susto e os encaixes dos cartões. É uma animação procedural com trajetórias definidas no espaço do corpo. As inclinações e os saltos carregam a areia junto com o mascote. Não há simulação de colisão entre grãos.

## Reprodução

Em projetos/blackbox-kairo, com Blender 5.3.1 e os arquivos locais da versão anterior, use um destino novo.

```bash
t=$(mktemp -d)
blender -b --factory-startup pecas/kairo-areia-rig-v2.blend --python-exit-code 1 \
  -P areia-3d/areia/graos.py -- "$t/kairo-areia-rig-v3.blend"
```

Siga a [montagem vertical](../vertical/LEIAME.md) com o novo rig e oito amostras do Eevee nos planos ampliados. Para a [horizontal](../atuacao/LEIAME.md), reduza os PNGs ampliados para 640 × 810 e use a sequência completa com o montador horizontal. Em ambos os casos copie a faixa AAC da V3 horizontal. O detalhe quadrado acompanha o gargalo e usa a mesma duração.

Os vídeos, a capa e o Blender ficam no PC. As referências serviram para observar a queda e a formação do monte. Nenhum quadro delas entra no filme.
