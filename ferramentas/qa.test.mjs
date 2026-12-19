import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estatisticas, analisarImagem, compararCortes, lerVolume, analisarSom, veredictos, mediana, trechos } from './lib/qa.mjs';
import { momentosDoCelular, momentosDoComeco } from './quadros.mjs';

// Quadros sintéticos de 8x4 em cinza: cada quadro é um padrão com um nível de brilho e um "movimento" leve.
const W = 8, H = 4;
function filme(niveis) {
  const buf = Buffer.alloc(niveis.length * W * H);
  niveis.forEach((v, i) => { for (let k = 0; k < W * H; k++) buf[i * W * H + k] = Math.min(255, Math.max(0, v + ((k * 7 + i) % 3) + (k % 2) * 40)); });
  return buf;
}
const sem = { congelado: 1 };

test('qa: mediana e trechos', () => {
  assert.equal(mediana([3, 1, 2]), 2);
  assert.equal(mediana([4, 1, 2, 3]), 2.5);
  assert.deepEqual(trechos([false, true, true, false, true]), [[1, 3], [4, 5]]);
});

test('qa: acha o corte, a piscada e a tela travada', () => {
  // 0-9 em 50, corte para 150 em 10, piscada em 20 (um quadro em 250), parado de 25 a 59 (sem movimento).
  const niveis = Array.from({ length: 60 }, (_, i) => (i < 10 ? 50 : 150));
  niveis[20] = 250;
  const buf = filme(niveis);
  // tela travada: copia o quadro 25 sobre os seguintes
  for (let i = 26; i < 60; i++) buf.copy(buf, i * W * H, 25 * W * H, 26 * W * H);
  const img = analisarImagem(estatisticas(buf, W, H), 30, sem);
  assert.deepEqual(img.passagens.map((g) => g.de), [0.333]);
  assert.deepEqual(img.piscadas, [0.667]);
  assert.equal(img.travados.length, 1);
  assert.equal(img.travados[0].ateOFim, true);
});

test('qa: cortes contra o plano, com a passagem de vários quadros', () => {
  const passagens = [{ de: 1.9, ate: 2.0 }, { de: 3.867, ate: 3.867 }, { de: 9, ate: 9 }];
  const c = compararCortes(passagens, [2, 4, 6], 30);
  assert.deepEqual(c.erros, [0, -3.99]);
  assert.deepEqual(c.faltando, [6]);
  assert.deepEqual(c.foraDoPlano, [9]);
  assert.equal(compararCortes(passagens, [], 30), null);
});

test('qa: lê volume e pico do ebur128', () => {
  const log = 'lixo\n[Parsed_ebur128_0] Summary:\n\n  Integrated loudness:\n    I:         -16.3 LUFS\n\n  True peak:\n    Peak:       -1.2 dBFS\n';
  assert.deepEqual(lerVolume(log), { lufs: -16.3, pico: -1.2 });
  assert.deepEqual(lerVolume('sem resumo'), { lufs: null, pico: null });
});

test('qa: silêncio antes do pico', () => {
  const sr = 1000, x = new Float32Array(4 * sr);
  for (let i = 0; i < x.length; i++) x[i] = i < 1000 ? 0.1 * Math.sin(i) : i < 2000 ? 0 : i < 2200 ? 0.9 * Math.sin(i) : 0.1 * Math.sin(i);
  const s = analisarSom(x, sr);
  assert.ok(s.silencios.some((z) => z.de <= 1.05 && z.ate >= 1.9));
  assert.ok(s.noMaisAlto >= 2 && s.noMaisAlto <= 2.2);
  assert.equal(s.silencioAntesDoPico, true);
});

const base = {
  sonda: { fps: 30, duracao: 15, som: true, variavel: false },
  imagem: { quadro0: { brilho: 40, contraste: 30 }, piscadas: [], saltos: [], cortes: [], passagens: [], travados: [], lisos: [] },
  cortes: null, volume: { lufs: -16.2, pico: -1.3 }, som: null, marcos: [],
};
const nivelDe = (v, item) => v.find((c) => c.item === item)?.nivel;

test('qa: vereditos calibrados para os filmes do estúdio', () => {
  assert.equal(nivelDe(veredictos(base), 'quadro 0'), 'ok');
  assert.equal(nivelDe(veredictos({ ...base, imagem: { ...base.imagem, quadro0: { brilho: 6, contraste: 27 } } }), 'quadro 0'), 'aviso');
  assert.equal(nivelDe(veredictos({ ...base, imagem: { ...base.imagem, quadro0: { brilho: 0, contraste: 0 } } }), 'quadro 0'), 'falha');
  assert.equal(nivelDe(veredictos({ ...base, volume: { lufs: -19, pico: -1.3 } }), 'volume'), 'falha');
  assert.equal(nivelDe(veredictos({ ...base, imagem: { ...base.imagem, piscadas: [3] } }), 'piscadas de um quadro'), 'falha');
  // cortes: todos suaves é info; cortina até 0,2 s é info; mais que isso falha
  const corte = (erroMaximo, faltando = []) => ({ ...base, cortes: { erroMaximo, erros: [erroMaximo], faltando, foraDoPlano: [], planejados: 2 } });
  assert.equal(nivelDe(veredictos({ ...base, cortes: { erroMaximo: 0, erros: [], faltando: [2, 4], foraDoPlano: [], planejados: 2 } }), 'cortes contra o plano'), 'info');
  assert.equal(nivelDe(veredictos(corte(0.99)), 'cortes contra o plano'), 'ok');
  assert.equal(nivelDe(veredictos(corte(4)), 'cortes contra o plano'), 'info');
  assert.equal(nivelDe(veredictos(corte(9)), 'cortes contra o plano'), 'falha');
  // pausa curta é leitura, longa é aviso, a do fim é o cartão final
  const trav = [{ de: 4, ate: 5.5, segundos: 1.5, ateOFim: false }, { de: 6, ate: 8.5, segundos: 2.5, ateOFim: false }, { de: 12, ate: 15, segundos: 3, ateOFim: true }];
  const v = veredictos({ ...base, imagem: { ...base.imagem, travados: trav } });
  assert.equal(nivelDe(v, 'pausas de leitura'), 'info');
  assert.equal(v.filter((c) => c.item === 'tela travada').length, 1);
  assert.equal(nivelDe(v, 'final parado'), 'info');
  // quadro vazio no corte é a passagem; fora dele, aviso
  const lisos = [{ de: 8, ate: 8.03 }, { de: 5, ate: 5.03 }];
  const v2 = veredictos({ ...base, marcos: [8], imagem: { ...base.imagem, lisos } });
  assert.equal(nivelDe(v2, 'quadros vazios nas passagens'), 'info');
  assert.match(v2.find((c) => c.item === 'quadros lisos').detalhe, /^5-5.03 s/);
  assert.equal(nivelDe(veredictos({ ...base, sonda: { ...base.sonda, som: false } }), 'som'), 'info');
});

test('qa: momentos das folhas do celular e do começo', () => {
  assert.deepEqual(momentosDoCelular(3.2), [0.5, 1.5, 2.5]);
  assert.equal(momentosDoCelular(120).length, 60);
  assert.deepEqual(momentosDoComeco(15), [0, 0.5, 1, 1.5, 2, 2.5, 3]);
  assert.deepEqual(momentosDoComeco(1.2), [0, 0.5, 1]);
});
