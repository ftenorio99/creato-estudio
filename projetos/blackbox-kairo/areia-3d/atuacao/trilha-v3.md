# Areia que escapa · filme 3D com a trilha original

O filme completo está em `saida/areia-que-escapa-3d-v3.mp4`. O vídeo vem da V2 do Blender. O MP3 original fica em `pecas/areia-que-escapa-trilha-original-v1.mp3`. A versão sem som e a música baixada foram preservadas.

A faixa do histórico do Higgsfield corresponde ao storyboard nos instrumentos, na duração e na sequência musical. A marimba abre o filme, a percussão acelera com a queda dos cartões, a música acalma quando eles se organizam e o último acento acompanha o giro. A consulta e a montagem local não consumiram créditos.

## Reprodução

Na raiz do repositório, com os arquivos locais disponíveis, rode os comandos abaixo. A saída de conferência vai para uma pasta temporária nova.

```bash
set -eu
tmp=$(mktemp -d)
p=projetos/blackbox-kairo
m=areia-que-escapa-trilha-original-v1.mp3
v=areia-que-escapa-3d-v2.mp4
npm run trilha -- conferir blackbox-kairo "$v" "$m"
ffmpeg -n -i "$p/saida/$v" -i "$p/pecas/$m" \
  -map 0:v:0 -map 1:a:0 -c:v copy \
  -af 'atrim=start_sample=1105,asetpts=PTS-STARTPTS,aresample=48000,atrim=end_sample=720000,volume=0.7dB' \
  -c:a aac -b:a 256k -t 15 -movflags +faststart "$tmp/filme.mp4"
ffmpeg -hide_banner -nostats -i "$tmp/filme.mp4" -vn -af ebur128=peak=true -f null -
echo "$tmp/filme.mp4"
```

## Conferência

- A grade do MP3 indicou 119,89 BPM, com três viradas no começo de compasso. Foram removidas 1.105 amostras iniciais a 44,1 kHz, aproximadamente 25 ms, sem alterar o andamento. A cauda já chega ao silêncio no fim do filme.
- A detecção livre do AAC também encontrou um pulso de 80 BPM. Usando os 120 BPM do roteiro como referência, a grade do AAC marcou 4,00, 8,00 e 12,01 s. A inspeção da energia em janelas de 1 ms confirmou os três ataques a menos de 10 ms dos cortes.
- A medição do MP4 deu −16,0 LUFS integrados e pico verdadeiro de −1,0 dBTP. As duas faixas começam em zero e duram 15 s. O SHA-256 do fluxo H.264 é idêntico ao da V2.
