import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ouvir, argumentosTimeline, resumirTimeline, resumirCritica, marcosDoVideo, pastaDoEarshot } from './ouvir.mjs';

// Trechos do JSON real do earshot 1.0.0 no "Da nota à lista" (19/12/2026).
const TIMELINE = {
  loudness: { integrated_lufs: -16.3, true_peak_dbtp: -1.2 },
  music: { tempo: 119.9, confidence: 'clear' },
  sync: { cues: {
    stats: { n: 3, hit_within_40ms: 0.667, on_beat: 1, accent_within_40ms: 0, median_abs_offset_ms: 30, no_sound: [] },
    items: [
      { t: 2, offset_ms: 27, status: 'OK', beat_offset_ms: -20, accent_offset_ms: null },
      { t: 10, offset_ms: 45, status: 'near', beat_offset_ms: -30, accent_offset_ms: null },
      { t: 12, offset_ms: 30, status: 'OK', beat_offset_ms: -30, accent_offset_ms: 12 },
    ] } },
};
const CRITICA = { verdict: 'close', in_range: 18, scored: 23, actions: [
  { weight: 'major', metric: 'lufs_i', action: 'raise the master by +2.3 dB' },
  { weight: 'minor', metric: 'band_low', action: 'weak low end' },
] };

function raizCom() {
  const r = mkdtempSync(join(tmpdir(), 'ouvir-'));
  mkdirSync(join(r, 'projetos/p/saida'), { recursive: true }); mkdirSync(join(r, 'projetos/p/pecas'));
  writeFileSync(join(r, 'projetos/p/saida/filme-v1.mp4'), 'x');
  writeFileSync(join(r, 'projetos/p/saida/filme-v1.json'), JSON.stringify({ operacao: 'filme', duracao: 15, cortes: [2, 10], fim: 12 }));
  writeFileSync(join(r, 'projetos/p/saida/filme-final-v1.mp4'), 'x');
  writeFileSync(join(r, 'projetos/p/saida/filme-final-v1.json'), JSON.stringify({ operacao: 'finalizar', pai: 'filme-v1.mp4', duracao: 15 }));
  writeFileSync(join(r, 'projetos/p/pecas/trilha-v1.mp3'), 'x');
  return r;
}

test('ouvir: argumentos do timeline, com e sem vídeo separado', () => {
  assert.deepEqual(argumentosTimeline({ arquivo: 'a.mp4', marcos: [2, 4] }), ['timeline', 'a.mp4', '--cues', '2,4', '--json']);
  assert.deepEqual(argumentosTimeline({ arquivo: 'm.mp3', video: 'v.mp4', marcos: [] }), ['timeline', 'm.mp3', '--video', 'v.mp4', '--json']);
});

test('ouvir: resumo do timeline e da crítica, com as escolhas do estúdio marcadas', () => {
  const t = resumirTimeline(TIMELINE);
  assert.equal(t.bpm, 119.9); assert.equal(t.naBatida, 3); assert.equal(t.comAtaque, 2); assert.equal(t.emAcento, 0); assert.equal(t.desvio, 30);
  assert.deepEqual(t.cortes.map((c) => [c.corte, c.ok, c.perto, c.acento]), [[2, true, false, false], [10, false, true, false], [12, true, false, true]]);
  const c = resumirCritica(CRITICA);
  assert.equal(c.veredito, 'perto');
  assert.match(c.ajustes[0].escolha, /-16 LUFS/);
  assert.equal(c.ajustes[1].escolha, null);
});

test('ouvir: cortes do vídeo de origem quando o vídeo veio do finalizar', () => {
  const r = raizCom();
  assert.deepEqual(marcosDoVideo(r, 'p', 'filme-final-v1.mp4'), [2, 10, 12]);
  assert.deepEqual(marcosDoVideo(r, 'p', 'filme-v1.mp4'), [2, 10, 12]);
});

test('ouvir: chama o earshot com os cortes, a música e a crítica', () => {
  const r = raizCom(), chamadas = [];
  const rodar = (_bin, args) => { chamadas.push(args); return { status: 0, stdout: JSON.stringify(args[0] === 'timeline' ? TIMELINE : CRITICA) }; };
  const o = ouvir({ projeto: 'p', video: 'filme-final-v1.mp4', musica: 'trilha-v1.mp3', critica: true, raiz: r, rodar });
  assert.equal(o.arquivo, 'trilha-v1.mp3');
  assert.deepEqual(chamadas[0].slice(2), ['--video', join(r, 'projetos/p/saida/filme-final-v1.mp4'), '--cues', '2,10,12', '--json']);
  assert.equal(chamadas[0][1], join(r, 'projetos/p/pecas/trilha-v1.mp3'));
  assert.equal(chamadas[1][0], 'critique');
  assert.equal(o.critica.naFaixa, 18);
  const falha = () => ({ status: 1, stderr: 'earshot timeline: error: no audio stream' });
  assert.throws(() => ouvir({ projeto: 'p', video: 'filme-v1.mp4', raiz: r, rodar: falha }), /timeline falhou: earshot timeline: error: no audio/);
  assert.throws(() => ouvir({ projeto: 'p', video: 'filme-v1.mp4', raiz: r, bin: 'earshot-que-nao-existe-x' }), /earshot não instalado/);
});

test('ouvir: pasta do earshot só para leitura vira uma temporária com os modelos ligados', () => {
  const r = mkdtempSync(join(tmpdir(), 'ouvir-casa-')), casa = join(r, 'casa'), temp = join(r, 'temp');
  mkdirSync(join(casa, 'hf'), { recursive: true }); mkdirSync(temp);
  assert.equal(pastaDoEarshot({ env: { EARSHOT_HOME: casa }, temp }), casa);
  chmodSync(casa, 0o555);
  try {
    const alt = pastaDoEarshot({ env: { EARSHOT_HOME: casa }, temp });
    assert.equal(alt, join(temp, 'creato-earshot'));
    assert.ok(existsSync(join(alt, 'hf')));
  } finally { chmodSync(casa, 0o755); }
});
