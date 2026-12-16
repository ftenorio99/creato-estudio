#!/usr/bin/env node
// Gera N conceitos de imagem a partir de um texto. Nunca sobrescreve: cada saída é uma versão nova.
// Uso: node ferramentas/imagem-gerar.mjs <projeto> --prompt "..." [--nome conceito] [--n 4] [--formato 1:1] [--tarefa imagem_volume] [--confirmado]
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lerLimites, lerLancamentos, resumo, checar, registrar } from './custos.mjs';
import { criarKie } from './provedores/kie.mjs';

const RAIZ = process.env.CREATO_RAIZ || join(dirname(fileURLToPath(import.meta.url)), '..');

export function proximaVersao(dir, nome) {
  const re = new RegExp(`^${nome.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}-v(\\d+)\\.`);
  const usadas = existsSync(dir) ? readdirSync(dir).map((a) => re.exec(a)?.[1]).filter(Boolean).map(Number) : [];
  return Math.max(0, ...usadas) + 1;
}

export async function gerarImagens({ projeto, prompt, nome = 'conceito', n = 1, formato = '1:1', tarefa = 'imagem_volume', confirmado = false,
  raiz = RAIZ, provedor, agora = () => new Date() }) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(projeto ?? '')) throw new Error('Nome de projeto inválido (use letras minúsculas, números e hífen)');
  if (!/^[a-z0-9][a-z0-9-]*$/.test(nome)) throw new Error('--nome inválido (use letras minúsculas, números e hífen)');
  if (!prompt?.trim()) throw new Error('--prompt é obrigatório');
  if (!(Number.isInteger(n) && n >= 1 && n <= 8)) throw new Error('--n deve ser um número de 1 a 8');
  const config = JSON.parse(readFileSync(join(raiz, 'config', 'modelos.json'), 'utf8'));
  const cfg = config.tarefas[tarefa];
  const usdPorCredito = config.provedores?.kie?.usd_por_credito;
  const modelo = cfg?.ids?.kie;
  if (!modelo) throw new Error(`A tarefa "${tarefa}" não tem modelo do Kie confirmado em config/modelos.json`);

  // Regra do estúdio: checar o gasto antes de toda chamada paga.
  const estimativa = Math.round(cfg.preco_estimado * n * 1e6) / 1e6;
  const total = resumo(lerLancamentos(raiz), agora().toISOString().slice(0, 7)).total;
  const decisao = checar(estimativa, total, lerLimites(raiz));
  if (decisao === 'bloqueado') throw new Error(`Bloqueado: US$ ${estimativa.toFixed(2)} estouraria o teto do mês (já gasto: US$ ${total.toFixed(2)})`);
  if (decisao === 'perguntar' && !confirmado) throw new Error(`Precisa de confirmação: custo estimado de US$ ${estimativa.toFixed(2)}. Repita com --confirmado depois do ok.`);

  const kie = provedor ?? criarKie();
  const dir = join(raiz, 'projetos', projeto, 'pecas');
  mkdirSync(dir, { recursive: true });
  const input = { prompt, ...(cfg.entrada ?? {}), aspect_ratio: formato };
  const ids = [];
  for (let i = 0; i < n; i++) ids.push(await kie.criarTarefa(modelo, input));

  const feitos = [], falhas = []; let gasto = 0;
  for (const taskId of ids) {
    try {
      const { urls, creditos } = await kie.esperar(taskId);
      for (const url of urls) {
        const ext = (extname(new URL(url).pathname) || '.png').toLowerCase();
        const v = proximaVersao(dir, nome);
        const arq = `${nome}-v${v}${ext}`;
        writeFileSync(join(dir, arq), await kie.baixar(url), { flag: 'wx' });
        writeFileSync(join(dir, `${nome}-v${v}.json`), JSON.stringify({ arquivo: arq, versao: v, pai: null, prompt, formato, tarefa, provedor: 'kie', modelo, taskId, creditos, quando: agora().toISOString() }, null, 2) + '\n', { flag: 'wx' });
        // Custo real quando o Kie informa os créditos e o valor do crédito está configurado; senão, a estimativa.
        const real = creditos != null && usdPorCredito > 0;
        const custo = real ? Math.round(creditos * usdPorCredito * 1e6) / 1e6 : cfg.preco_estimado;
        registrar(projeto, { tarefa, provedor: 'kie', modelo, custo, arquivo: `pecas/${arq}`, obs: real ? `${creditos} créditos Kie` : 'custo estimado' }, raiz, agora());
        gasto += custo;
        feitos.push(arq);
      }
    } catch (e) { falhas.push({ taskId, erro: e.message }); }
  }
  return { feitos, falhas, estimativa, gasto: Math.round(gasto * 1e6) / 1e6 };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    try { process.loadEnvFile(join(RAIZ, '.env')); } catch {}
    const a = process.argv.slice(2), op = {}, pos = [];
    for (let i = 0; i < a.length; i++) a[i] === '--confirmado' ? (op.confirmado = true) : a[i].startsWith('--') ? (op[a[i].slice(2)] = a[++i]) : pos.push(a[i]);
    const r = await gerarImagens({ projeto: pos[0], prompt: op.prompt, nome: op.nome, n: op.n ? Number(op.n) : 1, formato: op.formato, tarefa: op.tarefa, confirmado: !!op.confirmado });
    for (const f of r.feitos) console.log(`Gerado: projetos/${pos[0]}/pecas/${f}`);
    for (const f of r.falhas) console.error(`Falhou (${f.taskId}): ${f.erro}`);
    console.log(`${r.feitos.length} imagem(ns), ${r.falhas.length} falha(s). Custo registrado: US$ ${r.gasto.toFixed(4)}.`);
    if (r.falhas.length) process.exitCode = 1;
  } catch (e) { console.error('Erro: ' + e.message); process.exitCode = 1; }
}
