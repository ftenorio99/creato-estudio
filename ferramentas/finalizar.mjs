#!/usr/bin/env node
// Finaliza um vídeo de saida/: junta narração e música (das peças), acerta o volume e grava uma versão nova. Usa o FFmpeg do PC, sem custo.
// Com narração e música juntas, a música abaixa sozinha enquanto a voz fala (sidechain).
// Uso: node ferramentas/finalizar.mjs <projeto> <video-em-saida> [--narracao narracao-v1.wav] [--musica trilha-v1.mp3] [--volume-musica 0.2] [--atraso 0.4]
import { spawnSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { join, basename } from 'node:path';
import { RAIZ, validarNome, pastaPecas, acharPeca, proximaVersao, baseDe, lerArgs, ehPrincipal } from './lib/pecas.mjs';

function executar(bin, args) {
  const r = spawnSync(bin, args, { encoding: 'utf8' });
  if (r.error?.code === 'ENOENT') throw new Error(`${bin} não instalado: instale o FFmpeg (sudo apt install ffmpeg)`);
  return r;
}

export function duracaoDe(caminho, rodar = executar) {
  const r = rodar('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', caminho]);
  const d = Number(r.stdout?.trim());
  if (r.status !== 0 || !(d > 0)) throw new Error(`Não consegui ler a duração de ${basename(caminho)}`);
  return d;
}

// Monta os argumentos do FFmpeg. Função pura, para poder ser testada sem rodar nada.
// Sem `ganho`, monta a passada de medição (ebur128, sem gravar arquivo). Com `ganho`, a passada final: ganho fixo + limitador.
// Ganho fixo em vez de loudnorm de uma passada, que "bombeia" o volume de músicas com picos e silêncios.
export function argumentos({ video, narracao, musica, duracao, volumeMusica = narracao ? 0.2 : 1, atraso = 0.4, destino, ganho }) {
  const args = ['-v', 'error', '-i', video], filtros = [], mix = [];
  let n = 1;
  if (narracao) {
    args.push('-i', narracao);
    // Com música, a voz também vira "chave" do abafador: a trilha baixa só enquanto alguém fala.
    // A voz vira estéreo antes da mistura: narração mono na frente deixava o vídeo inteiro mono (prova de 18/12).
    filtros.push(`[${n}:a]adelay=${Math.round(atraso * 1000)}:all=1,apad,aformat=channel_layouts=stereo${musica ? ',asplit=2[voz][chave]' : '[voz]'}`); mix.push('[voz]'); n++;
  }
  if (musica) {
    // A música repete até cobrir o vídeo, fica baixa e some no último segundo.
    args.push('-stream_loop', '-1', '-i', musica);
    filtros.push(`[${n}:a]volume=${volumeMusica},afade=t=in:d=0.5,afade=t=out:st=${Math.max(0, duracao - 1).toFixed(2)}:d=1[${narracao ? 'cheia' : 'trilha'}]`); mix.push('[trilha]'); n++;
    if (narracao) filtros.push('[cheia][chave]sidechaincompress=threshold=0.02:ratio=8:attack=20:release=400[trilha]');
  }
  // atrim corta o áudio no fim do vídeo; o volume final fica no padrão das redes (-16 LUFS).
  const base = `${mix.join('')}${mix.length > 1 ? `amix=inputs=${mix.length}:duration=longest:normalize=0,` : ''}atrim=0:${duracao.toFixed(3)}`;
  if (ganho == null) {
    filtros.push(`${base},ebur128[som]`);
    args[1] = 'info'; // o resumo do ebur128 sai no nível info
    args.push('-nostats', '-filter_complex', filtros.join(';'), '-map', '[som]', '-f', 'null', '-');
    return args;
  }
  filtros.push(`${base},volume=${ganho.toFixed(2)}dB,alimiter=limit=0.84:level=disabled,aresample=48000[som]`);
  args.push('-filter_complex', filtros.join(';'), '-map', '0:v:0', '-map', '[som]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', duracao.toFixed(3), '-movflags', '+faststart', '-n', destino);
  return args;
}

export const ALVO_LUFS = -16;

// Lê o volume integrado (LUFS) do resumo do ebur128.
export function lerLufs(texto) {
  const m = /Integrated loudness:[\s\S]*?I:\s+(-?[\d.]+) LUFS/.exec(texto ?? '');
  if (!m) throw new Error('Não consegui medir o volume do som');
  return Number(m[1]);
}

export function finalizar({ projeto, video, narracao, musica, volumeMusica = narracao ? 0.2 : 1, atraso = 0.4, raiz = RAIZ, rodar = executar }) {
  if (!narracao && !musica) throw new Error('Informe --narracao, --musica ou as duas');
  if (!(volumeMusica > 0 && volumeMusica <= 1)) throw new Error('--volume-musica deve ficar entre 0 e 1');
  if (!(atraso >= 0)) throw new Error('--atraso deve ser 0 ou mais segundos');
  const pecas = pastaPecas(raiz, projeto);
  const saida = join(raiz, 'projetos', validarNome(projeto, 'Nome de projeto'), 'saida');
  const origem = acharPeca(saida, video?.replace(/^saida\//, ''));
  const voz = narracao ? acharPeca(pecas, narracao) : null, trilha = musica ? acharPeca(pecas, musica) : null;
  const duracao = duracaoDe(origem.caminho, rodar);
  if (atraso >= duracao) throw new Error(`--atraso (${atraso} s) passa do fim do vídeo (${duracao.toFixed(1)} s)`);
  const aviso = voz && duracaoDe(voz.caminho, rodar) + atraso > duracao ? 'A narração é mais longa que o vídeo e foi cortada no fim: aumente --segundos no vídeo ou encurte o texto.' : null;
  const base = `${baseDe(origem.nome)}-final`, v = proximaVersao(saida, base), arquivo = `${base}-v${v}.mp4`, destino = join(saida, arquivo);
  const entrada = { video: origem.caminho, narracao: voz?.caminho, musica: trilha?.caminho, duracao, volumeMusica, atraso, destino };
  const medida = rodar('ffmpeg', argumentos(entrada));
  if (medida.status !== 0) throw new Error(`O FFmpeg falhou ao medir o volume: ${(medida.stderr ?? '').trim().slice(-800)}`);
  const ganho = Math.max(-20, Math.min(20, ALVO_LUFS - lerLufs(medida.stderr)));
  const r = rodar('ffmpeg', argumentos({ ...entrada, ganho }));
  if (r.status !== 0 || !existsSync(destino)) throw new Error(`O FFmpeg falhou: ${(r.stderr ?? '').trim().slice(-800)}`);
  writeFileSync(join(saida, `${base}-v${v}.json`), JSON.stringify({ arquivo, versao: v, pai: origem.nome, operacao: 'finalizar', narracao: voz?.nome ?? null, musica: trilha?.nome ?? null, volumeMusica, atraso, duracao, custo: 0, quando: new Date().toISOString() }, null, 2) + '\n', { flag: 'wx' });
  return { arquivo, duracao, aviso };
}

if (ehPrincipal(import.meta)) {
  try {
    const { pos, op } = lerArgs(process.argv.slice(2));
    const r = finalizar({ projeto: pos[0], video: pos[1], narracao: op.narracao, musica: op.musica, volumeMusica: op['volume-musica'] ? Number(op['volume-musica']) : undefined, atraso: op.atraso ? Number(op.atraso) : undefined });
    console.log(`Gerado: projetos/${pos[0]}/saida/${r.arquivo} (${r.duracao.toFixed(1)} s)`);
    if (r.aviso) console.log('Atenção: ' + r.aviso);
  } catch (e) { console.error('Erro: ' + e.message); process.exitCode = 1; }
}
