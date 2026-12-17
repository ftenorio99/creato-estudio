# creato

Estúdio criativo pessoal no Claude Code. Você pede uma peça, a IA gera imagens e clipes por API paga por uso, e o código monta o vídeo com HyperFrames e FFmpeg. Sem assinatura.

<img src="marca/creato-logo.svg" alt="creato" height="48">

## Estado
Fases 0, 1 e 2: controle de custos, ferramentas de imagem (gerar, editar, recortar fundo, formatos e título) e vídeo por código (promo com HyperFrames, narração local com o Piper e som com o FFmpeg). A fase 3 acrescenta o clipe generativo (imagem para vídeo com o Wan 3.0, pago por segundo), ainda sem teste com chave real.

- Plano: [docs/plano.md](docs/plano.md)
- Regras do agente: [AGENTS.md](AGENTS.md)
- Identidade visual: [marca/](marca/) e [docs/linha-editorial.md](docs/linha-editorial.md)

## Primeiros passos
```bash
npm install          # instala a CLI do HyperFrames e o sharp
pipx install "rembg[cpu,cli]"  # recorte de fundo local (opcional)
npm run skills       # instala as skills do HyperFrames para o Claude Code
cp .env.example .env # depois preencha as chaves
npm test             # confere as ferramentas
npm run custos       # mostra o gasto do mês
```

## Requisitos no computador
Node 22.19 ou mais recente, FFmpeg, Git e Chrome ou Chromium. Não precisa de GPU.

## Chaves
Copie `.env.example` para `.env` e preencha. O `.env` não vai para o Git.
