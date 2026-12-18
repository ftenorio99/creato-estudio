#!/usr/bin/env node
// Mostra o saldo de créditos do provedor (o padrão de config/modelos.json, ou o de --provedor) e quanto isso vale em dólar.
// Uso: npm run saldo [-- --provedor kie]
import { join } from 'node:path';
import { RAIZ, lerArgs, lerConfig } from './lib/pecas.mjs';
import { nomeDoProvedor, obterProvedor } from './lib/pago.mjs';
import { ROTULOS } from './provedores/index.mjs';
try {
  try { process.loadEnvFile(join(RAIZ, '.env')); } catch {}
  const { op } = lerArgs(process.argv.slice(2), []);
  const nome = nomeDoProvedor(RAIZ, op.provedor);
  const taxa = lerConfig(RAIZ).provedores?.[nome]?.usd_por_credito;
  const creditos = await obterProvedor(nome).saldo();
  console.log(`Saldo no ${ROTULOS[nome] ?? nome}: ${creditos} créditos${taxa ? ` (cerca de US$ ${(creditos * taxa).toFixed(2)})` : ''}.`);
} catch (e) { console.error('Erro: ' + e.message); process.exitCode = 1; }
