# Narração

Duas vias. A escolhida para filmes de cliente é a do ElevenLabs; o Piper fica como rascunho grátis e offline.

## ElevenLabs pelo Higgsfield (padrão, pago)
Em 18/12/2026 o Fernando ouviu o slogan do kairo no Piper e achou que "não soa natural". Testamos três vozes prontas do ElevenLabs pelo Higgsfield e a **Helena** foi a escolhida.
- Modelo `text2speech_v2`, `variant: "elevenlabs"`, `voice_type: "preset"`, voz Helena `3c2b83c0-2e0a-5ae8-998a-a5fe71b7eccd`. Também testadas: Livia `984ddbed-83d3-5388-84ce-02fe6c24befa` e Andre `f1e8226e-2248-4d5f-b43c-0a79e9949dbf`.
- Custo: 0,15 crédito por frase curta (mínimo). Só com ok do Fernando para cada lote; os créditos do Higgsfield se renovam todo mês e não acumulam.
- Pela ferramenta: `node ferramentas/narrar.mjs <projeto> --texto "..." --voz helena` (ou `livia`, `andre`). Checa o teto, sai em `projetos/<projeto>/pecas/narracao-helena-vN.mp3` e registra o custo real. O catálogo de vozes fica em `config/modelos.json` (`tarefas.narracao.higgsfield.vozes`); a lista completa do Higgsfield sai de `higgsfield voices list`.
- Preço pela CLI em 18/12/2026: 0,003 crédito por caractere, mínimo de 0,15 (até 50 caracteres).
- Para a voz cair num momento do filme, use `--atraso <segundos>`. Ex.: o slogan do "Areia que escapa" aparece em 12,9 s, então a voz entra em 12,35 s.

# Narração local com o Piper

O Piper transforma texto em fala no próprio computador. Não tem custo, não pede conta e o texto não sai da máquina.

## Instalar (uma vez)
```bash
pipx install piper-tts
```

## Baixar uma voz em português (uma vez)
As vozes são arquivos `.onnx` com um `.onnx.json` ao lado. Ficam em `vozes/`, que não entra no Git (são dezenas de MB).
```bash
mkdir -p vozes && cd vozes
"$(pipx environment --value PIPX_LOCAL_VENVS)/piper-tts/bin/python" -m piper.download_voices pt_BR-faber-medium
```
O comando baixa do repositório oficial de vozes do Piper (huggingface.co/rhasspy/piper-voices). Outras vozes pt_BR aparecem na lista de lá; cada uma traz um MODEL_CARD com a licença.

## Usar
```bash
node ferramentas/narrar.mjs <projeto> --texto "Leve como o seu dia."
```
Sai `projetos/<projeto>/pecas/narracao-vN.wav` e a duração em segundos. Com mais de uma voz na pasta, escolha com `--voz vozes/arquivo.onnx`. `--ritmo 1.1` fala mais devagar; `0.9`, mais rápido.

## Estado dos testes
Testado em 16/12/2026 com o Piper 1.9.2 e a voz antiga `pt-br-edresson-low` (a única que deu para baixar no ambiente de teste). Em 18/12/2026 rodou no PC do Fernando: Piper 1.9.2 com `pt_BR-faber-medium`, frase do slogan do kairo em 2,23 s.
