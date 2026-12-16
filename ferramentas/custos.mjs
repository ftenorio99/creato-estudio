#!/usr/bin/env node
// Custos do estúdio: registra cada chamada paga e resume o gasto do mês.
// Uso:
//   node ferramentas/custos.mjs                      resumo do mês atual
//   node ferramentas/custos.mjs --mes 2026-12        resumo de outro mês
//   node ferramentas/custos.mjs registrar <projeto> --tarefa imagem_volume --custo 0.018 \
//        --provedor kie --modelo "Seedream 5.5" --arquivo pecas/conceito-v1.webp [--unidades 1]
//   node ferramentas/custos.mjs checar <valor>       diz se um gasto de <valor> pode seguir sem perguntar
import { readFileSync, readdirSync, appendFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = process.env.CREATO_RAIZ || join(dirname(fileURLToPath(import.meta.url)), '..');

export function lerLimites(raiz = RAIZ) {
  return JSON.parse(readFileSync(join(raiz, 'config', 'limites.json'), 'utf8'));
}

export function lerLancamentos(raiz = RAIZ) {
  const dir = join(raiz, 'projetos');
  if (!existsSync(dir)) return [];
  const out = [];
  for (const p of readdirSync(dir, { withFileTypes: true })) {
    if (!p.isDirectory()) continue;
    const arq = join(dir, p.name, 'custos.jsonl');
    if (!existsSync(arq)) continue;
    readFileSync(arq, 'utf8').split('\n').forEach((linha, i) => {
      if (!linha.trim()) return;
      try { out.push({ projeto: p.name, ...JSON.parse(linha) }); }
      catch { throw new Error(`Linha ${i + 1} inválida em ${arq}`); }
    });
  }
  return out;
}

export function resumo(lancamentos, mes) {
  const doMes = lancamentos.filter((l) => String(l.quando).startsWith(mes));
  const soma = (xs) => Math.round(xs.reduce((s, l) => s + Number(l.custo || 0), 0) * 1e6) / 1e6;
  const por = (chave) => {
    const m = {};
    for (const l of doMes) m[l[chave] ?? '?'] = soma(doMes.filter((x) => (x[chave] ?? '?') === (l[chave] ?? '?')));
    return m;
  };
  return { mes, total: soma(doMes), chamadas: doMes.length, porProjeto: por('projeto'), porProvedor: por('provedor') };
}

// Decide se um gasto novo pode seguir: 'ok', 'perguntar' (passa do limite por tarefa) ou 'bloqueado' (estoura o teto do mês).
export function checar(valor, totalDoMes, limites) {
  if (!(valor >= 0)) throw new Error('Valor inválido');
  if (totalDoMes + valor > limites.teto_mensal) return 'bloqueado';
  if (valor > limites.perguntar_acima_de_por_tarefa) return 'perguntar';
  return 'ok';
}

export function registrar(projeto, dados, raiz = RAIZ, agora = new Date()) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(projeto)) throw new Error('Nome de projeto inválido (use letras minúsculas, números e hífen)');
  const custo = Number(dados.custo);
  if (!(custo >= 0)) throw new Error('--custo é obrigatório e deve ser um número');
  for (const k of ['tarefa', 'provedor', 'modelo']) if (!dados[k]) throw new Error(`--${k} é obrigatório`);
  const dir = join(raiz, 'projetos', projeto);
  mkdirSync(dir, { recursive: true });
  const linha = { quando: agora.toISOString(), tarefa: dados.tarefa, provedor: dados.provedor, modelo: dados.modelo,
    unidades: Number(dados.unidades ?? 1), custo, moeda: 'USD', arquivo: dados.arquivo ?? null, obs: dados.obs ?? null };
  appendFileSync(join(dir, 'custos.jsonl'), JSON.stringify(linha) + '\n');
  return linha;
}

function args(argv) {
  const pos = [], op = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) op[argv[i].slice(2)] = argv[++i];
    else pos.push(argv[i]);
  }
  return { pos, op };
}

const mesAtual = () => new Date().toISOString().slice(0, 7);
const usd = (n) => 'US$ ' + n.toFixed(2);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const { pos, op } = args(process.argv.slice(2));
    const limites = lerLimites();
    if (pos[0] === 'registrar') {
      const l = registrar(pos[1] ?? '', op);
      console.log(`Registrado: ${usd(l.custo)} em ${pos[1]} (${l.provedor}, ${l.modelo}).`);
    } else if (pos[0] === 'checar') {
      const r = resumo(lerLancamentos(), mesAtual());
      const d = checar(Number(pos[1]), r.total, limites);
      console.log(d);
      process.exitCode = d === 'ok' ? 0 : d === 'perguntar' ? 2 : 3;
    } else {
      const r = resumo(lerLancamentos(), op.mes ?? mesAtual());
      console.log(`Gasto em ${r.mes}: ${usd(r.total)} de ${usd(limites.teto_mensal)} (${r.chamadas} chamadas pagas).`);
      console.log(`Resta: ${usd(Math.max(0, limites.teto_mensal - r.total))}.`);
      for (const [k, v] of Object.entries(r.porProjeto)) console.log(`  projeto ${k}: ${usd(v)}`);
      for (const [k, v] of Object.entries(r.porProvedor)) console.log(`  provedor ${k}: ${usd(v)}`);
    }
  } catch (e) { console.error('Erro: ' + e.message); process.exitCode = 1; }
}
