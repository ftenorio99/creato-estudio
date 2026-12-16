#!/usr/bin/env node
// Remove o fundo de uma peça com o rembg, no próprio PC e sem custo. Saída em PNG transparente.
// Requer o rembg instalado uma vez:  pipx install "rembg[cpu,cli]"
// Uso: node ferramentas/recortar-fundo.mjs <projeto> <arquivo-em-pecas> [--modelo u2net]
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { RAIZ, pastaPecas, acharPeca, baseDe, salvarPeca, validarNome, lerArgs, ehPrincipal } from './lib/pecas.mjs';

const rodar = promisify(execFile);

async function rembgPadrao(entrada, saida, modelo) {
  try { await rodar('rembg', ['i', '-m', modelo, entrada, saida], { timeout: 300000 }); }
  catch (e) {
    if (e.code === 'ENOENT') throw new Error('rembg não está instalado. Instale uma vez com: pipx install "rembg[cpu,cli]"');
    throw new Error('rembg falhou: ' + (e.stderr?.toString().trim().split('\n').pop() || e.message));
  }
}

export async function recortarFundo({ projeto, arquivo, modelo = 'u2net', raiz = RAIZ, rembg = rembgPadrao, agora = () => new Date() }) {
  validarNome(modelo.replace(/_/g, '-'), 'Modelo do rembg');
  const dir = pastaPecas(raiz, projeto);
  const peca = acharPeca(dir, arquivo);
  const tmp = mkdtempSync(join(tmpdir(), 'creato-rembg-'));
  try {
    const saida = join(tmp, 'saida.png');
    await rembg(peca.caminho, saida, modelo);
    return salvarPeca(dir, `${baseDe(peca.nome)}-recorte`, '.png', readFileSync(saida), { pai: peca.nome, operacao: 'recortar-fundo', modelo, custo: 0 }, agora());
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

if (ehPrincipal(import.meta)) {
  try {
    const { pos, op } = lerArgs(process.argv.slice(2));
    const f = await recortarFundo({ projeto: pos[0], arquivo: pos[1], modelo: op.modelo });
    console.log(`Gerado: projetos/${pos[0]}/pecas/${f}`);
  } catch (e) { console.error('Erro: ' + e.message); process.exitCode = 1; }
}
