# Produção 3D de mascotes no Blender

Use este roteiro quando a peça pedir a versão 3D de um mascote. A direção de arte, o storyboard e a folha de modelo aprovados continuam sendo as referências. A ordem abaixo foi exercitada no Opsonia v6, na tomada em que ele pega e solta a caixa de leite.

## Preparar a tomada

1. Abra o modelo padrão apontado pelo projeto ou a cena da tomada existente. Salve uma cópia versionada antes de editar. Mantenha as ações do modelo, o ritmo do storyboard e as duas áreas de enquadramento como referência.
2. Identifique as peças com função na cena. Para uma preensão, identifique o objeto manipulado, a palma, os dedos relevantes, a borda da abertura e o interior. Confira a origem e o pivô de cada um.
3. Marque os quadros de aproximação, primeiro toque, transporte, último toque e destino. Coloque a abertura e a rota do objeto na mesma vista antes de interpolar. Use o espaço local do recipiente quando ele se mover ou inclinar.
4. Atualize a trajetória em duas passagens. Leia as poses e transformações originais antes de inserir chaves. Depois, grave as novas chaves e confira os quadros entre elas. Assim uma correção intermediária não altera a referência das correções seguintes.

## Testar e revisar

- Na câmera do filme, procure a leitura de mão fechando, peso durante o levantamento e separação legível na soltura.
- Em uma câmera alta, de três-quartos ou de perfil, confira o intervalo entre a mão e a peça e a folga ao redor de toda a abertura. Use o mesmo enquadramento de inspeção no antes e depois. Confira a aproximação e a soltura em quadros consecutivos.
- Quando a peça deve entrar num recipiente, inspecione a malha interna. Um volume sólido que servia para escurecer o interior pode atravessar o objeto numa tomada de perto. No piloto, um recorte no núcleo escuro abriu espaço para a caixa na cópia da cena.
- Conte as sobreposições das malhas avaliadas pelo Blender para localizar passagens suspeitas. Interseções com uma borda ou parede pedem revisão. Sobreposição com a mão depende da pose e pode representar encaixe, penetração ou faces quase coplanares. A lista de quadros indica onde olhar. Ausência de interseção também pode significar que as superfícies ficaram separadas. A medição é por quadro inteiro e não mede força ou profundidade.
- Antes de um render completo, faça uma folha com as poses de contato e verifique a ação em 16:9 e 9:16 se a peça tiver os dois formatos. Renderize os quadros de diagnóstico em tamanho reduzido. Confira a leitura no tamanho de entrega antes de aprovar o plano.

### Medir no MCP do Blender

Abra a cena numa sessão do rust-blender-mcp em modo protegido. Passe este cabeçalho e o conteúdo de [contatos.py](blender/contatos.py) em uma única chamada de execução. Ajuste os nomes e o intervalo para a cena em uso.

```python
objeto_movido = 'Leite'
referencias = ['Mao.D', 'Polegar.D', 'Borda', 'Alca', 'Nucleo']
primeiro_quadro = 65
ultimo_quadro = 286
```

O fragmento lê a geometria avaliada em coordenadas de mundo, inclusive modificadores e poses, e restaura o quadro inicial da sessão. Ele imprime a quantidade de quadros e as faixas de sobreposição para cada objeto. Nenhum arquivo é salvo pelo fragmento. Use referências que possam ser convertidas em malha e divida intervalos longos por fase para facilitar a leitura.

## Registrar a entrega

Guarde os quadros de inspeção, o intervalo avaliado, os problemas encontrados e o que foi corrigido. Anote os desvios que ainda precisam de ação. Associe cada cópia ao arquivo de origem. Os arquivos .blend, renders e caches de cliente ficam na pasta de trabalho do projeto.

## Referências

- [Workflow modular de Stefan 3D AI](https://www.youtube.com/watch?v=onGjG6bxBIk&t=513s)
- [Referência de movimento e rig não humanoide](https://www.youtube.com/watch?v=h_mR2BRibZ8&t=383s)
