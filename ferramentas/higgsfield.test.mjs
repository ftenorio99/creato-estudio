import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { criarHiggsfield, argumentosCli } from './provedores/higgsfield.mjs';
import { nomeDoProvedor, prepararPago } from './lib/pago.mjs';
import { gerarImagens } from './imagem-gerar.mjs';
import { editarImagem } from './imagem-editar.mjs';
import { gerarClipe } from './video-clipe.mjs';
import { narrarPago } from './narrar.mjs';
import { gerarTrilha } from './trilha.mjs';
import { listarEfeitos } from './efeitos.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url));
const USD = 0.0704;

async function raizNova(limites = { teto_mensal: 20, perguntar_acima_de_por_tarefa: 1 }) {
  const r = mkdtempSync(join(tmpdir(), 'creato-hf-'));
  mkdirSync(join(r, 'config')); mkdirSync(join(r, 'projetos', 'p', 'pecas'), { recursive: true });
  cpSync(join(AQUI, '..', 'config', 'modelos.json'), join(r, 'config', 'modelos.json'));
  writeFileSync(join(r, 'config', 'limites.json'), JSON.stringify(limites));
  const img = () => sharp({ create: { width: 512, height: 512, channels: 3, background: { r: 1, g: 2, b: 3 } } });
  await img().jpeg().toFile(join(r, 'projetos/p/pecas/foto-v1.jpg'));
  await img().jpeg().toFile(join(r, 'projetos/p/pecas/fim-v1.jpg'));
  return r;
}

// Provedor falso com o nome do Higgsfield: registra o que as ferramentas pedem, sem rodar a CLI.
const falso = (creditos = 1) => { let k = 0; const p = { nome: 'higgsfield', tarefas: [], envios: [],
  enviar: async (_d, nome, _pasta, caminho) => { p.envios.push([nome, caminho]); return caminho; },
  criarTarefa: async (m, i) => { p.tarefas.push([m, i]); return `j${++k}`; },
  esperar: async (id) => ({ urls: [`https://d.cloudfront.net/${id}.png`], creditos }),
  baixar: async () => Buffer.from('arquivo') }; return p; };

// CLI falsa: responde por comando, como a CLI real com --json.
function cliFalsa(respostas) {
  const chamadas = [];
  const rodar = async (_bin, args) => {
    chamadas.push(args);
    const chave = args.slice(0, 2).join(' ');
    const r = typeof respostas[chave] === 'function' ? respostas[chave](args) : respostas[chave];
    if (r === undefined) return { code: 1, out: '', err: `Error: comando inesperado ${chave}` };
    return r.code !== undefined ? r : { code: 0, out: JSON.stringify(r), err: '' };
  };
  return { rodar, chamadas };
}

test('argumentosCli: mídia com flag própria, listas repetidas, booleanos em texto e nulos de fora', () => {
  assert.deepEqual(argumentosCli({ prompt: 'a b', image_references: ['/x/1.jpg', '/x/2.jpg'], start_image: '/x/i.jpg', generate_audio: false, duration: 5, end_image: undefined }),
    ['--prompt', 'a b', '--image-references', '/x/1.jpg', '--image-references', '/x/2.jpg', '--start-image', '/x/i.jpg', '--generate_audio', 'false', '--duration', '5']);
});

test('higgsfield: cria, espera pelo get e acha o custo real no extrato', async () => {
  const { rodar, chamadas } = cliFalsa({
    'generate create': { id: 'job-1', status: 'queued' },
    'generate wait': { code: 0, out: '', err: '' },
    'generate get': { id: 'job-1', status: 'completed', created_at: '2026-12-18T14:19:02.873Z', result_url: 'https://d.cloudfront.net/a.png' },
    'account transactions': [
      { action: 'spend', created_at: '2026-12-18T12:00:00.000Z', credits: -9 },
      { action: 'spend', created_at: '2026-12-18T14:19:02.919Z', credits: -1.5 },
    ],
  });
  const hf = criarHiggsfield({ rodar });
  const id = await hf.criarTarefa('seedream_5_5', { prompt: 'p', resolution: '1k' });
  assert.equal(id, 'job-1');
  assert.deepEqual(chamadas[0], ['generate', 'create', 'seedream_5_5', '--prompt', 'p', '--resolution', '1k']);
  assert.deepEqual(await hf.esperar(id), { urls: ['https://d.cloudfront.net/a.png'], creditos: 1.5 });
  // formato real da CLI 1.2.2: lista com o número da tarefa
  const real = criarHiggsfield({ rodar: cliFalsa({ 'generate create': ['80713134-1d00-431b-9798-178d39b4f585'] }).rodar });
  assert.equal(await real.criarTarefa('seedream_5_5', { prompt: 'p' }), '80713134-1d00-431b-9798-178d39b4f585');
});

test('higgsfield: duas tarefas no mesmo instante não pegam o mesmo lançamento do extrato', async () => {
  const jobs = { a: '2026-12-18T10:00:00.100Z', b: '2026-12-18T10:00:00.200Z' };
  const { rodar } = cliFalsa({
    'generate wait': { code: 0, out: '', err: '' },
    'generate get': (args) => ({ id: args[2], status: 'completed', created_at: jobs[args[2]], result_url: `https://c/${args[2]}.png` }),
    'account transactions': [
      { action: 'spend', created_at: '2026-12-18T10:00:00.150Z', credits: -1 },
      { action: 'spend', created_at: '2026-12-18T10:00:00.250Z', credits: -1 },
      { action: 'refund', created_at: '2026-12-18T10:00:00.120Z', credits: 1 },
    ],
  });
  const hf = criarHiggsfield({ rodar });
  assert.equal((await hf.esperar('a')).creditos, 1);
  assert.equal((await hf.esperar('b')).creditos, 1);
  assert.equal((await hf.esperar('a')).creditos, null); // os dois gastos já foram usados: fica a estimativa
});

test('higgsfield: falha, nsfw, tempo limite, erro da CLI e saída que não é JSON viram erros claros', async () => {
  const comEstado = (status) => criarHiggsfield({ rodar: cliFalsa({ 'generate wait': { code: 1, out: '', err: '' }, 'generate get': { id: 'j', status, created_at: 'x' } }).rodar });
  await assert.rejects(comEstado('failed').esperar('j'), /Higgsfield falhou na tarefa j/);
  await assert.rejects(comEstado('nsfw').esperar('j'), /recusou o conteúdo/);
  await assert.rejects(comEstado('in_progress').esperar('j', { limiteMs: 1000 }), /Tempo limite: tarefa j parada em "in_progress"/);
  const semLogin = criarHiggsfield({ rodar: cliFalsa({ 'account status': { code: 1, out: '', err: 'Error: not authenticated\nHint: run login' } }).rodar });
  await assert.rejects(semLogin.saldo(), /Higgsfield: not authenticated.*auth login/);
  const torta = criarHiggsfield({ rodar: async () => ({ code: 0, out: 'Job criado', err: '' }) });
  await assert.rejects(torta.criarTarefa('m', {}), /não é JSON/);
  const semId = criarHiggsfield({ rodar: cliFalsa({ 'generate create': { status: 'queued' } }).rodar });
  await assert.rejects(semId.criarTarefa('m', {}), /número da tarefa/);
});

test('higgsfield: saldo, estimativa e envio pelo caminho local', async () => {
  const { rodar, chamadas } = cliFalsa({ 'account status': { credits: 65.46, subscription_plan_type: 'starter' }, 'generate cost': { credits: 3.75 } });
  const hf = criarHiggsfield({ rodar });
  assert.equal(await hf.saldo(), 65.46);
  assert.equal(await hf.estimar('wan3_0', { prompt: 'x', duration: 5 }), 3.75);
  assert.deepEqual(chamadas[1], ['generate', 'cost', 'wan3_0', '--prompt', 'x', '--duration', '5']);
  assert.equal(await hf.enviar(Buffer.from(''), 'a.jpg', 'creato/p', '/abs/a.jpg'), '/abs/a.jpg');
  await assert.rejects(hf.enviar(Buffer.from(''), 'a.jpg', 'creato/p'), /caminho local/);
});

test('provedor padrão vem de config/modelos.json; nome explícito e CREATO_PROVEDOR mandam', async () => {
  const r = await raizNova();
  assert.equal(nomeDoProvedor(r), 'higgsfield');
  assert.equal(nomeDoProvedor(r, 'kie'), 'kie');
  assert.equal(nomeDoProvedor(r, { nome: 'higgsfield' }), 'higgsfield');
  assert.equal(nomeDoProvedor(r, {}), 'kie'); // objeto sem nome: os testes antigos simulam o Kie
  process.env.CREATO_PROVEDOR = 'kie';
  try { assert.equal(nomeDoProvedor(r), 'kie'); } finally { delete process.env.CREATO_PROVEDOR; }
});

test('tarefa sem modelo do Higgsfield no config é recusada antes de gastar', async () => {
  const r = await raizNova();
  const cfg = JSON.parse(readFileSync(join(r, 'config/modelos.json'), 'utf8'));
  delete cfg.tarefas.imagem_volume.higgsfield;
  writeFileSync(join(r, 'config/modelos.json'), JSON.stringify(cfg));
  assert.throws(() => prepararPago({ raiz: r, tarefa: 'imagem_volume', n: 1, agora: () => new Date(), provedor: 'higgsfield' }), /não tem modelo do Higgsfield/);
});

test('imagem-gerar pelo Higgsfield: Seedream 5.5 em 1k e custo em créditos do plano', async () => {
  const r = await raizNova(), p = falso(1);
  const out = await gerarImagens({ projeto: 'p', prompt: 'um tênis', formato: '9:16', raiz: r, provedor: p });
  assert.deepEqual(p.tarefas[0], ['seedream_5_5', { resolution: '1k', prompt: 'um tênis', aspect_ratio: '9:16' }]);
  assert.deepEqual(out.feitos, ['conceito-v1.png']);
  const meta = JSON.parse(readFileSync(join(r, 'projetos/p/pecas/conceito-v1.json'), 'utf8'));
  assert.equal(meta.provedor, 'higgsfield'); assert.equal(meta.taskId, 'j1'); assert.equal(meta.creditos, 1);
  const linha = JSON.parse(readFileSync(join(r, 'projetos/p/custos.jsonl'), 'utf8').trim());
  assert.equal(linha.provedor, 'higgsfield'); assert.equal(linha.custo, USD); assert.match(linha.obs, /1 créditos Higgsfield/);
});

test('imagem-editar pelo Higgsfield: manda os caminhos locais em image_references', async () => {
  const r = await raizNova(), p = falso(1.5);
  await editarImagem({ projeto: 'p', arquivo: 'foto-v1.jpg', com: ['fim-v1.jpg'], prompt: 'troque o fundo', raiz: r, provedor: p });
  const [modelo, input] = p.tarefas[0];
  assert.equal(modelo, 'nano_banana_2_1');
  assert.equal(input.resolution, '1k'); assert.equal(input.aspect_ratio, 'auto');
  assert.deepEqual(input.image_references, [join(r, 'projetos/p/pecas/foto-v1.jpg'), join(r, 'projetos/p/pecas/fim-v1.jpg')]);
  assert.equal(input.image_input, undefined);
});

test('video-clipe pelo Higgsfield: start/end image, adaptive vira auto e o preço é por segundo', async () => {
  const r = await raizNova(), p = falso(null);
  const out = await gerarClipe({ projeto: 'p', arquivo: 'foto-v1.jpg', ate: 'fim-v1.jpg', prompt: 'câmera gira', segundos: 4, raiz: r, provedor: p });
  const [modelo, input] = p.tarefas[0];
  assert.equal(modelo, 'wan3_0');
  assert.deepEqual(input, { resolution: '480p', generate_audio: false, prompt: 'câmera gira', start_image: join(r, 'projetos/p/pecas/foto-v1.jpg'),
    end_image: join(r, 'projetos/p/pecas/fim-v1.jpg'), aspect_ratio: 'auto', duration: 4 });
  // sem créditos informados, registra a estimativa: 4 s × 0,75 crédito × US$ 0,0704
  assert.equal(out.gasto, Math.round(4 * 0.75 * USD * 1e6) / 1e6);
  const final = falso(6);
  await gerarClipe({ projeto: 'p', arquivo: 'foto-v1.jpg', prompt: 'x', segundos: 4, final: true, formato: '9:16', raiz: r, provedor: final });
  assert.equal(final.tarefas[0][1].resolution, '720p'); assert.equal(final.tarefas[0][1].generate_audio, true);
  assert.equal(final.tarefas[0][1].aspect_ratio, '9:16');
});

test('narrar pago: voz Helena pelo nome, preço por caractere com mínimo de 50 e texto limpo', async () => {
  const r = await raizNova(), p = falso(null);
  const out = await narrarPago({ projeto: 'p', texto: '  Leve como\n o seu dia. ', voz: 'helena', raiz: r, provedor: p });
  assert.deepEqual(p.tarefas[0], ['text2speech_v2', { variant: 'elevenlabs', voice_type: 'preset', prompt: 'Leve como o seu dia.', voice_id: '3c2b83c0-2e0a-5ae8-998a-a5fe71b7eccd' }]);
  assert.deepEqual(out.feitos, ['narracao-helena-v1.png']); // a extensão vem da URL do provedor (o falso devolve .png)
  assert.equal(out.estimativa, Math.round(50 * 0.003 * USD * 1e6) / 1e6); // 20 caracteres cobram como 50 (0,15 crédito)
  const longo = await narrarPago({ projeto: 'p', texto: 'a'.repeat(200), voz: 'livia', raiz: r, provedor: falso(0.6) });
  assert.equal(longo.estimativa, Math.round(200 * 0.003 * USD * 1e6) / 1e6);
  assert.equal(longo.gasto, Math.round(0.6 * USD * 1e6) / 1e6);
  await assert.rejects(narrarPago({ projeto: 'p', texto: 'oi', voz: 'zeca', raiz: r, provedor: falso() }), /Voz desconhecida: zeca. Vozes pagas: helena, livia, andre/);
  await assert.rejects(narrarPago({ projeto: 'p', texto: 'oi', voz: 'helena', raiz: r, provedor: 'kie' }), /não tem modelo do Kie/);
});

test('trilha gerar: pedido preso aos cortes do vídeo, duração do vídeo e preço por segundo', async () => {
  const r = await raizNova(), p = falso(2.18);
  mkdirSync(join(r, 'projetos/p/saida'));
  writeFileSync(join(r, 'projetos/p/saida/promo-v1.mp4'), '');
  writeFileSync(join(r, 'projetos/p/saida/promo-v1.json'), JSON.stringify({ operacao: 'video-promo', duracao: 15, fotos: ['a', 'b', 'c'], frases: ['Um'] }));
  const out = await gerarTrilha({ projeto: 'p', video: 'saida/promo-v1.mp4', raiz: r, provedor: p });
  const [modelo, input] = p.tarefas[0];
  assert.equal(modelo, 'elevenlabs_music_v2_5');
  assert.equal(input.force_instrumental, true); assert.equal(input.duration, 15);
  assert.match(input.prompt, /exactly 15 seconds total/);
  assert.deepEqual(out.feitos, ['trilha-promo-v1.png']);
  assert.ok(out.bpm > 0); // o andamento do pedido volta para a conferência
  assert.equal(out.estimativa, Math.round(15 * 0.1454 * USD * 1e6) / 1e6);
  const meta = JSON.parse(readFileSync(join(r, 'projetos/p/pecas/trilha-promo-v1.json'), 'utf8'));
  assert.equal(meta.video, 'promo-v1.mp4'); assert.equal(meta.operacao, 'trilha-gerar'); assert.equal(meta.segundos, 15);
  const solta = falso(1);
  await gerarTrilha({ projeto: 'p', prompt: 'calm piano', segundos: '8', raiz: r, provedor: solta });
  assert.deepEqual(solta.tarefas[0][1], { force_instrumental: true, prompt: 'calm piano', duration: 8 });
  await assert.rejects(gerarTrilha({ projeto: 'p', prompt: 'x', segundos: 2, raiz: r, provedor: falso() }), /de 3 a 300 segundos/);
  await assert.rejects(gerarTrilha({ projeto: 'p', raiz: r, provedor: falso() }), /vídeo de saida\/ ou --prompt/);
});

test('efeitos: o custo listado é o do provedor padrão', async () => {
  const r = await raizNova();
  mkdirSync(join(r, 'config'), { recursive: true });
  cpSync(join(AQUI, '..', 'config', 'efeitos.json'), join(r, 'config', 'efeitos.json'));
  const [e] = listarEfeitos({ raiz: r });
  assert.equal(e.rascunho, +(e.segundos * 0.75 * USD).toFixed(2));
  assert.equal(listarEfeitos({ raiz: r, provedor: 'kie' })[0].rascunho, +(e.segundos * 0.04).toFixed(2));
});
