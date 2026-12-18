import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cortesDoMeta, escolherBpm, montarPedido, volumes, acharBatidas, compararCortes, conferir, pedido } from './trilha.mjs';

const META = { operacao: 'video-promo', duracao: 27, fotos: ['a', 'b', 'c', 'd', 'e', 'f'], frases: ['Um', 'Dois'] };

test('trilha: cortes a partir dos metadados do promo', () => {
  assert.deepEqual(cortesDoMeta(META), { duracao: 27, cortes: [4, 8, 12, 16, 20], fim: 24, segundos: 4 });
  assert.equal(cortesDoMeta({ ...META, duracao: 28.5, preco: 'x' }).fim, 24); // com preço o cartão dura 4,5 s
  assert.deepEqual(cortesDoMeta({ operacao: 'video-explicativo', duracao: 20 }).cortes, []);
  assert.throws(() => cortesDoMeta({}), /duração/);
});

test('trilha: andamento com cenas em compassos inteiros', () => {
  assert.equal(escolherBpm(4), 120);
  assert.equal(escolherBpm(3.5), 137.14);
  const p = montarPedido({ ...cortesDoMeta(META), frases: META.frases });
  assert.match(p.texto, /exactly 27 seconds total, 120 BPM/);
  assert.match(p.texto, /exactly 2 bars/);
  assert.match(p.texto, /24\.0–27\.0 s: final hit/);
  assert.match(p.texto, /0\.0–4\.0 s: intro.*"Um"/);
  assert.match(p.texto, /No vocals/);
});

test('trilha: acha batidas e compara com os cortes', () => {
  const pcm = new Int16Array(8000 * 3); // 3 s: silêncio, batida em 1,0 s e em 2,05 s
  for (const ini of [8000, 16400]) for (let i = ini; i < ini + 2000; i++) pcm[i] = i % 2 ? 12000 : -12000;
  const batidas = acharBatidas(volumes(new Uint8Array(pcm.buffer)));
  assert.deepEqual(batidas, [1, 2.05]);
  const c = compararCortes([1, 2, 2.8], batidas);
  assert.deepEqual(c.map((x) => x.ok), [true, true, false]);
  assert.equal(c[2].diferenca, -0.75);
  assert.equal(compararCortes([10], batidas)[0].diferenca, null);
});

test('trilha: pedido e conferir leem o vídeo do projeto', () => {
  const raiz = mkdtempSync(join(tmpdir(), 'trilha-'));
  mkdirSync(join(raiz, 'projetos/p/saida'), { recursive: true }); mkdirSync(join(raiz, 'projetos/p/pecas'));
  writeFileSync(join(raiz, 'projetos/p/saida/promo-1x1-v1.mp4'), 'x');
  writeFileSync(join(raiz, 'projetos/p/saida/promo-1x1-v1.json'), JSON.stringify(META));
  writeFileSync(join(raiz, 'projetos/p/pecas/trilha-v1.mp3'), 'x');
  assert.equal(pedido({ projeto: 'p', video: 'promo-1x1-v1.mp4', raiz }).bpm, 120);
  const pcm = new Int16Array(8000 * 27);
  for (const t of [4, 8, 13.25, 16, 20, 24]) for (let i = t * 8000; i < t * 8000 + 2000; i++) pcm[i] = i % 2 ? 12000 : -12000;
  const rodar = () => ({ status: 0, stdout: Buffer.from(pcm.buffer) });
  const r = conferir({ projeto: 'p', video: 'promo-1x1-v1.mp4', musica: 'trilha-v1.mp3', raiz, rodar });
  assert.equal(r.comparacao.filter((c) => c.ok).length, 5);
  assert.equal(r.comparacao[2].diferenca, 1.25);
  assert.throws(() => conferir({ projeto: 'p', video: 'promo-1x1-v1.mp4', musica: 'nao.mp3', raiz, rodar }), /não encontrada/);
});
