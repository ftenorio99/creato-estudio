# kairo · modelo padrão 3D V2

Para novos vídeos, abra **kairo-padrao-v2.blend** e salve uma cópia. O modelo abre em pose neutra com três segundos de areia caindo com o corpo parado. Use o arquivo **kairo-areia-rig-v7.blend** para consultar a atuação original de 15 segundos, com expressões e simulação já sincronizadas.

- Em Pose, mova Raiz e Corpo. Pulso e Guia controlam as mãos e a dobra dos cotovelos. Pe e Dedo permitem ajustes individuais.
- No Editor de ações, escolha uma ação com prefixo kairo. Há cinco ações prontas, Andar, Apontar, Acenar, Comemorar e Pular e girar.
- Em Cena → Propriedades personalizadas, anime os controles faciais de 0 a 1. Todos em zero dão o rosto neutro. Combine piscar e olhar baixo com uma expressão de cada vez.
- Vazão regula o fluxo entre 1 e 5,1. Acelerar areia varia de 0 a 1, chegando a 1,6 vez o tempo real. Use zero nos saltos.
- A areia gravada não se recalcula ao arrastar a linha do tempo. Depois de editar o movimento, a vazão ou a duração, salve a cena e rode o comando abaixo na pasta do modelo. Escolha um nome novo para a saída. Use 30 fps e até 900 quadros por tomada.

```bash
blender -b cena.blend --python-exit-code 1 -P recalcular-v1.py -- cena-areia-v1.blend
```

O cálculo local usa Blender 5.3.1 e graos-v1.so para Linux x86-64. Mantenha a biblioteca ao lado do script. Para recompilar em uma pasta nova, use `zig cc -O3 -shared -fPIC graos-v1.c -lm -o graos-v1.so`. O modelo gravado pode ser aberto sem essas ferramentas.
