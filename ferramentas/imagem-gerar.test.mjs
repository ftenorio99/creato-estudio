import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gerarImagens, proximaVersao } from './imagem-gerar.mjs';
import { criarKie } from './provedores/kie.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url));
function raizNova(limites = { teto_mensal: 15, perguntar_acima_de_por_tarefa: 1 }) {
  const r = mkdtempSync(join(tmpdir(), 'creato-'));
  mkdirSync(join(r, 'config')); mkdirSync(join(r, 'projetos'));
  cpSync(join(AQUI, '..', 'config', 'modelos.json'), join(r, 'config', 'modelos.json'));
  writeFileSync(join(r, 'config', 'limites.json'), JSON.stringify(limites));
  return r;
}
const falso = (over = {}) => { let k = 0; const p = { chamadas: [],
  criarTarefa: async (m, i) => { p.chamadas.push([m, i]); return `t${++k}`; },
  esperar: async (id) => ({ urls: [`https://cdn.exemplo/${id}.png`], creditos: 4 }),
  baixar: async () => Buffer.from('img'), ...over }; return p; };

test('gera N imagens com versões, metadados e custo registrado', async () => {
  const r = raizNova(), p = falso();
  const out = await gerarImagens({ projeto: 'tenis', prompt: 'um tênis', n: 3, formato: '9:16', raiz: r, provedor: p });
  assert.deepEqual(out.feitos, ['conceito-v1.png', 'conceito-v2.png', 'conceito-v3.png']);
  assert.equal(p.chamadas[0][0], 'seedream/5-5-text-to-image');
  assert.equal(p.chamadas[0][1].size, '1K');
  assert.equal(p.chamadas[0][1].aspect_ratio, '9:16');
  const meta = JSON.parse(readFileSync(join(r, 'projetos/tenis/pecas/conceito-v2.json'), 'utf8'));
  assert.equal(meta.prompt, 'um tênis'); assert.equal(meta.taskId, 't2');
  const linhas = readFileSync(join(r, 'projetos/tenis/custos.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  assert.equal(linhas.length, 3);
  assert.equal(linhas[0].custo, 0.02); // 4 créditos × US$ 0,005: custo real, não a estimativa
  assert.equal(out.gasto, 0.06);
});

test('sem créditos informados, registra a estimativa', async () => {
  const r = raizNova(), p = falso({ esperar: async (id) => ({ urls: [`https://c/${id}.png`], creditos: null }) });
  const out = await gerarImagens({ projeto: 'a', prompt: 'x', raiz: r, provedor: p });
  assert.equal(out.gasto, 0.0072);
  assert.match(readFileSync(join(r, 'projetos/a/custos.jsonl'), 'utf8'), /custo estimado/);
});

test('segunda rodada continua a numeração e não sobrescreve', async () => {
  const r = raizNova();
  await gerarImagens({ projeto: 'a', prompt: 'x', n: 2, raiz: r, provedor: falso() });
  const out = await gerarImagens({ projeto: 'a', prompt: 'y', n: 1, raiz: r, provedor: falso() });
  assert.deepEqual(out.feitos, ['conceito-v3.png']);
  assert.equal(readdirSync(join(r, 'projetos/a/pecas')).length, 6);
});

test('falha de uma tarefa não perde as outras nem cobra a que falhou', async () => {
  const r = raizNova();
  const p = falso({ esperar: async (id) => { if (id === 't2') throw new Error('Tempo limite'); return { urls: [`https://c/${id}.webp`], creditos: 1 }; } });
  const out = await gerarImagens({ projeto: 'a', prompt: 'x', n: 3, raiz: r, provedor: p });
  assert.equal(out.feitos.length, 2); assert.equal(out.falhas.length, 1);
  assert.equal(readFileSync(join(r, 'projetos/a/custos.jsonl'), 'utf8').trim().split('\n').length, 2);
});

test('teto do mês bloqueia e limite por tarefa pede confirmação, sem chamar o provedor', async () => {
  const p = falso();
  const r1 = raizNova({ teto_mensal: 0.001, perguntar_acima_de_por_tarefa: 1 });
  await assert.rejects(gerarImagens({ projeto: 'a', prompt: 'x', n: 1, raiz: r1, provedor: p }), /Bloqueado/);
  const r2 = raizNova({ teto_mensal: 15, perguntar_acima_de_por_tarefa: 0.001 });
  await assert.rejects(gerarImagens({ projeto: 'a', prompt: 'x', n: 1, raiz: r2, provedor: p }), /confirmação/);
  assert.equal(p.chamadas.length, 0);
  const ok = await gerarImagens({ projeto: 'a', prompt: 'x', n: 1, raiz: r2, provedor: p, confirmado: true });
  assert.equal(ok.feitos.length, 1);
});

test('entradas inválidas são recusadas', async () => {
  const r = raizNova(), p = falso();
  await assert.rejects(gerarImagens({ projeto: '../x', prompt: 'x', raiz: r, provedor: p }));
  await assert.rejects(gerarImagens({ projeto: 'a', prompt: ' ', raiz: r, provedor: p }));
  await assert.rejects(gerarImagens({ projeto: 'a', prompt: 'x', n: 99, raiz: r, provedor: p }));
  await assert.rejects(gerarImagens({ projeto: 'a', prompt: 'x', tarefa: 'nao-existe', raiz: r, provedor: p }), /não tem modelo do Kie/);
});

test('proximaVersao ignora outros nomes', () => {
  const d = mkdtempSync(join(tmpdir(), 'v-'));
  for (const f of ['conceito-v1.png', 'conceito-v7.json', 'outro-v9.png']) writeFileSync(join(d, f), '');
  assert.equal(proximaVersao(d, 'conceito'), 8);
});

const resp = (corpo, ok = true, status = 200) => ({ ok, status, json: async () => corpo });
test('kie: cria, espera até success e lê resultUrls', async () => {
  const estados = ['queuing', 'generating', 'success']; let i = 0; const vistos = [];
  const f = async (url, o) => { vistos.push([url, o?.method]);
    if (url.endsWith('/createTask')) return resp({ code: 200, data: { taskId: 'abc' } });
    const s = estados[i++]; return resp({ data: { state: s, resultJson: s === 'success' ? JSON.stringify({ resultUrls: ['https://x/a.png'] }) : '', creditsConsumed: 4 } }); };
  const kie = criarKie({ chave: 'k', fetch: f, esperarMs: async () => {} });
  const id = await kie.criarTarefa('m', { prompt: 'p' });
  assert.deepEqual(await kie.esperar(id), { urls: ['https://x/a.png'], creditos: 4 });
  assert.match(vistos[1][0], /recordInfo\?taskId=abc$/);
});

test('kie: fail, tempo limite, HTTP de erro e chave ausente viram erros claros', async () => {
  const mk = (data, ok = true, st = 200) => criarKie({ chave: 'k', esperarMs: async () => {}, fetch: async () => resp({ msg: 'saldo insuficiente', data }, ok, st) });
  await assert.rejects(mk({ state: 'fail', failMsg: 'conteúdo recusado' }).esperar('t'), /conteúdo recusado/);
  let t = 0;
  await assert.rejects(mk({ state: 'generating' }).esperar('t', { limiteMs: 1000, agora: () => (t += 600) }), /Tempo limite/);
  await assert.rejects(mk(null, false, 402).criarTarefa('m', {}), /HTTP 402: saldo insuficiente/);
  await assert.rejects(mk({}).criarTarefa('m', {}), /não criou a tarefa/);
  assert.throws(() => criarKie({ chave: '' }), /KIE_API_KEY/);
});

test('kie: saldo lê data e recusa resposta sem número', async () => {
  const mk = (c) => criarKie({ chave: 'k', fetch: async () => resp(c) });
  assert.equal(await mk({ code: 200, data: 100.5 }).saldo(), 100.5);
  await assert.rejects(mk({ code: 401, msg: 'chave inválida' }).saldo(), /chave inválida/);
});
