import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { montarHtml, montarProduto3d } from './video-produto3d.mjs';
import { espalhar, tirarQuadros, momentosDosCortes } from './quadros.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url));
const MODELO = readFileSync(join(AQUI, '..', 'modelos-de-cena', 'produto-3d', 'modelo.html'), 'utf8');
const base = { modelo: MODELO, produto: 'produto.png', frase: 'Leve <como> o dia', chamada: 'Conheça', largura: 1080, altura: 1920 };

test('produto 3D: tempos, texto escapado e regras do HyperFrames', () => {
  const { html, duracao } = montarHtml(base);
  assert.equal(duracao, 9); // 6 s de cena + 3 s de cartão final
  assert.match(html, /id="palco" class="clip" data-start="0" data-duration="9"/);
  assert.match(html, /id="fim" class="cena clip" data-start="6" data-duration="3"/);
  assert.match(html, /Leve &#60;como&#62; o dia/);
  assert.match(html, /<script src="lib\/three\.min\.js">/);
  assert.match(html, /hf-seek/);
  assert.doesNotMatch(html, /\{\{[A-Z_]+\}\}/);
  assert.doesNotMatch(html, /requestAnimationFrame|Math\.random|Date\.now|setTimeout/);
  assert.match(montarHtml({ ...base, largura: 1920, altura: 1080 }).html, /max-width: 40%/);
});

test('produto 3D: recusa entradas erradas', () => {
  assert.throws(() => montarHtml({ ...base, frase: ' ' }), /--frase é obrigatória/);
  assert.throws(() => montarHtml({ ...base, chamada: 'x'.repeat(61) }), /--chamada longa demais/);
  assert.throws(() => montarHtml({ ...base, segundos: 2 }), /segundos/);
  assert.throws(() => montarHtml({ ...base, cor: 'roxo' }), /hexadecimais/);
});

test('produto 3D: exige recorte transparente, apara a sobra e leva o Three.js junto', async () => {
  const raiz = mkdtempSync(join(tmpdir(), 'creato-3d-'));
  const pecas = join(raiz, 'projetos', 'p', 'pecas'); mkdirSync(pecas, { recursive: true });
  // Um quadrado opaco de 100 px no meio de 400 px transparentes.
  await sharp({ create: { width: 400, height: 400, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: { create: { width: 100, height: 100, channels: 4, background: { r: 200, g: 30, b: 30, alpha: 1 } } }, left: 150, top: 150 }]).png().toFile(join(pecas, 'tenis-recorte-v1.png'));
  await sharp({ create: { width: 50, height: 50, channels: 3, background: '#ffffff' } }).png().toFile(join(pecas, 'opaco-v1.png'));
  await sharp({ create: { width: 50, height: 50, channels: 3, background: '#ffffff' } }).jpeg().toFile(join(pecas, 'foto-v1.jpg'));
  const op = { projeto: 'p', frase: 'Um', chamada: 'Fim', soMontar: true, raiz };
  const r = await montarProduto3d({ ...op, arquivo: 'tenis-recorte-v1.png' });
  assert.equal(r.cena, 'projetos/p/cenas/produto3d-9x16-v1.cena');
  const m = await sharp(join(raiz, r.cena, 'assets', 'produto.png')).metadata();
  assert.deepEqual([m.width, m.height], [100, 100]);
  assert.ok(existsSync(join(raiz, r.cena, 'lib', 'three.min.js')));
  await assert.rejects(montarProduto3d({ ...op, arquivo: 'opaco-v1.png' }), /fundo transparente/);
  await assert.rejects(montarProduto3d({ ...op, arquivo: 'foto-v1.jpg' }), /PNG com fundo transparente/);
  await assert.rejects(montarProduto3d({ ...op, arquivo: 'tenis-recorte-v1.png', formato: '4:5' }), /formato/);
});

test('quadros: momentos no meio de cada trecho', () => {
  assert.deepEqual(espalhar(12, 4), [1.5, 4.5, 7.5, 10.5]);
  assert.deepEqual(espalhar(9, 3), [1.5, 4.5, 7.5]);
});

test('quadros: antes e depois de cada corte', () => {
  assert.deepEqual(momentosDosCortes({ duracao: 15, cortes: [4, 8], fim: 12 }, 15), [3.95, 4.05, 7.95, 8.05, 11.95, 12.05]);
  assert.equal(momentosDosCortes({ duracao: 20, cortes: [1, 2, 3, 4, 5, 6, 7, 8] }, 20).length, 12);
  assert.throws(() => momentosDosCortes({ duracao: 10, cortes: [] }, 10), /cortes/);
});

test('quadros: monta a folha versionada sem sobrescrever', async () => {
  const raiz = mkdtempSync(join(tmpdir(), 'creato-q-'));
  const saida = join(raiz, 'projetos', 'p', 'saida'); mkdirSync(saida, { recursive: true });
  writeFileSync(join(saida, 'promo-9x16-v1.mp4'), 'x');
  const quadro = await sharp({ create: { width: 304, height: 540, channels: 3, background: '#336699' } }).png().toBuffer();
  const pedidos = [];
  const rodar = (bin, args) => {
    if (bin === 'ffprobe') return { status: 0, stdout: '10.0\n' };
    pedidos.push(Number(args[args.indexOf('-ss') + 1])); writeFileSync(args.at(-1), quadro); return { status: 0, stderr: '' };
  };
  const r = await tirarQuadros({ projeto: 'p', video: 'promo-9x16-v1.mp4', n: 5, raiz, rodar });
  assert.equal(r.arquivo, 'promo-9x16-quadros-v1.jpg');
  assert.deepEqual(pedidos, [1, 3, 5, 7, 9]);
  const m = await sharp(join(saida, r.arquivo)).metadata();
  assert.deepEqual([m.width, m.height], [4 * 304 + 5 * 8, 2 * 540 + 3 * 8]); // 5 quadros em pé: linhas de 4
  assert.equal((await tirarQuadros({ projeto: 'p', video: 'promo-9x16-v1.mp4', tempos: [2], raiz, rodar })).arquivo, 'promo-9x16-quadros-v2.jpg');
  await assert.rejects(tirarQuadros({ projeto: 'p', video: 'promo-9x16-v1.mp4', tempos: [11], raiz, rodar }), /entre 0 e 10/);
  await assert.rejects(tirarQuadros({ projeto: 'p', video: 'promo-9x16-v1.mp4', n: 1, raiz, rodar }), /--n/);
});

test('detector: escolhe a cena, traduz os achados e não sai da pasta', async () => {
  const { detectar } = await import('./detectar.mjs');
  const raiz = mkdtempSync(join(tmpdir(), 'creato-det-'));
  for (const c of ['promo-9x16-v1.cena', 'promo-9x16-v2.cena']) { mkdirSync(join(raiz, 'projetos', 'p', 'cenas', c), { recursive: true }); writeFileSync(join(raiz, 'projetos', 'p', 'cenas', c, 'index.html'), '<html></html>'); }
  const vistos = [];
  const achado = [{ antipattern: 'tight-leading', name: 'Tight line height', severity: 'warning', line: 49, snippet: 'line-height 1.25x (need >=1.3)', description: 'x' }];
  const rodar = (alvo) => { vistos.push(alvo); return { status: 0, stdout: JSON.stringify(alvo.includes('-v1.') ? achado : []), stderr: '' }; };
  const r = detectar({ projeto: 'p', cena: 'promo-9x16-v1.cena', raiz, rodar });
  assert.deepEqual(r.achados, [{ regra: 'tight-leading', nome: 'Tight line height', linha: 49, detalhe: 'line-height 1.25x (need >=1.3)', gravidade: 'warning', explicacao: 'x' }]);
  assert.ok(vistos[0].endsWith(join('cenas', 'promo-9x16-v1.cena', 'index.html')));
  assert.equal(detectar({ projeto: 'p', cena: 'promo-9x16-v2.cena', raiz, rodar }).achados.length, 0);
  assert.throws(() => detectar({ projeto: 'p', cena: '../../x.cena', raiz, rodar }), /Cena não encontrada/);
  assert.throws(() => detectar({ projeto: 'vazio', raiz, rodar }), /não tem cenas/);
  assert.throws(() => detectar({ projeto: 'p', cena: 'promo-9x16-v1.cena', raiz, rodar: () => ({ status: 1, stdout: 'falhou', stderr: 'erro y' }) }), /não respondeu como esperado/);
});
