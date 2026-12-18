// Fluxo comum de toda chamada paga: escolhe o provedor, checa o teto, cria as tarefas, espera, salva versões novas e registra o custo real.
import { extname } from 'node:path';
import { lerLimites, lerLancamentos, resumo, checar, registrar } from '../custos.mjs';
import { pastaPecas, salvarPeca, lerConfig, validarNome } from './pecas.mjs';
import { ADAPTADORES, ROTULOS, criarProvedor } from '../provedores/index.mjs';

const dolar = (n) => Math.round(n * 1e6) / 1e6;
const rotulo = (nome) => ROTULOS[nome] ?? nome;

// Qual provedor usar: o nome pedido (--provedor ou CREATO_PROVEDOR), o do objeto passado (objeto sem nome conta como Kie,
// como nos testes antigos) ou o primeiro de config/modelos.json que tem adaptador.
export function nomeDoProvedor(raiz, provedor) {
  if (typeof provedor === 'string') return provedor;
  if (provedor) return provedor.nome ?? 'kie';
  if (process.env.CREATO_PROVEDOR) return process.env.CREATO_PROVEDOR;
  const nome = (lerConfig(raiz).ordem_de_provedores ?? []).find((n) => ADAPTADORES[n]);
  if (!nome) throw new Error('Nenhum provedor de config/modelos.json tem adaptador');
  return nome;
}

export const obterProvedor = (nome, provedor) => (provedor && typeof provedor === 'object' ? provedor : criarProvedor(nome));

// Modelo, entrada fixa e preço estimado (US$ por unidade) de uma tarefa num provedor.
// O Kie usa os campos antigos da tarefa (ids.kie, entrada, preco_estimado); os outros, um bloco com o nome do provedor.
export function opcaoDaTarefa(config, tarefa, nome) {
  const cfg = config.tarefas[tarefa];
  if (nome === 'kie') return { modelo: cfg?.ids?.kie, entrada: cfg?.entrada ?? {}, preco: cfg?.preco_estimado };
  const b = cfg?.[nome], usd = config.provedores?.[nome]?.usd_por_credito;
  return { modelo: b?.id, entrada: b?.entrada ?? {}, preco: b && usd ? b.creditos_estimados * usd : undefined, minimo: b?.minimo_unidades ?? 0, bloco: b };
}

// Traduz o pedido das ferramentas para os nomes de parâmetro de cada provedor.
export function entradaPara(nome, tipo, p) {
  const hf = nome === 'higgsfield';
  if (tipo === 'imagem') return { prompt: p.prompt, aspect_ratio: p.formato };
  if (tipo === 'edicao') return hf ? { prompt: p.prompt, image_references: p.refs, aspect_ratio: p.formato } : { prompt: p.prompt, image_input: p.refs, aspect_ratio: p.formato };
  if (tipo === 'clipe') {
    return hf
      ? { prompt: p.prompt, start_image: p.inicio, ...(p.fim ? { end_image: p.fim } : {}), aspect_ratio: p.formato === 'adaptive' ? 'auto' : p.formato, duration: p.segundos }
      : { prompt: p.prompt, first_frame_url: p.inicio, ...(p.fim ? { last_frame_url: p.fim } : {}), aspect_ratio: p.formato, duration: p.segundos };
  }
  // Fala e música só existem no Higgsfield; no Kie a tarefa já é recusada antes, por não ter modelo.
  if (tipo === 'fala') return { prompt: p.texto, voice_id: p.voz };
  if (tipo === 'musica') return { prompt: p.prompt, duration: p.segundos };
  throw new Error(`Tipo de pedido desconhecido: ${tipo}`);
}

// "unidades" multiplica o preço quando a tarefa cobra por unidade (segundos de vídeo, por exemplo).
export function prepararPago({ raiz, tarefa, n, confirmado, agora, unidades = 1, provedor = nomeDoProvedor(raiz) }) {
  if (!(Number.isInteger(n) && n >= 1 && n <= 8)) throw new Error('--n deve ser um número de 1 a 8');
  const config = lerConfig(raiz);
  const { modelo, entrada, preco, minimo = 0 } = opcaoDaTarefa(config, tarefa, provedor);
  unidades = Math.max(unidades, minimo);
  if (!modelo || typeof preco !== 'number') throw new Error(`A tarefa "${tarefa}" não tem modelo do ${rotulo(provedor)} confirmado em config/modelos.json`);
  // Regra do estúdio: checar o gasto antes de toda chamada paga.
  const estimativa = dolar(preco * unidades * n);
  const total = resumo(lerLancamentos(raiz), agora().toISOString().slice(0, 7)).total;
  const decisao = checar(estimativa, total, lerLimites(raiz));
  if (decisao === 'bloqueado') throw new Error(`Bloqueado: US$ ${estimativa.toFixed(2)} estouraria o teto do mês (já gasto: US$ ${total.toFixed(2)})`);
  if (decisao === 'perguntar' && !confirmado) throw new Error(`Precisa de confirmação: custo estimado de US$ ${estimativa.toFixed(2)}. Repita com --confirmado depois do ok.`);
  return { provedor, modelo, entrada, estimativa, porTarefa: dolar(preco * unidades), usdPorCredito: config.provedores?.[provedor]?.usd_por_credito };
}

export async function executarPago({ raiz, projeto, nome, tarefa, n, input, prov, plano, meta = {}, agora, espera }) {
  validarNome(nome, '--nome');
  const dir = pastaPecas(raiz, projeto);
  const { provedor, modelo, entrada, estimativa, porTarefa, usdPorCredito } = plano;
  const ids = [];
  for (let i = 0; i < n; i++) ids.push(await prov.criarTarefa(modelo, { ...entrada, ...input }));
  const feitos = [], falhas = []; let gasto = 0;
  for (const taskId of ids) {
    try {
      const { urls, creditos } = await prov.esperar(taskId, espera);
      // A cobrança é por tarefa: o custo vai inteiro para o primeiro arquivo dela.
      let cobrar = true;
      for (const url of urls) {
        const ext = (extname(new URL(url).pathname) || '.png').toLowerCase();
        const arq = salvarPeca(dir, nome, ext, await prov.baixar(url), { ...meta, tarefa, provedor, modelo, taskId, creditos }, agora());
        const real = creditos != null && usdPorCredito > 0;
        const custo = !cobrar ? 0 : real ? dolar(creditos * usdPorCredito) : porTarefa;
        registrar(projeto, { tarefa, provedor, modelo, custo, arquivo: `pecas/${arq}`, obs: real ? `${creditos} créditos ${rotulo(provedor)}` : 'custo estimado' }, raiz, agora());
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
