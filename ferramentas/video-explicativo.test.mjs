import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lerRoteiro, montarHtml, montarExplicativo } from './video-explicativo.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url));
const EXEMPLO = JSON.parse(readFileSync(join(AQUI, '..', 'receitas', 'explicativo', 'roteiro-exemplo.json'), 'utf8'));
const MODELO = readFileSync(join(AQUI, '..', 'modelos-de-cena', 'explicativo', 'modelo.html'), 'utf8');
const cena = (c) => ({ cenas: [c] });

test('explicativo: o roteiro de exemplo vira 5 cenas com tempos encadeados', () => {
  const { html, duracao } = montarHtml({ modelo: MODELO, roteiro: EXEMPLO, largura: 1920, altura: 1080 });
  assert.equal(duracao, 19.9); // 3,5 + (2,5 + 3 × 1,3) + 3,5 + 3,5 + 3
  assert.match(html, /data-composition-id="main" data-start="0" data-duration="19.9"/);
  assert.match(html, /id="cena2" class="cena clip" data-start="3.5" data-duration="6.9"/);
  assert.match(html, /id="cena5" class="cena clip escura" data-start="16.9" data-duration="3"/); // a última não sobra além do fim
  assert.match(html, /05 \/ 05/);
  assert.equal(html.match(/class="item entra"/g).length, 3);
  assert.match(html, /--u: 12\.42px/); // deitado: 10,8 × 1,15
  assert.doesNotMatch(html, /\{\{[A-Z_]+\}\}/); // nenhum marcador ficou sem preencher
  assert.doesNotMatch(html, /gsap\.from\(|Math\.random|Date\.now/);
});

test('explicativo: escapa o texto e encolhe cenas carregadas', () => {
  const { html } = montarHtml({ modelo: MODELO, largura: 1080, altura: 1080, roteiro: { cenas: [
    { tipo: 'frase', texto: 'A <b> & "c"' },
    { tipo: 'titulo', texto: 'Um título com mais de quarenta letras para encolher' }] } });
  assert.match(html, /A &#60;b&#62; &#38; &#34;c&#34;/);
  assert.match(html, /id="cena1" class="cena clip" /);
  assert.match(html, /id="cena2" class="cena clip compacta"/);
  assert.match(html, /--u: 9\.72px/); // quadrado: 10,8 × 0,9
});

test('explicativo: recusa roteiros errados com a cena indicada', () => {
  assert.throws(() => lerRoteiro({}), /1 a 12 cenas/);
  assert.throws(() => lerRoteiro(cena({ tipo: 'video', texto: 'x' })), /Cena 1: tipo "video" não existe/);
  assert.throws(() => lerRoteiro(cena({ tipo: 'titulo' })), /Cena 1: falta o texto/);
  assert.throws(() => lerRoteiro(cena({ tipo: 'titulo', texto: 'x'.repeat(61) })), /passa de 60/);
  assert.throws(() => lerRoteiro(cena({ tipo: 'topicos', titulo: 'x', itens: ['um'] })), /2 a 5 tópicos/);
  assert.throws(() => lerRoteiro(cena({ tipo: 'topicos', titulo: 'x', itens: ['um', 'x'.repeat(49)] })), /tópico 2: passa de 48/);
  assert.throws(() => lerRoteiro(cena({ tipo: 'numero', valor: '1', legenda: 5 })), /deve ser texto/);
  assert.throws(() => lerRoteiro(cena({ tipo: 'frase', texto: 'x', segundos: 40 })), /segundos/);
  assert.throws(() => lerRoteiro({ cor: 'roxo', cenas: [{ tipo: 'frase', texto: 'x' }] }), /hexadecimais/);
  assert.equal(lerRoteiro(cena({ tipo: 'topicos', titulo: 'x', itens: ['a', 'b'], segundos: 4 })).cenas[0].segundos, 4);
});

test('explicativo: lê o roteiro do projeto, versiona e não sai da pasta', () => {
  const raiz = mkdtempSync(join(tmpdir(), 'creato-expl-'));
  mkdirSync(join(raiz, 'projetos', 'p'), { recursive: true });
  writeFileSync(join(raiz, 'projetos', 'p', 'roteiro.json'), JSON.stringify(EXEMPLO));
  writeFileSync(join(raiz, 'projetos', 'p', 'quebrado.json'), '{ nada');
  const chamadas = [];
  const executar = (args) => { chamadas.push(args[0]); if (args[0] === 'render') writeFileSync(args[2], 'mp4'); return { ok: true, saida: '' }; };
  const r = montarExplicativo({ projeto: 'p', raiz, executar });
  assert.deepEqual(chamadas, ['check', 'render']);
  assert.equal(r.video, 'projetos/p/saida/explicativo-16x9-v1.mp4');
  assert.equal(montarExplicativo({ projeto: 'p', raiz, soMontar: true }).cena, 'projetos/p/cenas/explicativo-16x9-v2.cena');
  const meta = JSON.parse(readFileSync(join(raiz, 'projetos/p/saida/explicativo-16x9-v1.json'), 'utf8'));
  assert.equal(meta.cenas, 5); assert.equal(meta.custo, 0);
  assert.throws(() => montarExplicativo({ projeto: 'p', roteiro: '../../x.json', raiz }), /nome de um arquivo/);
  assert.throws(() => montarExplicativo({ projeto: 'p', roteiro: 'nao-tem.json', raiz }), /não encontrado/);
  assert.throws(() => montarExplicativo({ projeto: 'p', roteiro: 'quebrado.json', raiz }), /JSON válido/);
  assert.throws(() => montarExplicativo({ projeto: 'p', formato: '4:5', raiz }), /formato/);
});
