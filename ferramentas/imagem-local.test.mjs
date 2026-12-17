import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { gerarFormatos, dimensoes } from './formatos.mjs';
import { porTitulo } from './titulo.mjs';
import { recortarFundo } from './recortar-fundo.mjs';
import { editarImagem } from './imagem-editar.mjs';
import { gerarAngulos, montarAngulo } from './angulos.mjs';
import { criarKie } from './provedores/kie.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url));
async function raizCom(arquivo = 'foto-v1.jpg', w = 1600, h = 1200) {
  const r = mkdtempSync(join(tmpdir(), 'creato-'));
  mkdirSync(join(r, 'config')); mkdirSync(join(r, 'projetos/p/pecas'), { recursive: true });
  cpSync(join(AQUI, '..', 'config', 'modelos.json'), join(r, 'config', 'modelos.json'));
  writeFileSync(join(r, 'config', 'limites.json'), JSON.stringify({ teto_mensal: 15, perguntar_acima_de_por_tarefa: 1 }));
  await sharp({ create: { width: w, height: h, channels: 3, background: '#d6e6fb' } }).jpeg().toFile(join(r, 'projetos/p/pecas', arquivo));
  return r;
}
const pecas = (r) => join(r, 'projetos/p/pecas');

test('dimensoes: o lado menor é fixo e formatos inválidos são recusados', () => {
  assert.deepEqual(dimensoes('1:1', 1080), { width: 1080, height: 1080 });
  assert.deepEqual(dimensoes('9:16', 1080), { width: 1080, height: 1920 });
  assert.deepEqual(dimensoes('16:9', 1080), { width: 1920, height: 1080 });
  assert.deepEqual(dimensoes('4:5', 1080), { width: 1080, height: 1350 });
  assert.throws(() => dimensoes('0:5')); assert.throws(() => dimensoes('quadrado'));
});

test('formatos: gera um arquivo por formato, no tamanho certo, sem tocar no original', async () => {
  const r = await raizCom();
  const antes = readFileSync(join(pecas(r), 'foto-v1.jpg'));
  const out = await gerarFormatos({ projeto: 'p', arquivo: 'foto-v1.jpg', raiz: r });
  assert.deepEqual(out, ['foto-1x1-v1.jpg', 'foto-4x5-v1.jpg', 'foto-9x16-v1.jpg', 'foto-16x9-v1.jpg']);
  const m = await sharp(join(pecas(r), 'foto-9x16-v1.jpg')).metadata();
  assert.deepEqual([m.width, m.height], [1080, 1920]);
  assert.equal(JSON.parse(readFileSync(join(pecas(r), 'foto-9x16-v1.json'), 'utf8')).pai, 'foto-v1.jpg');
  assert.deepEqual(readFileSync(join(pecas(r), 'foto-v1.jpg')), antes);
  assert.deepEqual(await gerarFormatos({ projeto: 'p', arquivo: 'foto-v1.jpg', formatos: ['1:1'], raiz: r }), ['foto-1x1-v2.jpg']);
});

test('título: desenha texto de verdade na posição pedida e mantém o tamanho', async () => {
  const r = await raizCom('foto-v1.jpg', 1080, 1080);
  const f = await porTitulo({ projeto: 'p', arquivo: 'foto-v1.jpg', texto: 'Promoção de verão', cor: '#121212', raiz: r });
  assert.equal(f, 'foto-titulo-v1.jpg');
  const img = sharp(join(pecas(r), f)); const m = await img.metadata();
  assert.deepEqual([m.width, m.height], [1080, 1080]);
  // stats() mede a imagem de entrada, então o recorte precisa virar um buffer antes.
  const media = async (top) => (await sharp(await sharp(join(pecas(r), f)).extract({ left: 0, top, width: 1080, height: 200 }).png().toBuffer()).stats()).channels[0].mean;
  assert.ok((await media(830)) < (await media(50)) - 3, 'a faixa de baixo deve estar mais escura (texto) que a de cima');
  await assert.rejects(porTitulo({ projeto: 'p', arquivo: 'foto-v1.jpg', texto: '', raiz: r }));
  await assert.rejects(porTitulo({ projeto: 'p', arquivo: 'foto-v1.jpg', texto: 'x', cor: 'red', raiz: r }));
  await assert.rejects(porTitulo({ projeto: 'p', arquivo: '../../config/limites.json', texto: 'x', raiz: r }), /Peça inválida/);
  await assert.rejects(porTitulo({ projeto: 'p', arquivo: 'nao-existe.jpg', texto: 'x', raiz: r }), /não encontrada/);
});

test('recorte: salva PNG novo com pai e limpa o temporário; erro do rembg não deixa arquivo', async () => {
  const r = await raizCom();
  const falso = async (ent, sai) => { await sharp(ent).ensureAlpha().png().toFile(sai); };
  const f = await recortarFundo({ projeto: 'p', arquivo: 'foto-v1.jpg', raiz: r, rembg: falso });
  assert.equal(f, 'foto-recorte-v1.png');
  assert.equal((await sharp(join(pecas(r), f)).metadata()).hasAlpha, true);
  await assert.rejects(recortarFundo({ projeto: 'p', arquivo: 'foto-v1.jpg', raiz: r, rembg: async () => { throw new Error('rembg não está instalado') } }), /não está instalado/);
  assert.equal(existsSync(join(pecas(r), 'foto-recorte-v2.png')), false);
});

test('editar: envia as imagens, passa as URLs ao modelo de edição e registra o pai e o custo real', async () => {
  const r = await raizCom(); const enviados = []; let chamada;
  const kie = { enviar: async (_d, nome) => { enviados.push(nome); return `https://up/${nome}`; },
    criarTarefa: async (m, i) => { chamada = [m, i]; return 't1'; }, esperar: async () => ({ urls: ['https://c/x.jpg'], creditos: 4 }), baixar: async () => Buffer.from('i') };
  const out = await editarImagem({ projeto: 'p', arquivo: 'foto-v1.jpg', prompt: 'troque o fundo por areia', raiz: r, provedor: kie });
  assert.deepEqual(out.feitos, ['foto-edit-v1.jpg']); assert.equal(out.gasto, 0.02);
  assert.deepEqual(enviados, ['foto-v1.jpg']);
  assert.equal(chamada[0], 'nano-banana-2-1'); assert.deepEqual(chamada[1].image_input, ['https://up/foto-v1.jpg']);
  assert.equal(JSON.parse(readFileSync(join(pecas(r), 'foto-edit-v1.json'), 'utf8')).pai, 'foto-v1.jpg');
});

test('editar: com o teto estourado nada é enviado para fora', async () => {
  const r = await raizCom(); let enviou = false;
  writeFileSync(join(r, 'config', 'limites.json'), JSON.stringify({ teto_mensal: 0.001, perguntar_acima_de_por_tarefa: 1 }));
  await assert.rejects(editarImagem({ projeto: 'p', arquivo: 'foto-v1.jpg', prompt: 'x', raiz: r, provedor: { enviar: async () => { enviou = true; } } }), /Bloqueado/);
  assert.equal(enviou, false);
});

test('kie.enviar: manda multipart ao host de envio e lê downloadUrl', async () => {
  let visto;
  const kie = criarKie({ chave: 'k', fetch: async (url, o) => { visto = [url, o]; return { ok: true, status: 200, json: async () => ({ code: 200, data: { downloadUrl: 'https://f/a.png' } }) }; } });
  assert.equal(await kie.enviar(Buffer.from('x'), 'a.png', 'creato/p'), 'https://f/a.png');
  assert.equal(visto[0], 'https://kieai.redpandaai.co/api/file-stream-upload');
  assert.ok(visto[1].body instanceof FormData); assert.equal(visto[1].body.get('uploadPath'), 'creato/p');
});

test('ângulos: um arquivo por ângulo, prompt em cinco blocos com o sujeito e o ângulo registrado', async () => {
  const r = await raizCom(); cpSync(join(AQUI, '..', 'config', 'angulos.json'), join(r, 'config', 'angulos.json'));
  const prompts = [];
  const kie = { enviar: async (_d, nome) => `https://up/${nome}`, criarTarefa: async (_m, i) => { prompts.push(i.prompt); return 't'; },
    esperar: async () => ({ urls: ['https://c/x.jpg'], creditos: 4 }), baixar: async () => Buffer.from('i') };
  const out = await gerarAngulos({ projeto: 'p', arquivo: 'foto-v1.jpg', angulos: 'tres-quartos, close', sujeito: 'the white sneaker', raiz: r, provedor: kie });
  assert.deepEqual(out.feitos, ['foto-tres-quartos-v1.jpg', 'foto-close-v1.jpg']); assert.equal(out.gasto, 0.04);
  for (const bloco of ['REFERENCE LOCK', 'CAMERA', 'LIGHT', 'POST', 'AVOID']) assert.match(prompts[0], new RegExp(bloco));
  assert.match(prompts[0], /45 degrees to the right around the white sneaker/); assert.doesNotMatch(prompts[0], /\{\{/);
  assert.equal(JSON.parse(readFileSync(join(pecas(r), 'foto-close-v1.json'), 'utf8')).angulo, 'close');
});

test('ângulos: nome errado ou sem sujeito falha antes de gastar qualquer ângulo', async () => {
  const r = await raizCom(); cpSync(join(AQUI, '..', 'config', 'angulos.json'), join(r, 'config', 'angulos.json'));
  let enviou = false; const kie = { enviar: async () => { enviou = true; } };
  await assert.rejects(gerarAngulos({ projeto: 'p', arquivo: 'foto-v1.jpg', angulos: 'close,nao-existe', sujeito: 'x', raiz: r, provedor: kie }), /Ângulo desconhecido/);
  await assert.rejects(gerarAngulos({ projeto: 'p', arquivo: 'foto-v1.jpg', angulos: 'close', raiz: r, provedor: kie }), /--sujeito/);
  assert.equal(enviou, false);
  assert.throws(() => montarAngulo({ raiz: r, angulo: 'close', sujeito: ' ' }), /--sujeito/);
});
