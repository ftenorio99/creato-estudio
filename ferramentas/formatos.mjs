#!/usr/bin/env node
// Recorta uma peça nos formatos de anúncio. Roda no próprio PC, sem custo.
// Uso: node ferramentas/formatos.mjs <projeto> <arquivo-em-pecas> [--formatos 1:1,4:5,9:16,16:9] [--lado 1080]
import sharp from 'sharp';
import { extname } from 'node:path';
import { RAIZ, pastaPecas, acharPeca, baseDe, salvarPeca, lerArgs, ehPrincipal } from './lib/pecas.mjs';

const PADRAO = ['1:1', '4:5', '9:16', '16:9'];

export function dimensoes(formato, lado = 1080) {
  const m = /^(\d{1,2}):(\d{1,2})$/.exec(formato);
  if (!m || +m[1] === 0 || +m[2] === 0) throw new Error(`Formato inválido: "${formato}" (use algo como 9:16)`);
  const [a, b] = [+m[1], +m[2]];
  // "lado" é o lado menor; o maior cresce na proporção.
  return a >= b ? { width: Math.round((lado * a) / b), height: lado } : { width: lado, height: Math.round((lado * b) / a) };
}

export async function gerarFormatos({ projeto, arquivo, formatos = PADRAO, lado = 1080, raiz = RAIZ, agora = () => new Date() }) {
  if (!(Number.isInteger(lado) && lado >= 64 && lado <= 4096)) throw new Error('--lado deve ser um número de 64 a 4096');
  const dir = pastaPecas(raiz, projeto);
  const peca = acharPeca(dir, arquivo);
  const ext = extname(peca.nome).toLowerCase() === '.png' ? '.png' : '.jpg';
  const feitos = [];
  for (const f of formatos) {
    const dim = dimensoes(f, lado);
    // "attention" mantém no quadro a região de maior destaque (o produto), em vez de cortar pelo centro.
    const dados = await sharp(peca.caminho).resize({ ...dim, fit: 'cover', position: sharp.strategy.attention }).toFormat(ext === '.png' ? 'png' : 'jpeg', { quality: 92 }).toBuffer();
    feitos.push(salvarPeca(dir, `${baseDe(peca.nome)}-${f.replace(':', 'x')}`, ext, dados, { pai: peca.nome, operacao: 'formato', formato: f, largura: dim.width, altura: dim.height, custo: 0 }, agora()));
  }
  return feitos;
}

if (ehPrincipal(import.meta)) {
  try {
    const { pos, op } = lerArgs(process.argv.slice(2));
    const r = await gerarFormatos({ projeto: pos[0], arquivo: pos[1], formatos: op.formatos?.split(','), lado: op.lado ? Number(op.lado) : undefined });
    for (const f of r) console.log(`Gerado: projetos/${pos[0]}/pecas/${f}`);
  } catch (e) { console.error('Erro: ' + e.message); process.exitCode = 1; }
}
