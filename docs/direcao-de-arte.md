# Direção de arte e crítica

Duas etapas curtas que valem para toda receita: decidir o visual **antes** de gerar, e criticar os quadros **antes** de entregar. As duas são gratuitas. Servem para o resultado não sair com cara de modelo pronto.

## 1. Direção de arte (antes de gerar)
Escrever no `brief.md` do projeto, em cinco linhas:
1. **Uma ideia.** O que a pessoa deve lembrar depois de 3 segundos. Se precisar de "e", são duas peças.
2. **Cor.** A cor da marca do projeto em três tons (suave, médio, profundo) e os neutros. Nenhuma outra cor entra sem motivo.
3. **Tipografia.** A fonte da marca para títulos. No máximo dois tamanhos por quadro.
4. **Ritmo.** Quantas cenas, quanto tempo cada uma e onde está a pausa. Texto precisa de 1 segundo a cada 3 palavras.
5. **O que fica de fora.** Listar o que não entra: efeito, selo, segundo produto, terceira frase.

## 2. Crítica (antes de entregar)
Rodar `node ferramentas/quadros.mjs <projeto> <video.mp4>` e olhar a folha de quadros. Para imagem, olhar a própria peça em tamanho de celular.

Responder com sim ou não, e corrigir cada não:
- **Hierarquia:** dá para dizer em um segundo o que é mais importante em cada quadro?
- **Leitura:** todo texto tem contraste com o fundo e cabe no tempo em que fica na tela?
- **Produto:** está inteiro, na cor certa e idêntico à foto original? O modelo de vídeo não inventou detalhe?
- **Margens:** nada encosta na borda; texto dentro de 8% de margem.
- **Sobras:** existe algum elemento que pode sair sem fazer falta? Se sim, sai.
- **Consistência:** mesma cor, mesma fonte e mesmo alinhamento do começo ao fim?
- **Movimento:** cada animação tem uma razão (entrar, destacar, sair)? Nada se mexe só para se mexer.

## Sinais de "cara de IA" a evitar
- Degradê roxo com azul, brilho neon e vidro fosco sem motivo.
- Tudo centralizado, com o mesmo peso.
- Três frases onde uma resolve; adjetivos como "incrível" e "revolucionário".
- Ícones e emojis decorando o texto.
- Sombra em tudo e cantos muito arredondados.
- Movimento constante em todos os elementos ao mesmo tempo.

## Ferramentas de fora (opcionais)
O estúdio não depende de nenhuma. Se quiser uma segunda opinião automática sobre páginas e layouts, o Impeccable (Apache 2.0) tem comandos de crítica. Ele envia telemetria por padrão: desligar com `npx impeccable telemetry off` antes de usar. O Taste Skill (MIT) é voltado a sites e traz links de afiliado no material dele; aqui só as ideias foram aproveitadas.
