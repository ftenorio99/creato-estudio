import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { listar, carregarFilme, renderizarFilme } from './filme.mjs';
import { cortesDoMeta, lerTrechos, argumentosEditar } from './trilha.mjs';

function raizComFilme() {
  const raiz = mkdtempSync(join(tmpdir(), 'filme-'));
  const c = join(raiz, 'clientes/acme'), p = join(c, 'projetos/app'), f = join(p, 'filmes/um-dia');
  mkdirSync(join(c, 'fontes'), { recursive: true }); mkdirSync(join(p, 'marca'), { recursive: true }); mkdirSync(f, { recursive: true });
  writeFileSync(join(c, 'fontes/Texto.ttf'), 'ttf');
  writeFileSync(join(p, 'marca/simbolo.svg'), '<svg/>');
  writeFileSync(join(p, 'projeto.json'), JSON.stringify({ nome: 'app', pasta_de_trabalho: 'projetos/acme-app' }));
  writeFileSync(join(f, 'index.html'), '<html>filme</html>');
  writeFileSync(join(f, 'filme.json'), JSON.stringify({ formato: '16:9', duracao: 15, fontes: ['Texto.ttf'], arquivos: { 'app-simbolo.svg': 'marca/simbolo.svg' }, cortes: [2, 4, 6], fim: 12 }));
  return raiz;
}

test('filme: lista clientes, projetos e filmes', () => {
  assert.deepEqual(listar(raizComFilme()), [{ cliente: 'acme', projetos: [{ projeto: 'app', filmes: ['um-dia'] }] }]);
});

test('filme: carrega fontes e arquivos e usa a pasta de trabalho do projeto', () => {
  const raiz = raizComFilme();
  const f = carregarFilme({ cliente: 'acme', projeto: 'app', filme: 'um-dia', raiz });
  assert.equal(f.trabalho, 'acme-app');
  assert.deepEqual(f.copias.map((c) => c.para), ['fonts/Texto.ttf', 'app-simbolo.svg']);
  assert.throws(() => carregarFilme({ cliente: 'acme', projeto: 'app', filme: 'outro', raiz }), /não encontrado/);
  assert.throws(() => carregarFilme({ cliente: '../x', projeto: 'app', filme: 'um-dia', raiz }), /inválido/);
});

test('filme: copia peças da pasta de trabalho, fora do Git', () => {
  const raiz = raizComFilme();
  const f = join(raiz, 'clientes/acme/projetos/app/filmes/um-dia/filme.json');
  const meta = JSON.parse(readFileSync(f, 'utf8'));
  writeFileSync(f, JSON.stringify({ ...meta, pecas: { 'mascote.mp4': 'cena/mascote-v1.mp4' } }));
  assert.throws(() => carregarFilme({ cliente: 'acme', projeto: 'app', filme: 'um-dia', raiz }), /Peça do filme não encontrada: projetos\/acme-app\/pecas\/cena\/mascote-v1.mp4/);
  mkdirSync(join(raiz, 'projetos/acme-app/pecas/cena'), { recursive: true });
  writeFileSync(join(raiz, 'projetos/acme-app/pecas/cena/mascote-v1.mp4'), 'mp4');
  const r = carregarFilme({ cliente: 'acme', projeto: 'app', filme: 'um-dia', raiz });
  assert.deepEqual(r.copias.map((c) => c.para), ['fonts/Texto.ttf', 'app-simbolo.svg', 'mascote.mp4']);
  writeFileSync(f, JSON.stringify({ ...meta, pecas: { 'x.mp4': '../segredo.mp4' } }));
  assert.throws(() => carregarFilme({ cliente: 'acme', projeto: 'app', filme: 'um-dia', raiz }), /não encontrada/);
});

test('filme: renderiza com metadados de cortes para a trilha', () => {
  const raiz = raizComFilme();
  const executar = (args, pasta) => { if (args[0] === 'render') writeFileSync(join(pasta, 'render.mp4'), 'mp4'); return { ok: true, saida: '' }; };
  const r = renderizarFilme({ cliente: 'acme', projeto: 'app', filme: 'um-dia', raiz, executar });
  assert.equal(r.video, 'projetos/acme-app/saida/um-dia-16x9-v1.mp4');
  const meta = JSON.parse(readFileSync(join(raiz, 'projetos/acme-app/saida/um-dia-16x9-v1.json'), 'utf8'));
  assert.deepEqual([meta.cortes, meta.fim, meta.cliente], [[2, 4, 6], 12, 'acme']);
  assert.ok(existsSync(join(raiz, 'projetos/acme-app/cenas/um-dia-16x9-v1.cena/assets/fonts/Texto.ttf')));
  assert.deepEqual(cortesDoMeta(meta), { duracao: 15, cortes: [2, 4, 6], fim: 12, segundos: 2 });
});

test('trilha editar: trechos e argumentos do FFmpeg', () => {
  const t = lerTrechos('0-10, 10-12:noite, 18-21');
  assert.deepEqual(t.map((x) => x.efeito), [null, 'noite', null]);
  assert.throws(() => lerTrechos('5-2'), /inválido/);
  assert.throws(() => lerTrechos('0-2:eco'), /desconhecido/);
  const a = argumentosEditar({ entrada: 'm.mp3', trechos: t, destino: 'd.wav' });
  const f = a[a.indexOf('-filter_complex') + 1];
  assert.match(f, /\[0:a\]atrim=10:12,asetpts=PTS-STARTPTS,lowpass=f=500,volume=-9dB/);
  assert.match(f, /concat=n=3:v=0:a=1,afade=t=out:st=14\.00:d=1\[s\]$/);
  assert.ok(a.includes('-n'));
});
