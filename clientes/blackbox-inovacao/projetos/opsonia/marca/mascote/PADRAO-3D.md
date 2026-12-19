# Mascote 3D do opsonia

Modelo montado em 19/12/2026 pelo MCP do Blender a partir das medidas da folha de modelo v2 (1 unidade da folha = 5 mm; a cesta tem 74 cm de largura e cerca de 95 cm até o topo da alça). Os arquivos ficam no PC, em `projetos/blackbox-opsonia/pecas/`:

- `opsonia-mascote-v5.blend`: o padrão, na pose de descanso. Salve uma cópia por tomada; nunca salve por cima.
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
