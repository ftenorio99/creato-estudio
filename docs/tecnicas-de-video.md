# Técnicas de vídeo com IA

Guia do estúdio para escrever prompts de clipe (imagem para vídeo) e evitar gerações ruins. É a etapa mais cara do processo, então cada regra aqui existe para poupar uma tentativa.

Escrito com as nossas palavras a partir de guias públicos do blog do Higgsfield (lista no fim) e da nossa própria experiência com o Wan 3.0. Nada foi copiado. As regras valem para qualquer modelo, mas foram pensadas para o Wan 3.0 pelo Kie.

## 1. A imagem fixa a aparência, o texto fixa o movimento

A foto de partida já diz como o produto é. O prompt não precisa descrever a aparência de novo: ele precisa dizer **o que se move, como e onde termina**. Tudo que o prompt não diz, o modelo decide, e decide diferente a cada tentativa.

## 2. Ordem do prompt

Escreva como uma lista para uma equipe de filmagem, não como uma descrição bonita:

1. **Câmera:** onde está e se está parada ("static locked camera", "camera at eye level").
2. **Um movimento**, com direção e quantidade ("orbits 180 degrees to the right", "dolly-in from medium shot to close-up").
3. **Ritmo:** velocidade e o fim do movimento ("constant speed", "easing into a hold").
4. **O que não pode acontecer** com a câmera ("no zoom, no cuts, no camera shake").
5. **Sujeito e enquadramento** ("centered, same size in frame").
6. **Fundo** ("background stays the same", "natural parallax").
7. **Estado final** (como o último segundo deve ficar).
8. **Negativos gerais:** "No text, no logos, no extra objects".

Os efeitos de `config/efeitos.json` seguem essa ordem e servem de exemplo. São mais de 100, em 10 categorias, escritos sem amarrar a um modelo: `npm run efeitos` lista tudo e `npm run efeitos produto` lista uma categoria.

## 3. Vocabulário de câmera

| Termo | O que faz |
| --- | --- |
| pan | gira a câmera no lugar, para a esquerda ou a direita |
| tilt | gira a câmera no lugar, para cima ou para baixo |
| dolly in / out | a câmera anda para perto ou para longe; o fundo muda de perspectiva |
| zoom | só a lente muda, a câmera não anda; o fundo não muda de perspectiva |
| orbit | a câmera circula o sujeito, que fica no centro |
| tracking | a câmera acompanha um sujeito que anda, sempre à mesma distância |
| crane | a câmera sobe ou desce em arco |

Dolly e zoom parecem iguais numa foto, mas não em movimento. Escolha um e proíba o outro.

Lente e luz também ajudam: "shallow depth of field" (fundo desfocado), "one soft key light from the left" (uma luz, uma direção). Luz descrita de forma vaga muda a cada tentativa.

## 4. Regras que evitam defeitos

- **Uma ação por clipe**, com posição inicial e final. "Corre" é vago; "começa parado à esquerda e termina no centro" é claro.
- **Movimentos suaves e numa direção só.** Giros rápidos e câmera em várias direções deformam o produto.
- **Troque palavras de clima por ações visíveis.** Em vez de "dinâmico" ou "épico", diga o que se move e quanto.
- **Peça que o produto fique idêntico:** "keeps its exact shape, colors and details". Foi o que faltou no teste do tênis, quando o modelo inventou grãos de areia.
- **Poucas pessoas e poucos objetos.** Cada coisa a mais é mais uma chance de algo mudar sozinho.
- **Clipes curtos.** Erros acumulam com o tempo. Para algo longo, encadeie: o último quadro de um clipe vira o primeiro do próximo (`--ate`).
- **Mude uma coisa por vez** entre tentativas. Se mudar câmera, luz e cenário juntos, não dá para saber o que resolveu.
- **Teste primeiro o plano mais difícil**, em rascunho (480P), antes de gastar no resto.

## 5. Diagnóstico depois de um clipe ruim

- **O erro muda a cada tentativa?** É o prompt: falta algum detalhe que o modelo está inventando. Ache esse detalhe e escreva-o.
- **O erro se repete igual?** É limite do modelo ou de configuração. Mude a abordagem (outro efeito, outro quadro inicial) em vez de insistir.
- Use `npm run quadros -- <projeto> <clipe.mp4>` para ver o clipe em quadros e apontar o problema.

## 6. Efeitos com dois quadros

O Wan 3.0 aceita o primeiro e o último quadro (`--ate`). É assim que se fazem transformações e transições: o `imagem-editar` cria o último quadro a partir da mesma foto (troca de fundo, de cor, de roupa) e o prompt descreve um movimento contínuo que liga os dois. Mantenha o enquadramento igual nos dois quadros; quanto mais diferentes, mais o modelo inventa no meio.

## 7. Vários ângulos da mesma foto

Antes de pagar um clipe, dá para tirar outras tomadas da foto aprovada com o modelo de edição: `npm run angulos -- <projeto> <foto> --angulos tres-quartos,close,de-cima --sujeito "the white sneaker"` (cerca de US$ 0,02 cada). O prompt tem cinco blocos: **trava da referência** (mesmo produto, mesma luz, mesma sessão, só a câmera muda), **câmera** (posição, lente, enquadramento), **luz** (mesma direção da original), **acabamento** e **evitar**. A trava é o que mantém o produto idêntico. Estrutura vista no guia "20 ângulos de câmera" (Human Academy); os textos do catálogo `config/angulos.json` são nossos e pensados para produto.

Serve para duas coisas: mais tomadas no vídeo promo sem pagar clipe, e o último quadro (`--ate`) dos efeitos de transição, com enquadramento travado.

## 8. O que os testes já mostraram

Primeiro lote real, em 17/12/2026 (pelo Higgsfield, foto do tênis na praia):

- **Ângulos:** três quartos e de cima saíram bons. Close e contrapicado voltaram quase iguais à foto: quando a mudança pedida é pequena, o modelo de edição devolve a mesma imagem. Por isso a trava agora exige enquadramento "claramente diferente" e esses dois ângulos pedem mudanças grandes. O modelo também pode inventar texto em etiquetas (palmilha): conferir.
- **Órbita:** ótima. Meia volta limpa, produto idêntico, fundo com paralaxe.
- **Giro:** girou, mas o tênis saiu do chão e flutuou. O prompt agora manda a sola ficar no chão.
- **Faixa de luz:** não apareceu faixa nenhuma; o modelo escureceu a cena e aproximou a câmera. Esse efeito precisa de foto com fundo escuro ou de estúdio.

Segundo lote, com os prompts corrigidos:

- **Close** e **contrapicado:** agora mudam de verdade o enquadramento. Pedir mudança grande resolveu.
- **Giro:** a sola ficou no chão, mas no meio da volta apareceu um "fantasma" translúcido por um instante. Conferir os quadros antes de usar.
- **Transição com dois quadros** (foto original até o ângulo três quartos): chegou exatamente no último quadro, com movimento suave. É o jeito mais confiável de controlar onde o clipe termina: gerar o ângulo antes (barato) e passar em `--ate`.

## 9. Efeitos que saem melhor em código

Alguns efeitos populares não precisam de IA: colagem com vários quadros, cópias do sujeito recortado deslizando em camadas, janelas de interface, linhas de rastreio, partículas e fragmentos. Saem de graça no HyperFrames com o recorte do `recortar-fundo`, e sem defeitos de geração. São candidatos a novos modelos de cena.

## Fontes

Guias lidos em dezembro de 2026 (conteúdo do Higgsfield, todos os direitos deles; aqui só as ideias, reescritas):

- How to Control Camera Movement, Angles, and Lens in AI Video: https://higgsfield.ai/blog/ai-video-camera-control
- Why Your AI Video Doesn't Follow the Prompt: https://higgsfield.ai/blog/ai-video-prompt-mistakes
- How to Avoid Distortions in AI Videos: https://higgsfield.ai/blog/how-to-avoid-distortions-ai-videos
- Galeria de efeitos (só como inspiração de quais efeitos existem): https://higgsfield.ai/ai/video/effects

Material da Human Academy enviado pelo Fernando (lista de nomes e descrições resumidas; prompts reescritos por nós):

- 100 comandos criativos (efeitos de clipe)
- 20 ângulos de câmera (estrutura de prompt em cinco blocos)
- 112 códigos para imagem (vocabulário em `docs/direcao-de-arte.md`)
