// Fluxo comum de toda chamada paga ao Kie: checa o teto, cria as tarefas, espera, salva versões novas e registra o custo real.
import { extname } from 'node:path';
import { lerLimites, lerLancamentos, resumo, checar, registrar } from '../custos.mjs';
import { pastaPecas, salvarPeca, lerConfig, validarNome } from './pecas.mjs';

const dolar = (n) => Math.round(n * 1e6) / 1e6;

// "unidades" multiplica o preço quando a tarefa cobra por unidade (segundos de vídeo, por exemplo).
export function prepararPago({ raiz, tarefa, n, confirmado, agora, unidades = 1 }) {
  if (!(Number.isInteger(n) && n >= 1 && n <= 8)) throw new Error('--n deve ser um número de 1 a 8');
  const config = lerConfig(raiz);
  const cfg = config.tarefas[tarefa];
  const modelo = cfg?.ids?.kie;
  if (!modelo) throw new Error(`A tarefa "${tarefa}" não tem modelo do Kie confirmado em config/modelos.json`);
  // Regra do estúdio: checar o gasto antes de toda chamada paga.
  const estimativa = dolar(cfg.preco_estimado * unidades * n);
  const total = resumo(lerLancamentos(raiz), agora().toISOString().slice(0, 7)).total;
  const decisao = checar(estimativa, total, lerLimites(raiz));
  if (decisao === 'bloqueado') throw new Error(`Bloqueado: US$ ${estimativa.toFixed(2)} estouraria o teto do mês (já gasto: US$ ${total.toFixed(2)})`);
  if (decisao === 'perguntar' && !confirmado) throw new Error(`Precisa de confirmação: custo estimado de US$ ${estimativa.toFixed(2)}. Repita com --confirmado depois do ok.`);
  return { cfg, modelo, estimativa, porTarefa: dolar(cfg.preco_estimado * unidades), usdPorCredito: config.provedores?.kie?.usd_por_credito };
}

export async function executarPago({ raiz, projeto, nome, tarefa, n, input, kie, plano, meta = {}, agora, espera }) {
  validarNome(nome, '--nome');
  const dir = pastaPecas(raiz, projeto);
  const { cfg, modelo, estimativa, porTarefa, usdPorCredito } = plano;
  const ids = [];
  for (let i = 0; i < n; i++) ids.push(await kie.criarTarefa(modelo, { ...(cfg.entrada ?? {}), ...input }));
  const feitos = [], falhas = []; let gasto = 0;
  for (const taskId of ids) {
    try {
      const { urls, creditos } = await kie.esperar(taskId, espera);
      // O Kie cobra por tarefa: o custo vai inteiro para o primeiro arquivo dela.
      let cobrar = true;
      for (const url of urls) {
        const ext = (extname(new URL(url).pathname) || '.png').toLowerCase();
        const arq = salvarPeca(dir, nome, ext, await kie.baixar(url), { ...meta, tarefa, provedor: 'kie', modelo, taskId, creditos }, agora());
        const real = creditos != null && usdPorCredito > 0;
        const custo = !cobrar ? 0 : real ? dolar(creditos * usdPorCredito) : porTarefa;
        registrar(projeto, { tarefa, provedor: 'kie', modelo, custo, arquivo: `pecas/${arq}`, obs: real ? `${creditos} créditos Kie` : 'custo estimado' }, raiz, agora());
        gasto += custo; cobrar = false;
        feitos.push(arq);
      }
    } catch (e) { falhas.push({ taskId, erro: e.message }); }
  }
  return { feitos, falhas, estimativa, gasto: dolar(gasto) };
}

export function relatar(projeto, r) {
  for (const f of r.feitos) console.log(`Gerado: projetos/${projeto}/pecas/${f}`);
  for (const f of r.falhas) console.error(`Falhou (${f.taskId}): ${f.erro}`);
  console.log(`${r.feitos.length} arquivo(s), ${r.falhas.length} falha(s). Custo registrado: US$ ${r.gasto.toFixed(4)}.`);
  if (r.falhas.length) process.exitCode = 1;
}
