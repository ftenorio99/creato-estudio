#!/usr/bin/env node
// Tira quadros de um vídeo de saida/ e junta numa folha só, para conferir e criticar sem assistir. Usa o FFmpeg do PC, sem custo.
// Uso: node ferramentas/quadros.mjs <projeto> <video-em-saida> [--n 6] [--tempos 0.5,3,7.2] [--cortes] [--qa]
// --cortes: o último quadro antes e o primeiro depois de cada corte e do final (lidos do .json do vídeo), para ver as passagens.
// --qa: controle de qualidade (lib/qa.mjs): quadro 0, piscadas, saltos, cortes contra o plano, tela travada, volume e
// silêncios, mais a folha do celular (1 quadro por segundo a 360 px) e a dos 3 primeiros segundos. Sai com erro se algo falhar.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { RAIZ, validarNome, acharPeca, proximaVersao, baseDe, lerArgs, ehPrincipal } from './lib/pecas.mjs';
import { duracaoDe } from './finalizar.mjs';
import { cortesDoMeta } from './trilha.mjs';
import { marcosDoVideo } from './ouvir.mjs';
import { conferirVideo } from './lib/qa.mjs';

function executar(bin, args, { binario = false } = {}) {
  const r = spawnSync(bin, args, binario ? { maxBuffer: 1024 * 1024 * 1024 } : { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (binario && r.stderr) r.stderr = r.stderr.toString();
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
  const folha = await montarFolha({ caminho: origem.caminho, momentos, filtro: 'scale=-2:540', rodar });
  const arquivo = gravarFolha(saida, `${baseDe(origem.nome)}-${cortes ? 'cortes' : 'quadros'}`, folha);
  return { arquivo, momentos };
}

// Tira um quadro em cada momento e junta numa folha: linhas de até 4 quadros em pé ou 3 deitados (ou `porLinha`).
export async function montarFolha({ caminho, momentos, filtro, porLinha, rodar = executar }) {
  const tmp = mkdtempSync(join(tmpdir(), 'creato-quadros-'));
  try {
    const partes = [];
    for (const [i, t] of momentos.entries()) {
      const arq = join(tmp, `q${i}.png`);
      const r = rodar('ffmpeg', ['-v', 'error', '-ss', String(t), '-i', caminho, '-frames:v', '1', '-vf', filtro, '-y', arq]);
      if (r.status !== 0 || !existsSync(arq)) throw new Error(`O FFmpeg não tirou o quadro de ${t} s: ${(r.stderr ?? '').trim().slice(-300)}`);
      partes.push(readFileSync(arq));
    }
    const { width: w, height: h } = await sharp(partes[0]).metadata();
    const cols = Math.min(partes.length, porLinha ?? (w > h ? 3 : 4)), linhas = Math.ceil(partes.length / cols), vao = 8;
    return await sharp({ create: { width: cols * w + (cols + 1) * vao, height: linhas * h + (linhas + 1) * vao, channels: 3, background: '#121212' } })
      .composite(partes.map((input, i) => ({ input, left: vao + (i % cols) * (w + vao), top: vao + Math.floor(i / cols) * (h + vao) }))).jpeg({ quality: 88 }).toBuffer();
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

function gravarFolha(saida, base, folha) {
  const arquivo = `${base}-v${proximaVersao(saida, base)}.jpg`;
  writeFileSync(join(saida, arquivo), folha, { flag: 'wx' });
  return arquivo;
}

// Momentos da folha do celular (1 por segundo, até 60) e da folha do começo (0 a 3 s, a cada 0,5 s).
export function momentosDoCelular(duracao) {
  return Array.from({ length: Math.min(60, Math.max(1, Math.floor(duracao))) }, (_, t) => Math.min(t + 0.5, +(duracao - 0.05).toFixed(2)));
}
export const momentosDoComeco = (duracao) => [0, 0.5, 1, 1.5, 2, 2.5, 3].filter((t) => t < duracao - 0.05);

// Controle de qualidade: os testes da lib/qa.mjs e as duas folhas para olhar.
export async function conferirQualidade({ projeto, video, raiz = RAIZ, rodar = executar }) {
  const saida = join(raiz, 'projetos', validarNome(projeto, 'Nome de projeto'), 'saida');
  const origem = acharPeca(saida, video?.replace(/^saida\//, ''));
  let marcos = [];
  try { marcos = marcosDoVideo(raiz, projeto, origem.nome); } catch { /* sem .json: só os testes que não pedem plano */ }
  const qa = conferirVideo({ caminho: origem.caminho, marcos, rodar });
  const base = baseDe(origem.nome), d = qa.sonda.duracao;
  const celular = gravarFolha(saida, `${base}-celular`, await montarFolha({ caminho: origem.caminho, momentos: momentosDoCelular(d), filtro: 'scale=360:-2', porLinha: 6, rodar }));
  const comeco = gravarFolha(saida, `${base}-comeco`, await montarFolha({ caminho: origem.caminho, momentos: momentosDoComeco(d), filtro: 'scale=360:-2', porLinha: 7, rodar }));
  return { ...qa, arquivo: origem.nome, marcos, folhas: { celular, comeco } };
}

if (ehPrincipal(import.meta)) {
  try {
    const { pos, op } = lerArgs(process.argv.slice(2), ['cortes', 'qa']);
    if (op.qa) {
      const r = await conferirQualidade({ projeto: pos[0], video: pos[1] });
      const s = r.sonda, rot = { falha: 'FALHA', aviso: 'aviso', ok: 'ok', info: 'info' };
      console.log(`${r.arquivo}: ${s.w}x${s.h}, ${+s.fps.toFixed(3)} fps, ${s.duracao.toFixed(2)} s, ${s.som ? 'com som' : 'sem som'}; cortes planejados: ${r.marcos.length ? r.marcos.join(', ') : 'nenhum (.json sem cortes)'}`);
      for (const c of r.checagens) console.log(`  [${rot[c.nivel]}] ${c.item}: ${c.detalhe}`);
      console.log(`Folhas para olhar: projetos/${pos[0]}/saida/${r.folhas.celular} (celular: dá para ler?) e ${r.folhas.comeco} (3 primeiros segundos sem som: prende?)`);
      console.log('Os números pegam o que está quebrado, não o que está feio: olhar as folhas também.');
      if (r.checagens.some((c) => c.nivel === 'falha')) process.exitCode = 1;
    } else {
      const r = await tirarQuadros({ projeto: pos[0], video: pos[1], n: op.n ? Number(op.n) : undefined, tempos: op.tempos?.split(',').map(Number), cortes: !!op.cortes });
      console.log(`Gerado: projetos/${pos[0]}/saida/${r.arquivo}`);
      console.log(`Quadros em: ${r.momentos.map((t) => `${t} s`).join(', ')}`);
    }
  } catch (e) { console.error('Erro: ' + e.message); process.exitCode = 1; }
}
