import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cortesDoMeta, escolherBpm, montarPedido, volumes, acharGrade, compararCortes, conferir, analisar, pedido, primeiroSom } from './trilha.mjs';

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

// Música de teste a 11 000 Hz: um estalo a cada batida a partir de `fase`, mais forte no começo de cada compasso.
function estalos({ segundos, bpm, fase, forte = 0 }) {
  const taxa = 11000, pcm = new Int16Array(taxa * segundos);
  for (let k = 0, t = fase; t < segundos; k++, t += 60 / bpm) {
    const ini = Math.round(t * taxa), amp = k % 4 === forte ? 16000 : 6000;
    for (let i = ini; i < Math.min(pcm.length, ini + 400); i++) pcm[i] = i % 2 ? amp : -amp;
  }
  return Buffer.from(pcm.buffer);
}

test('trilha: acha a grade de batidas e os compassos', () => {
  const g = acharGrade(volumes(estalos({ segundos: 12, bpm: 120, fase: 0.25, forte: 1 })));
  assert.ok(Math.abs(g.bpm - 120) < 0.3, `bpm ${g.bpm}`);
  assert.ok(Math.abs(g.batidas[0] - 0.25) <= 0.02, `fase ${g.batidas[0]}`);
  assert.ok(Math.abs(g.compassos[0] - 0.75) <= 0.03, `compasso ${g.compassos[0]}`); // o tempo forte é o 2º
  assert.ok(g.contraste >= 4, `contraste ${g.contraste}`);
  const ruido = new Int16Array(11000 * 6).map((_, i) => Math.round(Math.sin(i * 0.05) * 3000)); // som contínuo, sem ataques
  assert.ok(acharGrade(volumes(Buffer.from(ruido.buffer))).contraste < 4);
});

// Bumbo sincopado: batida em 0, 1, 1,5... e contratempo forte em 0,25 e 0,75 de cada segundo, como na trilha do
// "Da nota à lista" (18/12/2026). A grade e o compasso devem começar no primeiro som, não no contratempo.
test('trilha: no empate entre batida e contratempo, vence a grade do primeiro som', () => {
  const taxa = 11000, pcm = new Int16Array(taxa * 12);
  const bater = (t, amp) => { const ini = Math.round(t * taxa); for (let i = ini; i < Math.min(pcm.length, ini + 400); i++) pcm[i] = i % 2 ? amp : -amp; };
  for (let s = 0; s < 12; s++) { bater(s, 12000); bater(s + 0.5, 12000); bater(s + 0.25, 12000); bater(s + 0.75, 12000); }
  for (let s = 0; s < 12; s += 0.5) bater(s + 0.125, 3000); // chimbal leve, para não ser só pulso
  const g = acharGrade(volumes(Buffer.from(pcm.buffer)), { bpm: 120 });
  const fora = (t, P) => Math.min(t % P, P - (t % P)); // distância até a grade que passa pelo 0
  assert.ok(fora(g.batidas[0], 0.5) <= 0.02, `fase ${g.batidas[0]}`);
  assert.ok(fora(g.compassos[0], 2) <= 0.02, `compasso ${g.compassos[0]}`);
  assert.equal(primeiroSom(volumes(Buffer.from(pcm.buffer))), 0);
});

test('trilha: compara cortes com as batidas', () => {
  const c = compararCortes([1, 2, 2.8], [1, 2.05, 3.6], 0.1, [1]);
  assert.deepEqual(c.map((x) => x.ok), [true, true, false]);
  assert.deepEqual(c.map((x) => x.compasso), [true, false, false]);
  assert.equal(c[2].diferenca, -0.75);
  assert.equal(compararCortes([10], [1])[0].diferenca, null);
});

test('trilha: pedido e conferir leem o vídeo do projeto', () => {
  const raiz = mkdtempSync(join(tmpdir(), 'trilha-'));
  mkdirSync(join(raiz, 'projetos/p/saida'), { recursive: true }); mkdirSync(join(raiz, 'projetos/p/pecas'));
  writeFileSync(join(raiz, 'projetos/p/saida/promo-1x1-v1.mp4'), 'x');
  writeFileSync(join(raiz, 'projetos/p/saida/promo-1x1-v1.json'), JSON.stringify(META));
  writeFileSync(join(raiz, 'projetos/p/pecas/trilha-v1.mp3'), 'x');
  assert.equal(pedido({ projeto: 'p', video: 'promo-1x1-v1.mp4', raiz }).bpm, 120);
  const audio = estalos({ segundos: 27, bpm: 120, fase: 0.13 }); // grade deslocada 0,13 s: todos os cortes fora
  const rodar = () => ({ status: 0, stdout: audio });
  const r = conferir({ projeto: 'p', video: 'promo-1x1-v1.mp4', musica: 'trilha-v1.mp3', raiz, rodar });
  assert.equal(r.comparacao.length, 6);
  assert.ok(r.comparacao.every((c) => !c.ok && Math.abs(c.diferenca - 0.13) <= 0.02), JSON.stringify(r.comparacao));
  const certo = () => ({ status: 0, stdout: estalos({ segundos: 27, bpm: 120, fase: 0 }) });
  assert.equal(conferir({ projeto: 'p', video: 'promo-1x1-v1.mp4', musica: 'trilha-v1.mp3', raiz, rodar: certo }).comparacao.filter((c) => c.ok && c.compasso).length, 6);
  assert.ok(Math.abs(analisar({ projeto: 'p', musica: 'trilha-v1.mp3', raiz, rodar: certo }).bpm - 120) < 0.3);
  assert.throws(() => conferir({ projeto: 'p', video: 'promo-1x1-v1.mp4', musica: 'nao.mp3', raiz, rodar }), /não encontrada/);
});
