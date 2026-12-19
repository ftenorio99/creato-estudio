# Mascote 3D do opsonia

Modelo montado em 19/12/2026 pelo MCP do Blender a partir das medidas da folha de modelo v2 (1 unidade da folha = 5 mm; a cesta tem 74 cm de largura e cerca de 95 cm até o topo da alça). Os arquivos ficam no PC, em `projetos/blackbox-opsonia/pecas/`:

- `opsonia-mascote-v6.blend` é o padrão para as próximas cenas. Faça uma cópia por tomada.
- `opsonia-folha-v1.blend` reúne as 30 vistas da folha 3D nos quadros 0–29.
- `opsonia-leite-anim-v2.blend` é a atuação de “O leite mais caro”, com corredor, luz e embalagem.
- `opsonia-mascote-v5.blend`: base original em pose de descanso.
- Versões anteriores, para consulta: v2 (alça e borda grossas, como a folha 2D), v3 e v4 (afinadas aos poucos, com a borda ainda saliente).
- `opsonia-mascote-v1.blend`: o mesmo modelo salvo por engano na pose de teste (contente, dando tchau). Não usar como base.

## Forma
- Corpo: as três ripas da folha (a do meio com 56 de largura, vãos de 8) num casco de planta arredondada. A ripa de cada ponta dá a volta pela lateral até a traseira, então de perfil aparece uma ripa só, sem coluna a mais.
- Os vãos são ranhuras com o material `Opsonia Vao` (#0f1215). Um núcleo escuro (`Nucleo`) aparece na faixa entre as ripas e a borda e embaixo, entre as ripas e os pés, como os vãos do símbolo.
- Borda e alça na espessura da parede da cesta, como numa cesta de verdade (decisão do Fernando em 19/12): tubos de 2,2 cm de raio. A borda fica em cima da parede, rente às ripas, com o centro a 49,7 cm do chão; a alça é um arco de 35 cm de raio que desce reto para dentro da borda.
- Diferença do símbolo 2D: lá a borda é mais larga que as ripas e grossa. Em 3D ela pesava demais e foi afinada e assentada na parede (v2 a v5); o símbolo oficial do final dos filmes não muda.
- Cores de `marca/simbolo-escuro.svg` (alça, borda, braços e pés #d6e6fb; ripas #7da7ee; rosto #17234e), convertidas para linear.
- O rosto fica preso na ripa do meio. Diferente da folha 2D, ele não passa para a ripa de fora no perfil: em 3D, de perfil, o rosto some de lado, como num objeto de verdade.

## Rig (`opsonia | Controles`)
Peças rígidas presas aos ossos (sem pesos de pele). Os ossos apontam para cima, então a escala Y do osso é a altura no mundo.
- `Raiz`: move o mascote inteiro. `Pe.E` e `Pe.D`: os pés.
- `Corpo`: escala Y comprime e estica (compensar X e Z para manter o volume, como na folha).
- `Alca`: girar no Z local balança a alça de lado; mover para cima a levanta (contente, surpreso); para baixo, cansado.
- Braços com IK de dois ossos: mover `Pulso.E` e `Pulso.D` (o alvo) e, se preciso, `Guia.E` e `Guia.D` (para onde o cotovelo aponta). Polos calibrados em 155° e 25°.
- `Olho.E` e `Olho.D`: escala Y fecha o olho (piscada, cansado, dormindo).
- `Sobrancelha.E` e `Sobrancelha.D`: mover e girar.
- Boca: formas `Contente`, `Surpreso`, `Preocupado`, `Curioso` e `Dormindo`, com os mesmos números da folha 2D (largura, arco de cima, arco de baixo).

## Testado
- Pose de tchau com o IK, piscada, compressão do corpo e alça inclinada: as peças seguem os ossos e voltam ao lugar ao zerar a pose.
- Render no Eevee, 800 px, em cerca de 1 s.
- A iluminação de estúdio do MCP deixa a alça e a borda quase brancas: no filme, acertar a luz para o #d6e6fb continuar azul-claro.

## Usar a V6 no Blender

Abra uma cópia de `opsonia-mascote-v6.blend`. Selecione a armadura `opsonia | Controles` e abra o Editor de ações. A pose inicial é neutra. As vinte ações com prefixo `opsonia |` incluem dez expressões e dez poses ou gestos. Andar vai de 0 a 30, Acenar de 0 a 41 e Pular de 0 a 31. As demais são poses no quadro zero. Cada ação guarda o corpo inteiro. Duplique a ação antes de editar e use os canais específicos se quiser combinar um gesto com outro rosto.

As propriedades personalizadas da armadura controlam cinco formas da boca, com valores de 0 a 1. Os olhos e as sobrancelhas usam os ossos originais. Os três itens Leite, Maçã e Pão também ficam na armadura. Em zero eles somem. Em um ficam no tamanho da pose Com compras. A pose Segurar deixa as mãos livres para você posicionar um objeto.

A cesta tem 19 ossos. Os círculos nos pulsos e nas guias servem para posicionar as mãos e orientar a dobra dos cotovelos. Os polegares acompanham as mãos. A iluminação da V6 foi ajustada para fundo escuro, mantendo o azul da alça e da borda. O desenho da marca na tela final continua sendo o oficial.

Na cena do leite, o balanço da alça combina a atuação original com uma mola amortecida calculada a partir da aceleração e inclinação da cesta. A caixa segue a posição da mão durante a pega. A trajetória foi gravada quadro a quadro, com a restrição antiga desativada para evitar o deslocamento duplo. A queda usa as chaves de animação da cena. Em outra tomada os movimentos da alça e da embalagem precisam ser adaptados.

Os vídeos, a folha e os recortes ficam em `projetos/blackbox-opsonia/saida` no PC. O pacote Blender também inclui o arquivo da folha e a cena do filme. Os comandos de reprodução estão em [3d/LEIAME.md](3d/LEIAME.md).
