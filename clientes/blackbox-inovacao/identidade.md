# Blackbox Inovação: identidade comum dos projetos

Vale para todo vídeo de um app da família. As marcas oficiais ficam em `github.com/ftenorio99/marcas`; as cópias usadas aqui estão em `projetos/<app>/marca/`. Cada projeto tem a sua `linha-editorial.md`, que é rígida e prevalece sobre este arquivo.

## Regras da família
- Nome do app sempre em caixa baixa, em Archivo ExtraBold (800). Rótulos, horas e números em JetBrains Mono.
- Cada app tem três tons (suave, médio, marca) em `projetos/<app>/marca/tokens.css`. O tom de marca vai no texto de destaque claro; o médio, no escuro.
- Raio de 4 px, fios de 1 px, sem sombra, degradê ou vidro fosco nas telas.
- A interface no vídeo segue o `docs/design.md` do próprio app (tema, fonte e cor de estado). A cor da marca aparece no final, junto do símbolo.

## Filme de app (15 s, 16:9)
O formato aprovado com o kairo e o skopia (18/12/2026), repetido no opsonia:
- Esquerda: rótulo em mono (índice ou data), fio e uma legenda curta por momento. Direita: a interface do app desenhada em código, com dados de exemplo.
- Uma virada de história a cada 2 s (grade de 120 BPM), para a música bater.
- O quadro 0 já mostra a interface: nada de tela vazia no começo.
- Final em 12 s: símbolo animado, nome, fio e slogan, no ar por 3 s.
- Trilha com percussão marcada. Se a música não fizer a queda ou o final no tempo, montar por trechos com `trilha editar`.

## Filmes prontos
| Filme | App | História |
| --- | --- | --- |
| `projetos/kairo/filmes/kairo-um-dia` | kairo | Um dia em 15 s: relógio das 07:00 às 22:00, captura em linguagem natural, lembrete, tarefas concluídas, ampulheta. |
| `projetos/skopia/filmes/skopia-painel` | skopia | O celular na mesa passa pelos painéis Hoje, Clima, Tarefas, Foco e Música, entra no modo noturno e fecha no símbolo. |
| `projetos/opsonia/filmes/opsonia-da-nota-a-lista` | opsonia | Da nota à lista: a nota é importada e conferida, o painel soma o mês, o café sobe 18%, o histórico do café mostra o preço em cada loja e o café entra na lista com o preço de referência. |
