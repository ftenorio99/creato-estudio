#!/usr/bin/env node
// Mostra o saldo de créditos no Kie e quanto isso vale em dólar.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { criarKie } from './provedores/kie.mjs';
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
try {
  try { process.loadEnvFile(join(RAIZ, '.env')); } catch {}
  const taxa = JSON.parse(readFileSync(join(RAIZ, 'config', 'modelos.json'), 'utf8')).provedores.kie.usd_por_credito;
  const creditos = await criarKie().saldo();
  console.log(`Saldo no Kie: ${creditos} créditos (cerca de US$ ${(creditos * taxa).toFixed(2)}).`);
} catch (e) { console.error('Erro: ' + e.message); process.exitCode = 1; }
