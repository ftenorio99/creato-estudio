#!/usr/bin/env node
// Tira quadros de um vídeo de saida/ e junta numa folha só, para conferir e criticar sem assistir. Usa o FFmpeg do PC, sem custo.
// Uso: node ferramentas/quadros.mjs <projeto> <video-em-saida> [--n 6] [--tempos 0.5,3,7.2] [--cortes]
// --cortes: o último quadro antes e o primeiro depois de cada corte e do final (lidos do .json do vídeo), para ver as passagens.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { RAIZ, validarNome, acharPeca, proximaVersao, baseDe, lerArgs, ehPrincipal } from './lib/pecas.mjs';
import { duracaoDe } from './finalizar.mjs';
import { cortesDoMeta } from './trilha.mjs';

function executar(bin, args) {
  const r = spawnSync(bin, args, { encoding: 'utf8' });
  if (r.error?.code === 'ENOENT') throw new Error(`${bin} não instalado: instale o FFmpeg (sudo apt install ffmpeg)`);
  return r;
}

// Momentos espalhados pelo vídeo, sempre no meio de cada trecho: evita cair em cima de uma transição no começo ou no fim.
export function espalhar(duracao, n) {
  return Array.from({ length: n }, (_, i) => Number((((i + 0.5) * duracao) / n).toFixed(2)));
}

// Antes e depois de cada corte (meio quadro a 30 fps de folga), até 6 cortes para caber em 12 quadros.
export function momentosDosCortes(meta, duracao) {
  const { cortes, fim } = cortesDoMeta(meta);
  const marcos = [...cortes, ...(fim != null ? [fim] : [])].filter((t) => t > 0.05 && t < duracao - 0.05).slice(0, 6);
  if (!marcos.length) throw new Error('O vídeo não tem cortes anotados no .json (use --tempos)');
  return marcos.flatMap((t) => [Number((t - 0.05).toFixed(2)), Number((t + 0.05).toFixed(2))]);
}

export async function tirarQuadros({ projeto, video, n = 6, tempos, cortes = false, raiz = RAIZ, rodar = executar }) {
  if (!(Number.isInteger(n) && n >= 2 && n <= 12)) throw new Error('--n deve ser um número de 2 a 12');
  const saida = join(raiz, 'projetos', validarNome(projeto, 'Nome de projeto'), 'saida');
  const origem = acharPeca(saida, video?.replace(/^saida\//, ''));
  const duracao = duracaoDe(origem.caminho, rodar);
  let momentos = tempos ?? espalhar(duracao, n);
  if (cortes) {
    const metaArq = origem.caminho.replace(/\.[^.]+$/, '.json');
    if (!existsSync(metaArq)) throw new Error('Sem o .json ao lado do vídeo: --cortes precisa dos tempos de corte');
    momentos = momentosDosCortes(JSON.parse(readFileSync(metaArq, 'utf8')), duracao);
  }
  if (momentos.length < 1 || momentos.length > 12 || momentos.some((t) => !(t >= 0 && t < duracao))) throw new Error(`--tempos deve ter de 1 a 12 momentos entre 0 e ${duracao.toFixed(1)} s`);
  const tmp = mkdtempSync(join(tmpdir(), 'creato-quadros-'));
  try {
    const partes = [];
    for (const [i, t] of momentos.entries()) {
      const arq = join(tmp, `q${i}.png`);
      const r = rodar('ffmpeg', ['-v', 'error', '-ss', String(t), '-i', origem.caminho, '-frames:v', '1', '-vf', 'scale=-2:540', '-y', arq]);
      if (r.status !== 0 || !existsSync(arq)) throw new Error(`O FFmpeg não tirou o quadro de ${t} s: ${(r.stderr ?? '').trim().slice(-300)}`);
      partes.push(readFileSync(arq));
    }
    // Folha em linhas de até 4 quadros em pé ou 3 deitados, com um fio de espaço entre eles.
    const { width: w, height: h } = await sharp(partes[0]).metadata();
    const porLinha = Math.min(partes.length, w > h ? 3 : 4), linhas = Math.ceil(partes.length / porLinha), vao = 8;
    const folha = await sharp({ create: { width: porLinha * w + (porLinha + 1) * vao, height: linhas * h + (linhas + 1) * vao, channels: 3, background: '#121212' } })
      .composite(partes.map((input, i) => ({ input, left: vao + (i % porLinha) * (w + vao), top: vao + Math.floor(i / porLinha) * (h + vao) }))).jpeg({ quality: 88 }).toBuffer();
    const base = `${baseDe(origem.nome)}-${cortes ? 'cortes' : 'quadros'}`, v = proximaVersao(saida, base), arquivo = `${base}-v${v}.jpg`;
    writeFileSync(join(saida, arquivo), folha, { flag: 'wx' });
    return { arquivo, momentos };
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

if (ehPrincipal(import.meta)) {
  try {
    const { pos, op } = lerArgs(process.argv.slice(2), ['cortes']);
    const r = await tirarQuadros({ projeto: pos[0], video: pos[1], n: op.n ? Number(op.n) : undefined, tempos: op.tempos?.split(',').map(Number), cortes: !!op.cortes });
    console.log(`Gerado: projetos/${pos[0]}/saida/${r.arquivo}`);
    console.log(`Quadros em: ${r.momentos.map((t) => `${t} s`).join(', ')}`);
  } catch (e) { console.error('Erro: ' + e.message); process.exitCode = 1; }
}
