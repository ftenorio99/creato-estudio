import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { registrar, lerLancamentos, resumo, checar } from './custos.mjs';

const limites = { teto_mensal: 15, perguntar_acima_de_por_tarefa: 1 };
const raizNova = () => { const r = mkdtempSync(join(tmpdir(), 'creato-')); mkdirSync(join(r, 'projetos')); return r; };

test('registrar acrescenta linhas e nunca sobrescreve', () => {
  const r = raizNova();
  registrar('tenis', { tarefa: 'imagem_volume', provedor: 'kie', modelo: 'x', custo: '0.02' }, r, new Date('2026-12-10T10:00:00Z'));
  registrar('tenis', { tarefa: 'video_final', provedor: 'openrouter', modelo: 'y', custo: '0.5' }, r, new Date('2026-12-11T10:00:00Z'));
  assert.equal(readFileSync(join(r, 'projetos/tenis/custos.jsonl'), 'utf8').trim().split('\n').length, 2);
});

test('resumo soma só o mês pedido, por projeto e por provedor', () => {
  const r = raizNova();
  registrar('a', { tarefa: 't', provedor: 'kie', modelo: 'x', custo: 0.1 }, r, new Date('2026-12-01T00:00:00Z'));
  registrar('a', { tarefa: 't', provedor: 'kie', modelo: 'x', custo: 0.2 }, r, new Date('2026-12-02T00:00:00Z'));
  registrar('b', { tarefa: 't', provedor: 'openrouter', modelo: 'y', custo: 1 }, r, new Date('2026-12-03T00:00:00Z'));
  registrar('b', { tarefa: 't', provedor: 'kie', modelo: 'x', custo: 9 }, r, new Date('2026-11-30T00:00:00Z'));
  const s = resumo(lerLancamentos(r), '2026-12');
  assert.equal(s.total, 1.3); assert.equal(s.chamadas, 3);
  assert.deepEqual(s.porProjeto, { a: 0.3, b: 1 });
  assert.deepEqual(s.porProvedor, { kie: 0.3, openrouter: 1 });
});

test('checar: ok, perguntar acima do limite por tarefa, bloqueado ao estourar o teto', () => {
  assert.equal(checar(0.5, 0, limites), 'ok');
  assert.equal(checar(1, 0, limites), 'ok');
  assert.equal(checar(1.01, 0, limites), 'perguntar');
  assert.equal(checar(0.5, 14.6, limites), 'bloqueado');
  assert.equal(checar(0.4, 14.6, limites), 'ok');
});

test('registrar recusa dados incompletos e nomes de projeto perigosos', () => {
  const r = raizNova();
  assert.throws(() => registrar('../fora', { tarefa: 't', provedor: 'p', modelo: 'm', custo: 1 }, r));
  assert.throws(() => registrar('ok', { tarefa: 't', provedor: 'p', modelo: 'm' }, r));
  assert.throws(() => registrar('ok', { provedor: 'p', modelo: 'm', custo: 1 }, r));
});

test('linha corrompida no custos.jsonl gera erro claro, não soma errada', () => {
  const r = raizNova(); mkdirSync(join(r, 'projetos/x'));
  writeFileSync(join(r, 'projetos/x/custos.jsonl'), '{"quando":"2026-12-01","custo":1}\nlixo\n');
  assert.throws(() => lerLancamentos(r), /Linha 2 inválida/);
});
