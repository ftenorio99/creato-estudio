#!/usr/bin/env node
// Põe som num vídeo do video-promo sem arquivo de áudio nenhum: tudo é sintetizado pelo FFmpeg do PC, sem custo e sem rede.
// Lê o .json do vídeo em saida/ para saber onde ficam os cortes, o cartão final e o preço, e coloca:
//   - sopro (whoosh) em cada troca de cena;
//   - batida grave quando o cartão final entra e um tique em cada linha do preço;
//   - brilho (sino suave) nas cenas de "acender";
//   - um fundo musical simples (acorde com tremolo), "calmo" ou "noturno", ou nenhum.
// Gera a trilha em pecas/ (para somar narração depois com o finalizar) e o vídeo com som em saida/, perto de -16 LUFS.
// Uso: node ferramentas/sonorizar.mjs <projeto> <video-em-saida> [--fundo calmo|noturno|nenhum] [--sem-efeitos]
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { RAIZ, validarNome, pastaPecas, acharPeca, proximaVersao, baseDe, lerArgs, ehPrincipal } from './lib/pecas.mjs';
import { duracaoDe } from './finalizar.mjs';

const FIM = 3, FIM_COM_PRECO = 4.5; // mesmos tempos do video-promo
const ALVO_LUFS = -16;

// Lê o volume integrado ("I: -23.4 LUFS") do resumo do filtro ebur128 do FFmpeg.
export function lerLufs(texto = '') {
  const m = [...String(texto).matchAll(/I:\s+(-?[\d.]+) LUFS/g)].pop();
  if (!m) throw new Error('Não consegui medir o volume da trilha');
  return Number(m[1]);
}
export const FUNDOS = {
  calmo: [110, 164.81, 220, 277.18], // Lá maior aberto
  noturno: [110, 164.81, 220, 261.63], // Lá menor
  nenhum: [],
};

// Cada som é uma fonte do lavfi e uma cadeia de filtros. Tudo determinístico (o ruído tem semente fixa).
const SONS = {
  sopro: { fontes: ['anoisesrc=color=pink:seed=7:amplitude=0.6:duration=0.75:sample_rate=48000'],
    filtro: 'highpass=f=350,lowpass=f=3800,afade=t=in:d=0.5:curve=exp,afade=t=out:st=0.5:d=0.25,volume=2.2' },
  batida: { fontes: ['sine=frequency=58:duration=0.7:sample_rate=48000', 'anoisesrc=color=brown:seed=3:amplitude=0.4:duration=0.08:sample_rate=48000'],
    filtro: 'afade=t=out:st=0.03:d=0.65:curve=exp,volume=2.4' },
  tique: { fontes: ['sine=frequency=1700:duration=0.07:sample_rate=48000'], filtro: 'afade=t=out:d=0.07,volume=0.8' },
  brilho: { fontes: ['sine=frequency=1046.5:duration=1.8:sample_rate=48000', 'sine=frequency=1568:duration=1.8:sample_rate=48000'],
    filtro: 'afade=t=out:st=0.02:d=1.75:curve=exp,volume=0.6' },
};

// Onde entra cada som, a partir dos metadados do vídeo. Função pura.
export function planejarSons(meta, duracao) {
  const n = meta.fotos?.length;
  if (!n) throw new Error('Este vídeo não veio do video-promo (o .json não lista as fotos)');
  const fim = meta.preco ? FIM_COM_PRECO : FIM;
  const segundos = meta.segundos ?? (duracao - fim) / n;
  const r = (t) => Math.round(t * 1000) / 1000;
  const sons = [];
  for (let i = 1; i < n; i++) sons.push({ tipo: 'sopro', t: r(i * segundos - 0.4) });
  const iniFim = n * segundos;
  sons.push({ tipo: 'sopro', t: r(iniFim - 0.4) }, { tipo: 'batida', t: r(iniFim + 0.05) });
  if (meta.preco) {
    const partes = String(meta.preco).split('|').map((s) => s.trim());
    const [antigo, , parcelas] = partes.length === 1 ? ['', partes[0], ''] : partes;
    if (antigo) sons.push({ tipo: 'tique', t: r(iniFim + 0.7) });
    sons.push({ tipo: 'tique', t: r(iniFim + 1) });
    if (parcelas) sons.push({ tipo: 'tique', t: r(iniFim + 1.4) });
  }
  // "acender" no movimento pedido ou no nome do arquivo (clipe gerado com o efeito acender).
  for (let i = 0; i < n; i++) {
    if ((meta.movimentos?.[i] ?? '') === 'acender' || /acender/.test(meta.fotos[i])) sons.push({ tipo: 'brilho', t: r(i * segundos + segundos * 0.3) });
  }
  return { segundos: r(segundos), sons: sons.filter((s) => s.t >= 0 && s.t < duracao).sort((a, b) => a.t - b.t) };
}

// Argumentos do FFmpeg que geram a trilha em WAV, ainda sem acerto de volume. Função pura.
export function argumentosTrilha({ sons, duracao, fundo = 'calmo', destino }) {
  if (!FUNDOS[fundo]) throw new Error(`--fundo deve ser um destes: ${Object.keys(FUNDOS).join(', ')}`);
  if (!sons.length && !FUNDOS[fundo].length) throw new Error('Nada para tocar: sem efeitos e sem fundo');
  const args = ['-v', 'error'], filtros = [], mix = [];
  let n = 0;
  const entrada = (fonte) => { args.push('-f', 'lavfi', '-i', fonte); return n++; };
  sons.forEach((s, k) => {
    const def = SONS[s.tipo];
    const idx = def.fontes.map(entrada);
    const ms = Math.round(s.t * 1000);
    const junta = idx.length > 1 ? `${idx.map((i) => `[${i}:a]`).join('')}amix=inputs=${idx.length}:normalize=0,` : `[${idx[0]}:a]`;
    filtros.push(`${junta}${def.filtro},adelay=${ms}:all=1[s${k}]`); mix.push(`[s${k}]`);
  });
  const notas = FUNDOS[fundo];
  if (notas.length) {
    const idx = notas.map((f) => entrada(`sine=frequency=${f}:duration=${duracao.toFixed(3)}:sample_rate=48000`));
    filtros.push(`${idx.map((i) => `[${i}:a]`).join('')}amix=inputs=${idx.length}:normalize=0,lowpass=f=900,tremolo=f=0.25:d=0.35,volume=0.16,afade=t=in:d=1.5,afade=t=out:st=${Math.max(0, duracao - 1.5).toFixed(2)}:d=1.5[fundo]`);
    mix.push('[fundo]');
  }
  filtros.push(`${mix.join('')}${mix.length > 1 ? `amix=inputs=${mix.length}:duration=longest:normalize=0,` : ''}apad,atrim=0:${duracao.toFixed(3)},aformat=sample_rates=48000:channel_layouts=stereo[som]`);
  args.push('-filter_complex', filtros.join(';'), '-map', '[som]', '-c:a', 'pcm_s16le', '-n', destino);
  return args;
}

function executar(bin, args) {
  const r = spawnSync(bin, args, { encoding: 'utf8' });
  if (r.error?.code === 'ENOENT') throw new Error(`${bin} não instalado: instale o FFmpeg (sudo apt install ffmpeg)`);
  return r;
}

export function sonorizar({ projeto, video, fundo = 'calmo', semEfeitos = false, raiz = RAIZ, rodar = executar }) {
  const pecas = pastaPecas(raiz, projeto);
  const saida = join(raiz, 'projetos', validarNome(projeto, 'Nome de projeto'), 'saida');
  const origem = acharPeca(saida, video?.replace(/^saida\//, ''));
  const metaArq = join(saida, origem.nome.replace(/\.\w+$/, '.json'));
  if (!existsSync(metaArq)) throw new Error(`Não achei os metadados ${metaArq.split('/').pop()}: o sonorizar só funciona com vídeos do video-promo`);
  const meta = JSON.parse(readFileSync(metaArq, 'utf8'));
  const duracao = duracaoDe(origem.caminho, rodar);
  const plano = planejarSons(meta, duracao);
  const sons = semEfeitos ? [] : plano.sons;
  const base = baseDe(origem.nome);
  const vt = proximaVersao(pecas, `sons-${base}`), trilha = `sons-${base}-v${vt}.wav`;
  let r = rodar('ffmpeg', argumentosTrilha({ sons, duracao, fundo, destino: join(pecas, trilha) }));
  if (r.status !== 0 || !existsSync(join(pecas, trilha))) throw new Error(`O FFmpeg falhou na trilha: ${(r.stderr ?? '').trim().slice(-800)}`);
  // Volume: mede a trilha (EBU R128) e aplica um ganho fixo até -16 LUFS, com limitador. Ganho fixo mantém a dinâmica
  // (o loudnorm de uma passada só sobe e desce o volume ao longo do vídeo).
  const medida = rodar('ffmpeg', ['-hide_banner', '-nostats', '-i', join(pecas, trilha), '-af', 'ebur128', '-f', 'null', '-']);
  const integrado = lerLufs(medida.stderr);
  const ganho = Math.max(-20, Math.min(30, ALVO_LUFS - integrado));
  const bv = `${base}-som`, vv = proximaVersao(saida, bv), arquivo = `${bv}-v${vv}.mp4`;
  r = rodar('ffmpeg', ['-v', 'error', '-i', origem.caminho, '-i', join(pecas, trilha), '-map', '0:v:0', '-map', '1:a:0', '-af', `volume=${ganho.toFixed(2)}dB,alimiter=limit=0.84:level=false`, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', duracao.toFixed(3), '-movflags', '+faststart', '-n', join(saida, arquivo)]);
  if (r.status !== 0 || !existsSync(join(saida, arquivo))) throw new Error(`O FFmpeg falhou ao juntar: ${(r.stderr ?? '').trim().slice(-800)}`);
  const registro = { pai: origem.nome, operacao: 'sonorizar', fundo, efeitos: sons, ganhoDb: Math.round(ganho * 100) / 100, duracao, custo: 0, quando: new Date().toISOString() };
  writeFileSync(join(pecas, `sons-${base}-v${vt}.json`), JSON.stringify({ arquivo: trilha, versao: vt, ...registro }, null, 2) + '\n', { flag: 'wx' });
  writeFileSync(join(saida, `${bv}-v${vv}.json`), JSON.stringify({ arquivo, versao: vv, trilha, ...registro }, null, 2) + '\n', { flag: 'wx' });
  return { arquivo, trilha, sons, duracao };
}

if (ehPrincipal(import.meta)) {
  try {
    const { pos, op } = lerArgs(process.argv.slice(2), ['sem-efeitos']);
    const r = sonorizar({ projeto: pos[0], video: pos[1], fundo: op.fundo, semEfeitos: !!op['sem-efeitos'] });
    console.log(`Vídeo com som: projetos/${pos[0]}/saida/${r.arquivo} (${r.duracao.toFixed(1)} s)`);
    console.log(`Trilha: projetos/${pos[0]}/pecas/${r.trilha} (${r.sons.length} efeitos). Para somar narração: npm run finalizar -- ${pos[0]} <video> --narracao <voz.wav> --musica ${r.trilha} --volume-musica 0.6`);
  } catch (e) { console.error('Erro: ' + e.message); process.exitCode = 1; }
}
