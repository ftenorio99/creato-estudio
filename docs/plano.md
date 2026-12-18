# Plano: Estúdio Creato no Claude Code

Status: **fases 0 a 4 concluídas** (16 e 17/12/2026); fase 5 pendente. O estado atual, com o que mudou em relação a este plano, está em [estado.md](estado.md).

> Mudanças depois do plano: o provedor escolhido foi o Kie (não o Replicate); o estúdio deixou de ser só pessoal e passou a atender clientes (`clientes/`, decidido em 18/12/2026); entraram animatic, trilha sincronizada e filme de app.

## O que é
Um repositório no seu computador que o Claude Code usa como estúdio. Você pede, por exemplo, "faz um promo de 15 s desse tênis em 9:16". O Claude então:
1. Gera as peças com IA paga por uso (imagens e, quando valer, um clipe curto).
2. Monta o vídeo em código com HyperFrames.
3. Finaliza com FFmpeg.
4. Mostra o resultado e quanto gastou.

Sem login, sem assinatura, sem servidor. Começou só para você; desde 18/12/2026 também produz para clientes, cada um com a sua pasta em `clientes/`.

## Princípios (vão para o AGENTS.md do estúdio)
Este é o método do vídeo do AdMuse, sem os fornecedores dele.
1. **Nada é sobrescrito.** Cada geração ou edição vira um arquivo novo, com versão (v1, v2...) e o "pai" registrado.
2. **Todo gasto é anotado.** Cada chamada paga grava modelo, preço estimado e arquivo gerado no `custos.jsonl` do projeto.
3. **Teto de gasto.** Um limite mensal em `config/limites.json` (sugestão: US$15). Antes de passar de US$1 numa tarefa, o Claude pergunta.
4. **Itera barato, paga caro uma vez.** Explorar em imagem (centavos); vídeo generativo só no que já foi aprovado.
5. **Tudo que dá para fazer de graça, roda local.** Recorte, redimensionamento, texto, montagem, legenda, áudio e render.
6. **Provedor trocável.** Os modelos ficam num arquivo de configuração. Trocar o Replicate pelo fal ou por um pod ComfyUI não muda as receitas.
7. **Planejar → você aprova → construir → provar.** Vale para mudanças no próprio estúdio. Para gerar conteúdo, basta pedir.

## Estrutura
```
creato-estudio/
  AGENTS.md              regras acima + como usar cada ferramenta
  config/
    modelos.json         qual modelo usar para cada tarefa, e o preço
    limites.json         teto mensal, limite por tarefa
  ferramentas/           scripts pequenos (Node/TypeScript)
    imagem-gerar         texto+foto → N conceitos
    imagem-editar        edição livre, trocar fundo, remover objeto
    recortar-fundo       local e grátis (rembg)
    formatos             1:1, 4:5, 9:16, 16:9 (recorte inteligente, local)
    titulo               texto sobre a imagem (local)
    video-gerar          imagem → clipe de 5 a 10 s (API)
    narrar               texto → voz em pt-BR
    finalizar            FFmpeg: junta, música, volume padrão, MP4
    custos               resumo do gasto do mês
  receitas/              skills próprias do estúdio
    anuncio-imagem/      foto do produto → anúncios prontos em vários formatos
    promo-video/         anúncio aprovado → vídeo curto com texto e música
    explicativo/         roteiro → vídeo explicativo em motion graphics
  modelos-de-cena/       composições HyperFrames reutilizáveis
  projetos/
    <nome>/
      brief.md           o que você pediu
      pecas/             entradas e imagens geradas (com versões)
      cenas/             composição HyperFrames
      saida/             MP4 e imagens finais
      custos.jsonl
```

## Ferramentas escolhidas
| Função | Escolha | Custo | Por quê |
|---|---|---|---|
| Geração e edição de imagem | Replicate: Seedream 5 Flash (volume), Nano Banana 2.1 (edição e consistência) | US$0,02 a 0,04 por imagem | Pré-pago, sem assinatura, mais barato em vários modelos |
| Clipe generativo | Replicate: LTX-2.5 Fast (rascunho, com áudio), Wan 3.0 (final), Kling/Seedance só se precisar | US$0,15 a 0,35 por clipe de 5 s | Ver o comparativo de custos |
| Recorte de fundo | rembg/BiRefNet local | Grátis | Roda em CPU |
| Formatos e texto | sharp local | Grátis | |
| Montagem de vídeo | **HyperFrames** (Apache 2.0) + skills oficiais | Grátis | Sem React, com checagem visual pelo agente. Remotion fica como alternativa |
| Animação | GSAP (já usado pelo HyperFrames) | Grátis | |
| Voz pt-BR | Piper (local, vozes pt_BR) | Grátis | Se a qualidade não agradar, uma voz paga por uso via API |
| Finalização | FFmpeg | Grátis | |
| Revisão visual | impeccable (`critique`/`audit`), opcional | Grátis | |

**Provedores (trocáveis pela configuração):**
- **Kie.ai (principal, barato).** Revendedor com preços menores (Wan 3.0 a US$0,04/s; Nano Banana 2.1 a US$0,02) e créditos que não expiram. A confiabilidade é menor: avaliação 2,1/5 no Trustpilot, com 16 avaliações e queixas de tarefas travadas em 99%. Usar com recargas pequenas.
- **OpenRouter (reserva confiável).** Repassa o preço oficial dos fabricantes (Wan 3.0 a US$0,10/s em 720p; Veo 3.1 Lite a US$0,03/s; Kling 3 a US$0,084/s), é estável e tem API assíncrona com o custo informado em cada job. A mesma chave dá acesso a modelos de texto, útil para escrever roteiros e legendas.
- **Replicate (opcional).** Só se algum modelo for mais barato lá (ex.: LTX-2.5 Fast a US$0,03/s).
- Regra da ferramenta: tenta no Kie; se travar ou falhar, refaz no OpenRouter sozinha e registra o custo.

**Evitar:** HyperFrames Studio (o app hospedado da HeyGen tem plano Pro de US$25/mês). Vamos usar só o framework aberto, a CLI e as skills.

## Fases
**Fase 0: fundação (cerca de 1 sessão).**
- Criar o repositório, o AGENTS.md, a configuração e os limites.
- Instalar as skills do HyperFrames.
- Script de custos e a chave do Replicate no `.env`.
- Confirmar os nomes exatos dos modelos no Replicate.
- Gasto: US$0.

**Fase 1: motor de imagem.**
- Gerar, editar, recortar fundo, formatos e título. Receita `anuncio-imagem`.
- Teste: uma foto de produto vira 4 conceitos, uma edição, 3 formatos e um título.
- Gasto do teste: cerca de US$0,50.

**Fase 2: motor de vídeo por código.**
- 2 ou 3 modelos de cena HyperFrames (promo 9:16, 1:1 e 16:9), narração local, música e finalização FFmpeg. Receita `promo-video`.
- Teste: as imagens da fase 1 viram um promo de 15 s.
- Gasto: US$0.

**Fase 3: clipe generativo.**
- Ferramenta `video-gerar`, com o clipe encaixado como cena dentro do promo.
- Teste: 1 rascunho em LTX e 1 final em Wan.
- Gasto: cerca de US$0,60.

**Fase 4: receita `explicativo`.** Roteiro → vídeo explicativo só em motion graphics. Gasto: US$0.

**Fase 5 (depois): painel visual.** Adaptar a interface do OpenStudio (MIT), sem login, créditos nem Trigger. Ela lê `projetos/` e chama as mesmas ferramentas.

**Opcional: adaptador ComfyUI** em pod RunPod ou Vast, para lotes ou workflows especiais.

Gasto total estimado para construir e testar tudo: **menos de US$3** em geração, mais o crédito inicial no Replicate (sugestão: US$10, que vale por 1 ano).

## Onde roda e o que eu preciso de você
- **Construção:** eu monto e testo aqui na nuvem e publico num repositório privado no seu GitHub. Você clona e usa no seu PC com o Claude Code.
- **No seu PC:** Node 22 ou mais recente, FFmpeg, Git e Chrome/Edge (o HyperFrames renderiza pelo navegador). Não precisa de GPU.
- **Preciso de:**
  1. Seu sistema operacional (Windows, Mac ou Linux), para eu escrever os passos de instalação certos.
  2. Autorização para criar o repositório privado `creato-estudio` no seu GitHub.
  3. Uma conta no Replicate com crédito pré-pago, e a chave (token) guardada só no seu `.env`. Nos testes daqui eu te peço a chave de forma segura, ou rodo os testes pagos no seu PC.
