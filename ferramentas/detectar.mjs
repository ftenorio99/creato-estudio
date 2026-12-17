#!/usr/bin/env node
// Passa o detector do Impeccable (regras automáticas de design) no HTML de uma cena. Roda no PC, sem custo. É um aviso, não uma trava.
// Uso: node ferramentas/detectar.mjs <projeto> [cena.cena]      (sem a cena, confere a mais recente)
// O detector roda com DO_NOT_TRACK=1, que desliga a telemetria do Impeccable.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, basename } from 'node:path';
import { RAIZ, validarNome, lerArgs, ehPrincipal } from './lib/pecas.mjs';

function rodarDetector(alvo) {
  const bin = join(RAIZ, 'node_modules', '.bin', 'impeccable');
  if (!existsSync(bin)) throw new Error('Impeccable não instalado: rode "npm install" na raiz do estúdio');
  const r = spawnSync(bin, ['detect', alvo, '--json'], { encoding: 'utf8', env: { ...process.env, DO_NOT_TRACK: '1' } });
  return { status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

export function detectar({ projeto, cena, raiz = RAIZ, rodar = rodarDetector }) {
  const dir = join(raiz, 'projetos', validarNome(projeto, 'Nome de projeto'), 'cenas');
  const cenas = existsSync(dir) ? readdirSync(dir).filter((c) => c.endsWith('.cena') && existsSync(join(dir, c, 'index.html'))) : [];
  if (!cenas.length) throw new Error(`O projeto ${projeto} ainda não tem cenas`);
  let nome = cena;
  if (!nome) nome = cenas.map((c) => [c, statSync(join(dir, c, 'index.html')).mtimeMs]).sort((a, b) => b[1] - a[1])[0][0];
  else if (basename(nome) !== nome || !cenas.includes(nome)) throw new Error(`Cena não encontrada: cenas/${cena}`);
  const r = rodar(join(dir, nome, 'index.html'));
  let achados;
  try { achados = JSON.parse(r.stdout.slice(r.stdout.indexOf('['))); } catch { throw new Error(`O detector não respondeu como esperado: ${(r.stderr || r.stdout).trim().slice(-400)}`); }
  if (!Array.isArray(achados)) throw new Error('O detector não respondeu como esperado');
  return { cena: nome, achados: achados.map((a) => ({ regra: a.antipattern, nome: a.name, linha: a.line ?? null, detalhe: a.snippet ?? '', gravidade: a.severity ?? '', explicacao: a.description ?? '' })) };
}

if (ehPrincipal(import.meta)) {
  try {
    const { pos } = lerArgs(process.argv.slice(2));
    const r = detectar({ projeto: pos[0], cena: pos[1] });
    if (!r.achados.length) console.log(`${r.cena}: nenhum ponto apontado pelo detector.`);
    else {
      console.log(`${r.cena}: ${r.achados.length} ponto(s) apontado(s) pelo detector.`);
      for (const a of r.achados) console.log(`- linha ${a.linha ?? '?'} [${a.regra}] ${a.nome}: ${a.detalhe}`);
      console.log('São avisos de regras feitas para páginas da web. Título grande com entrelinha justa costuma ser intencional; o resto vale corrigir no modelo de cena.');
    }
  } catch (e) { console.error('Erro: ' + e.message); process.exitCode = 1; }
}
