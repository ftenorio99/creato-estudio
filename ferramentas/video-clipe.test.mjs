import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { gerarClipe } from './video-clipe.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url));
async function raizNova(limites = { teto_mensal: 15, perguntar_acima_de_por_tarefa: 1 }) {
  const r = mkdtempSync(join(tmpdir(), 'creato-clipe-'));
  mkdirSync(join(r, 'config')); mkdirSync(join(r, 'projetos', 'p', 'pecas'), { recursive: true });
  cpSync(join(AQUI, '..', 'config', 'modelos.json'), join(r, 'config', 'modelos.json'));
  writeFileSync(join(r, 'config', 'limites.json'), JSON.stringify(limites));
  const img = (w, h, alfa) => sharp({ create: { width: w, height: h, channels: alfa ? 4 : 3, background: alfa ? { r: 1, g: 2, b: 3, alpha: 0.5 } : { r: 1, g: 2, b: 3 } } });
  await img(512, 512).jpeg().toFile(join(r, 'projetos/p/pecas/foto-v1.jpg'));
  await img(512, 512).jpeg().toFile(join(r, 'projetos/p/pecas/fim-v1.jpg'));
  await img(512, 512, true).png().toFile(join(r, 'projetos/p/pecas/recorte-v1.png'));
  await img(100, 100).jpeg().toFile(join(r, 'projetos/p/pecas/pequena-v1.jpg'));
  return r;
}
const falso = (creditos = 40) => { const p = { tarefas: [], envios: [], espera: null,
  enviar: async (d, nome) => { p.envios.push(nome); return `https://envio.exemplo/${nome}`; },
  criarTarefa: async (m, i) => { p.tarefas.push([m, i]); return 't1'; },
  esperar: async (id, op) => { p.espera = op; return { urls: ['https://cdn.exemplo/t1.mp4'], creditos }; },
  baixar: async () => Buffer.from('mp4') }; return p; };

test('clipe de rascunho: 480P sem áudio, custo real por créditos e pai registrado', async () => {
  const r = await raizNova(), p = falso(40);
  const out = await gerarClipe({ projeto: 'p', arquivo: 'foto-v1.jpg', prompt: ' câmera se aproxima ', raiz: r, provedor: p });
  assert.deepEqual(out.feitos, ['foto-clipe-v1.mp4']);
  assert.equal(out.estimativa, 0.2); // 5 s × US$ 0,04
  assert.equal(out.gasto, 0.2); // 40 créditos × US$ 0,005
  const [modelo, input] = p.tarefas[0];
  assert.equal(modelo, 'wan/3-0-video');
  assert.deepEqual(input, { resolution: '480P', audio: false, prompt: 'câmera se aproxima', first_frame_url: 'https://envio.exemplo/foto-v1.jpg', aspect_ratio: 'adaptive', duration: 5 });
  assert.equal(p.espera.limiteMs, 600000);
  const meta = JSON.parse(readFileSync(join(r, 'projetos/p/pecas/foto-clipe-v1.json'), 'utf8'));
  assert.equal(meta.pai, 'foto-v1.jpg'); assert.equal(meta.segundos, 5); assert.equal(meta.qualidade, 'rascunho');
  assert.match(readFileSync(join(r, 'projetos/p/custos.jsonl'), 'utf8'), /"custo":0.2.*40 créditos Kie/);
});

test('clipe final: 720P com áudio, quadro final e resolução sempre explícita', async () => {
  const r = await raizNova(), p = falso(null);
  const out = await gerarClipe({ projeto: 'p', arquivo: 'foto-v1.jpg', ate: 'fim-v1.jpg', prompt: 'x', segundos: 4, final: true, formato: '9:16', raiz: r, provedor: p });
  const input = p.tarefas[0][1];
  assert.equal(input.resolution, '720P'); assert.equal(input.audio, true);
  assert.equal(input.last_frame_url, 'https://envio.exemplo/fim-v1.jpg');
  assert.equal(out.gasto, 0.32); // sem créditos informados: estimativa de 4 s × US$ 0,08
});

test('acima do limite por tarefa pede confirmação antes de enviar qualquer arquivo', async () => {
  const r = await raizNova(), p = falso();
  await assert.rejects(gerarClipe({ projeto: 'p', arquivo: 'foto-v1.jpg', prompt: 'x', segundos: 15, final: true, raiz: r, provedor: p }), /Precisa de confirmação: custo estimado de US\$ 1\.20/);
  assert.equal(p.envios.length, 0); assert.equal(p.tarefas.length, 0);
  const ok = await gerarClipe({ projeto: 'p', arquivo: 'foto-v1.jpg', prompt: 'x', segundos: 15, final: true, confirmado: true, raiz: r, provedor: p });
  assert.equal(ok.feitos.length, 1);
});

test('teto do mês bloqueia mesmo com confirmação', async () => {
  const r = await raizNova({ teto_mensal: 0.1, perguntar_acima_de_por_tarefa: 1 }), p = falso();
  await assert.rejects(gerarClipe({ projeto: 'p', arquivo: 'foto-v1.jpg', prompt: 'x', confirmado: true, raiz: r, provedor: p }), /Bloqueado/);
  assert.equal(p.envios.length, 0);
});

test('recusa entradas que fariam a tarefa falhar, sem gastar', async () => {
  const r = await raizNova(), p = falso(), base = { projeto: 'p', arquivo: 'foto-v1.jpg', prompt: 'x', raiz: r, provedor: p };
  await assert.rejects(gerarClipe({ ...base, prompt: ' ' }), /prompt/);
  await assert.rejects(gerarClipe({ ...base, segundos: 31 }), /segundos/);
  await assert.rejects(gerarClipe({ ...base, segundos: 2.5 }), /segundos/);
  await assert.rejects(gerarClipe({ ...base, formato: '4:5' }), /formato/);
  await assert.rejects(gerarClipe({ ...base, arquivo: 'recorte-v1.png' }), /transparência/);
  await assert.rejects(gerarClipe({ ...base, arquivo: 'pequena-v1.jpg' }), /240 a 8000/);
  await assert.rejects(gerarClipe({ ...base, arquivo: '../segredo.jpg' }), /Peça inválida/);
  assert.equal(p.envios.length, 0); assert.equal(p.tarefas.length, 0);
});

test('efeito do catálogo: monta o prompt com o sujeito, usa a duração do efeito e registra o nome', async () => {
  const r = await raizNova(), p = falso(40);
  cpSync(join(AQUI, '..', 'config', 'efeitos.json'), join(r, 'config', 'efeitos.json'));
  await gerarClipe({ projeto: 'p', arquivo: 'foto-v1.jpg', efeito: 'orbita', sujeito: 'the white sneaker', prompt: 'Warm light.', raiz: r, provedor: p });
  const input = p.tarefas[0][1];
  assert.match(input.prompt, /^Camera .*around the white sneaker .* Warm light\.$/);
  assert.doesNotMatch(input.prompt, /\{\{/);
  assert.equal(input.duration, 5);
  assert.equal(JSON.parse(readFileSync(join(r, 'projetos/p/pecas/foto-clipe-v1.json'), 'utf8')).efeito, 'orbita');
});

test('efeito: falha antes de gastar sem sujeito, sem último quadro ou com nome errado', async () => {
  const r = await raizNova(), p = falso();
  cpSync(join(AQUI, '..', 'config', 'efeitos.json'), join(r, 'config', 'efeitos.json'));
  await assert.rejects(gerarClipe({ projeto: 'p', arquivo: 'foto-v1.jpg', efeito: 'orbita', raiz: r, provedor: p }), /precisa de --sujeito/);
  await assert.rejects(gerarClipe({ projeto: 'p', arquivo: 'foto-v1.jpg', efeito: 'troca-de-cenario', sujeito: 'x', raiz: r, provedor: p }), /precisa do último quadro/);
  await assert.rejects(gerarClipe({ projeto: 'p', arquivo: 'foto-v1.jpg', efeito: 'nao-existe', raiz: r, provedor: p }), /Efeito desconhecido/);
  assert.equal(p.envios.length, 0); assert.equal(p.tarefas.length, 0);
});

test('catálogo de efeitos: todo efeito tem descrição, duração válida e prompt com o sujeito', () => {
  const { efeitos, categorias } = JSON.parse(readFileSync(join(AQUI, '..', 'config', 'efeitos.json'), 'utf8'));
  assert.ok(Object.keys(efeitos).length >= 100);
  assert.equal(Object.keys(categorias).length, 10);
  for (const [nome, e] of Object.entries(efeitos)) {
    assert.match(nome, /^[a-z0-9-]+$/);
    assert.ok(e.descricao && Number.isInteger(e.segundos) && e.segundos >= 2 && e.segundos <= 30, nome);
    assert.ok(e.prompt.includes('{{sujeito}}'), nome);
    assert.match(e.prompt, /No text/i, nome);
    assert.ok(categorias[e.categoria], `${nome}: categoria ${e.categoria}`);
  }
});
