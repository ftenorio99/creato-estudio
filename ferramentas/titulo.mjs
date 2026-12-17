#!/usr/bin/env node
// Escreve um título sobre uma peça, com a fonte da marca (Archivo 800). Roda no próprio PC, sem custo.
// Uso: node ferramentas/titulo.mjs <projeto> <arquivo-em-pecas> --texto "..." [--posicao baixo|topo|centro] [--cor "#ffffff"] [--faixa]
import sharp from 'sharp';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RAIZ, pastaPecas, acharPeca, baseDe, salvarPeca, lerArgs, ehPrincipal } from './lib/pecas.mjs';

const FONTE = join(dirname(fileURLToPath(import.meta.url)), 'fontes', 'CreatoTitulo.ttf');
const escapar = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export async function porTitulo({ projeto, arquivo, texto, posicao = 'baixo', cor = '#ffffff', faixa = false, raiz = RAIZ, agora = () => new Date() }) {
  if (!texto?.trim()) throw new Error('--texto é obrigatório');
  if (texto.length > 120) throw new Error('--texto longo demais (máximo de 120 caracteres)');
  if (!['baixo', 'topo', 'centro'].includes(posicao)) throw new Error('--posicao deve ser baixo, topo ou centro');
  if (!/^#[0-9a-fA-F]{6}$/.test(cor)) throw new Error('--cor deve ser um hexadecimal como #ffffff');
  const dir = pastaPecas(raiz, projeto);
  const peca = acharPeca(dir, arquivo);
  const { width: W, height: H } = await sharp(peca.caminho).metadata();
  const margem = Math.round(W * 0.07), largura = W - margem * 2;
  // Tamanho do texto proporcional à largura; o Pango quebra as linhas sozinho dentro da largura dada.
  const pt = Math.round(W * 0.085);
  const bloco = await sharp({ text: { text: `<span foreground="${cor}" size="${pt * 1024}" letter_spacing="${Math.round(-pt * 25)}">${escapar(texto.trim())}</span>`,
    font: 'Creato Titulo', fontfile: FONTE, width: largura, rgba: true, spacing: Math.round(-pt * 0.08), dpi: 72 } }).png().toBuffer({ resolveWithObject: true });
  const h = bloco.info.height;
  if (h > H - margem * 2) throw new Error('O texto não cabe na imagem: use um texto mais curto');
  const top = posicao === 'topo' ? margem : posicao === 'centro' ? Math.round((H - h) / 2) : H - margem - h;
  const camadas = [];
  if (faixa) { // faixa escura atrás do texto, para leitura sobre fundos claros ou agitados
    const pad = Math.round(margem * 0.5);
    camadas.push({ input: { create: { width: W, height: Math.min(H, h + pad * 2), channels: 4, background: { r: 18, g: 18, b: 18, alpha: 0.72 } } }, top: Math.max(0, top - pad), left: 0 });
  }
  camadas.push({ input: bloco.data, top, left: margem });
  const ext = extname(peca.nome).toLowerCase() === '.png' ? '.png' : '.jpg';
  const dados = await sharp(peca.caminho).composite(camadas).toFormat(ext === '.png' ? 'png' : 'jpeg', { quality: 92 }).toBuffer();
  return salvarPeca(dir, `${baseDe(peca.nome)}-titulo`, ext, dados, { pai: peca.nome, operacao: 'titulo', texto: texto.trim(), posicao, cor, faixa, custo: 0 }, agora());
}

if (ehPrincipal(import.meta)) {
  try {
    const { pos, op } = lerArgs(process.argv.slice(2), ['faixa']);
    const f = await porTitulo({ projeto: pos[0], arquivo: pos[1], texto: op.texto, posicao: op.posicao, cor: op.cor, faixa: !!op.faixa });
    console.log(`Gerado: projetos/${pos[0]}/pecas/${f}`);
  } catch (e) { console.error('Erro: ' + e.message); process.exitCode = 1; }
}
