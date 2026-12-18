# Clientes

Cada cliente do estúdio tem uma pasta aqui, com o que se repete entre os trabalhos dele: identidade, fontes, marcas dos produtos e filmes que já deram certo e servem de modelo.

```
clientes/<cliente>/
  cliente.json                 nome, onde fica a marca oficial e a lista de projetos
  identidade.md                o que é comum a todos os projetos do cliente
  fontes/                      fontes usadas nos filmes (licença livre)
  projetos/<projeto>/
    projeto.json               o que é, repositório, cores, tema e pasta de trabalho
    linha-editorial.md         regras rígidas: mensagem, slogan, voz, visual, movimento e som
    marca/                     símbolo, ícone e tokens.css (cópias da marca oficial)
    filmes/<filme>/            index.html (cena HyperFrames) + filme.json (fontes, arquivos, cortes e fim)
```

- Renderizar um filme: `npm run filme -- <cliente> <projeto> <filme>`. A cena e o vídeo vão para a pasta de trabalho do projeto (`pasta_de_trabalho` do `projeto.json`, ex.: `projetos/blackbox-kairo/`), como nas outras ferramentas. Sem argumentos, lista clientes, projetos e filmes.
- A linha editorial de cada projeto é rígida: toda peça segue o arquivo, e mudar uma regra é decisão do Fernando, registrada nele.
- Um filme novo para outro projeto do mesmo cliente começa copiando o filme mais parecido e trocando a interface, as legendas e o símbolo. Mantenha `cortes` e `fim` do `filme.json` iguais aos tempos da cena: a trilha usa esses números.
- Material de cliente (logos, fontes, textos) só entra aqui se o cliente autorizou o uso.
