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
