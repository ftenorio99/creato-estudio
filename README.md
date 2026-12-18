# creato

Estúdio criativo no Claude Code, para uso próprio e para clientes. Você pede uma peça, a IA gera imagens e clipes por API paga por uso, e o código monta o vídeo com HyperFrames e FFmpeg. Sem assinatura.

<img src="marca/creato-logo.svg" alt="creato" height="48">

## Estado
Fases 0 a 4 prontas: controle de custos, imagem (gerar, editar, ângulos, recorte, formatos e título), clipe generativo (Wan 3.0, com 108 efeitos prontos), vídeo por código (promo com animatic e preço, explicativo, produto em 3D, filme de app), som (narração local, trilha sincronizada e finalização) e crítica (folha de quadros e Impeccable). O estúdio também organiza clientes e projetos, cada projeto com a sua linha editorial. Falta a fase 5, o painel visual. Detalhes em [docs/estado.md](docs/estado.md).

- Plano: [docs/plano.md](docs/plano.md)
- Regras do agente: [AGENTS.md](AGENTS.md)
- Identidade visual: [marca/](marca/) e [docs/linha-editorial.md](docs/linha-editorial.md)
- Clientes e projetos (identidade, linha editorial e filmes aprovados): [clientes/](clientes/LEIAME.md)

## Primeiros passos
```bash
npm install          # instala a CLI do HyperFrames e o sharp
pipx install "rembg[cpu,cli]"  # recorte de fundo local (opcional)
npm run skills       # instala as skills do HyperFrames para o Claude Code
cp .env.example .env # depois preencha as chaves
npm install -g @higgsfield/cli && higgsfield auth login  # provedor padrão das ferramentas pagas
higgsfield workspace list   # e depois: higgsfield workspace set <id>
npm test             # confere as ferramentas
npx impeccable telemetry off  # uma vez: desliga a telemetria do Impeccable
npm run filme        # lista clientes, projetos e filmes guardados
npm run custos       # mostra o gasto do mês
```

## Requisitos no computador
Node 22.19 ou mais recente, FFmpeg, Git e Chrome ou Chromium. Não precisa de GPU.

## Chaves
Copie `.env.example` para `.env` e preencha. O `.env` não vai para o Git.
