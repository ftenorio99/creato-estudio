#!/usr/bin/env node
// Segunda opinião sobre o som de um vídeo de saida/, pelo earshot (github.com/Leonxlnx/earshot, MIT), que escuta no
// próprio PC, sem custo e sem enviar nada: andamento, volume e se cada corte do vídeo cai num ataque da música e na
// grade de batidas. Com --critica, compara o som com 7 filmes de lançamento profissionais e lista ajustes.
// Uso: node ferramentas/ouvir.mjs <projeto> <video-em-saida> [--musica trilha.mp3] [--critica]
// Os cortes vêm do .json do vídeo (os mesmos do trilha conferir). Com --musica, escuta a música de pecas/ contra os
// cortes do vídeo, antes de juntar as duas no finalizar.
// Instalar uma vez no PC (cerca de 1,1 GB de modelos abertos, que depois rodam offline):
//   uv tool install "earshot[listen] @ git+https://github.com/Leonxlnx/earshot@v1.0.0" && earshot doctor --fetch
import { spawnSync } from 'node:child_process';
import { accessSync, constants, existsSync, mkdirSync, symlinkSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { RAIZ, validarNome, pastaPecas, acharPeca, lerArgs, ehPrincipal } from './lib/pecas.mjs';
import { cortesDoMeta, lerVideo } from './trilha.mjs';

const INSTALAR = 'uv tool install "earshot[listen] @ git+https://github.com/Leonxlnx/earshot@v1.0.0" && earshot doctor --fetch';
// Ajustes da crítica que contrariam escolhas do estúdio: o volume de -16 LUFS (redes) e o final que se apaga no símbolo.
const ESCOLHAS = { lufs_i: 'o estúdio usa -16 LUFS de propósito', end_lu: 'o final se apaga no símbolo de propósito' };

// O earshot grava o áudio decodificado na pasta dele. Se ela não aceita escrita (a sandbox do Claude Code), usa uma
// pasta temporária com um atalho para os modelos já baixados, que só são lidos.
export function pastaDoEarshot({ env = process.env, temp = tmpdir() } = {}) {
  const casa = env.EARSHOT_HOME || join(homedir(), '.cache', 'earshot');
  try { accessSync(casa, constants.W_OK); return casa; } catch {}
  const alt = join(temp, 'creato-earshot');
  mkdirSync(alt, { recursive: true });
  if (existsSync(join(casa, 'hf')) && !existsSync(join(alt, 'hf'))) symlinkSync(join(casa, 'hf'), join(alt, 'hf'));
  return alt;
}

function executar(bin, args) {
  // Offline: os modelos já estão no cache; caches do numba e do Hugging Face em pastas graváveis.
  const t = tmpdir();
  const env = {
    ...process.env, EARSHOT_OFFLINE: '1', HF_HUB_OFFLINE: '1', EARSHOT_HOME: pastaDoEarshot({ temp: t }),
    NUMBA_CACHE_DIR: process.env.NUMBA_CACHE_DIR || join(t, 'creato-numba'), HF_HOME: process.env.HF_HOME || join(t, 'creato-hf'),
  };
  const r = spawnSync(bin, args, { encoding: 'utf8', env, maxBuffer: 64 * 1024 * 1024 });
  if (r.error?.code === 'ENOENT') throw new Error(`earshot não instalado. No PC: ${INSTALAR}`);
  return r;
}

export function argumentosTimeline({ arquivo, video, marcos }) {
  return ['timeline', arquivo, ...(video ? ['--video', video] : []), ...(marcos.length ? ['--cues', marcos.join(',')] : []), '--json'];
}

const ms = (v) => (v == null ? null : Math.round(v));
const pct = (v, n) => Math.round((v ?? 0) * n);

// Resumo em português do timeline: andamento, volume e, para cada corte, o ataque mais perto e a distância da batida.
export function resumirTimeline(t) {
  const st = t.sync?.cues?.stats ?? {}, n = st.n ?? 0;
  const cortes = (t.sync?.cues?.items ?? []).map((c) => ({
    corte: c.t, ataque: ms(c.offset_ms), batida: ms(c.beat_offset_ms), ok: c.status === 'OK', perto: c.status === 'near', acento: c.accent_offset_ms != null,
  }));
  return {
    bpm: t.music?.tempo ?? null, pulso: t.music?.confidence ?? null, lufs: t.loudness?.integrated_lufs ?? null, pico: t.loudness?.true_peak_dbtp ?? null,
    n, naBatida: pct(st.on_beat, n), comAtaque: pct(st.hit_within_40ms, n), emAcento: pct(st.accent_within_40ms, n), desvio: ms(st.median_abs_offset_ms),
    semSom: st.no_sound ?? [], cortes,
  };
}

export function resumirCritica(c) {
  return {
    veredito: { good: 'bom', close: 'perto', off: 'longe' }[c.verdict] ?? c.verdict, naFaixa: c.in_range, medidas: c.scored,
    ajustes: (c.actions ?? []).map((a) => ({ peso: a.weight, medida: a.metric, texto: a.action, escolha: ESCOLHAS[a.metric] ?? null })),
  };
}

function lerJson(r, etapa) {
  if (r.status !== 0) throw new Error(`earshot ${etapa} falhou: ${String(r.stderr || r.stdout).trim().split('\n').slice(-3).join(' ')}`);
  try { return JSON.parse(r.stdout); } catch { throw new Error(`earshot ${etapa} não devolveu JSON`); }
}

// Cortes do vídeo; um vídeo do finalizar não os guarda, então vêm do vídeo de origem (o pai).
export function marcosDoVideo(raiz, projeto, video) {
  let meta = lerVideo(raiz, projeto, video);
  for (let i = 0; i < 5 && meta.operacao === 'finalizar' && meta.pai; i++) meta = lerVideo(raiz, projeto, meta.pai);
  const { cortes, fim } = cortesDoMeta(meta);
  return [...cortes, ...(fim != null ? [fim] : [])];
}

export function ouvir({ projeto, video, musica, critica = false, raiz = RAIZ, bin = process.env.EARSHOT_BIN || 'earshot', rodar = executar }) {
  const saida = join(raiz, 'projetos', validarNome(projeto, 'Nome de projeto'), 'saida');
  const origem = acharPeca(saida, video?.replace(/^saida\//, ''));
  const marcos = marcosDoVideo(raiz, projeto, video);
  const som = musica ? acharPeca(pastaPecas(raiz, projeto), musica) : null;
  const arquivo = som ? som.caminho : origem.caminho;
  const tempo = resumirTimeline(lerJson(rodar(bin, argumentosTimeline({ arquivo, video: som ? origem.caminho : null, marcos })), 'timeline'));
  const crit = critica ? resumirCritica(lerJson(rodar(bin, ['critique', arquivo, ...(som ? ['--video', origem.caminho] : []), '--json']), 'critique')) : null;
  return { arquivo: som?.nome ?? origem.nome, ...tempo, critica: crit };
}

if (ehPrincipal(import.meta)) {
  try {
    const { pos, op } = lerArgs(process.argv.slice(2), ['critica']);
    const r = ouvir({ projeto: pos[0], video: pos[1], musica: op.musica, critica: !!op.critica });
    console.log(`${r.arquivo}: ${r.bpm} BPM (pulso ${r.pulso === 'clear' ? 'claro' : r.pulso}), ${r.lufs} LUFS, pico ${r.pico} dBTP.`);
    if (r.n) {
      console.log(`Cortes na grade de batidas: ${r.naBatida} de ${r.n}; com um ataque a até 40 ms: ${r.comAtaque} de ${r.n} (desvio mediano ${r.desvio} ms); num acento forte: ${r.emAcento} de ${r.n}.`);
      for (const c of r.cortes) console.log(`  Corte em ${c.corte} s: ${c.ok ? 'ataque' : c.perto ? 'ataque perto' : 'sem ataque'}${c.ataque != null ? ` a ${c.ataque > 0 ? '+' : ''}${c.ataque} ms` : ''}${c.batida != null ? `, batida a ${c.batida > 0 ? '+' : ''}${c.batida} ms` : ''}${c.acento ? ', acento forte' : ''}`);
    } else console.log('O vídeo não tem cortes anotados no .json: só andamento e volume.');
    if (r.critica) {
      console.log(`\nCrítica contra 7 filmes de lançamento: ${r.critica.veredito} (${r.critica.naFaixa} de ${r.critica.medidas} medidas na faixa). É conselho, não regra:`);
      for (const a of r.critica.ajustes) console.log(`  [${a.peso}] ${a.texto}${a.escolha ? ` (ignorar: ${a.escolha})` : ''}`);
    }
  } catch (e) { console.error('Erro: ' + e.message); process.exitCode = 1; }
}
