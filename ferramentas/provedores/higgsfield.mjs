// Adaptador do Higgsfield pela CLI oficial (@higgsfield/cli), que usa a conta e os créditos do plano (não a API paga à parte).
// Antes do primeiro uso, no PC: npm install -g @higgsfield/cli · higgsfield auth login · higgsfield workspace set <id>.
// Rede: a CLI fala com fnf-api-gw.higgsfield.ai; os arquivos gerados vêm de *.cloudfront.net.
// Comandos usados (todos com --json): generate create/wait/get, account status/transactions.
import { spawn } from 'node:child_process';

// Parâmetros de mídia têm flag própria na CLI; o resto vira --nome valor. Arquivo local é enviado pela própria CLI.
const FLAGS_MIDIA = {
  image_references: '--image-references', video_references: '--video-references', audio_references: '--audio-references',
  start_image: '--start-image', end_image: '--end-image',
};
const RUINS = { failed: 'falhou', nsfw: 'recusou o conteúdo (nsfw)', canceled: 'cancelou a tarefa' };

export function argumentosCli(input) {
  const args = [];
  for (const [k, v] of Object.entries(input)) {
    if (v == null) continue;
    const flag = FLAGS_MIDIA[k] ?? `--${k}`;
    for (const x of Array.isArray(v) ? v : [v]) args.push(flag, String(x));
  }
  return args;
}

function rodarCli(bin, args, { timeoutMs = 120000 } = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(bin, [...args, '--json', '--no-color'], { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = '';
    const t = setTimeout(() => { p.kill(); reject(new Error(`A CLI do Higgsfield passou de ${Math.round(timeoutMs / 1000)} s em "${args.slice(0, 2).join(' ')}"`)); }, timeoutMs);
    p.stdout.on('data', (d) => { out += d; });
    p.stderr.on('data', (d) => { err += d; });
    p.on('error', (e) => { clearTimeout(t); reject(e.code === 'ENOENT' ? new Error('CLI do Higgsfield não encontrada. Instale com npm install -g @higgsfield/cli e entre com higgsfield auth login.') : e); });
    p.on('close', (code) => { clearTimeout(t); resolve({ code, out, err }); });
  });
}

// A CLI às vezes embrulha listas num objeto; pega a primeira lista que achar.
const lista = (d) => (Array.isArray(d) ? d : Object.values(d ?? {}).find(Array.isArray) ?? []);

export function criarHiggsfield({ bin = process.env.HIGGSFIELD_BIN || 'higgsfield', rodar = rodarCli, fetch: f = globalThis.fetch } = {}) {
  const usados = new Set(); // lançamentos do extrato já atribuídos a uma tarefa nesta execução

  async function cli(args, opcoes) {
    const { code, out, err } = await rodar(bin, args, opcoes);
    if (code !== 0) {
      const msg = (err || out).trim().split('\n').filter(Boolean).slice(0, 2).join(' ').replace(/^Error:\s*/, '') || `saída ${code}`;
      throw new Error(`Higgsfield: ${msg}${/auth|login|token|unauthor/i.test(msg) ? ' (entre de novo com higgsfield auth login)' : ''}`);
    }
    try { return JSON.parse(out); } catch { throw new Error(`Higgsfield devolveu algo que não é JSON em "${args.slice(0, 2).join(' ')}": ${out.slice(0, 120)}`); }
  }

  async function criarTarefa(modelo, input) {
    const d = await cli(['generate', 'create', modelo, ...argumentosCli(input)]);
    // A CLI 1.2.2 devolve uma lista com os números das tarefas (["uuid"]); aceita também um objeto com id.
    const job = Array.isArray(d) ? d[0] : (lista(d)[0] ?? d.job ?? d);
    const id = typeof job === 'string' ? job : job?.id ?? job?.job_id;
    if (!id) throw new Error(`Higgsfield não devolveu o número da tarefa: ${JSON.stringify(d).slice(0, 160)}`);
    return id;
  }

  const consultar = (id) => cli(['generate', 'get', id]);

  // Custo real: o lançamento de gasto do extrato mais próximo da criação da tarefa (até 15 s), cada um usado uma vez só.
  async function creditosDe(job) {
    const t0 = Date.parse(job.created_at);
    if (!Number.isFinite(t0)) return null;
    let melhor = null;
    for (const l of lista(await cli(['account', 'transactions', '--size', '50']))) {
      const dt = Math.abs(Date.parse(l.created_at) - t0);
      if (l.action !== 'spend' || !(dt <= 15000) || usados.has(l.created_at)) continue;
      if (!melhor || dt < melhor.dt) melhor = { dt, l };
    }
    if (!melhor) return null;
    usados.add(melhor.l.created_at);
    return Math.abs(Number(melhor.l.credits));
  }

  async function esperar(id, { limiteMs = 300000 } = {}) {
    // O wait da CLI só bloqueia; o estado e o arquivo vêm do get, que tem formato conhecido.
    await rodar(bin, ['generate', 'wait', id, '--timeout', `${Math.round(limiteMs / 1000)}s`, '--quiet'], { timeoutMs: limiteMs + 60000 });
    const job = await consultar(id);
    if (job.status === 'completed') {
      if (!job.result_url) throw new Error(`Tarefa ${id} terminou sem arquivo`);
      let creditos = null;
      try { creditos = await creditosDe(job); } catch {}
      return { urls: [job.result_url], creditos };
    }
    if (RUINS[job.status]) throw new Error(`Higgsfield ${RUINS[job.status]} na tarefa ${id}`);
    throw new Error(`Tempo limite: tarefa ${id} parada em "${job.status}" após ${Math.round(limiteMs / 1000)} s`);
  }

  async function baixar(url) {
    const r = await f(url);
    if (!r.ok) throw new Error(`Não consegui baixar o resultado (HTTP ${r.status})`);
    return Buffer.from(await r.arrayBuffer());
  }

  // A CLI envia o arquivo local sozinha na hora de criar a tarefa: aqui só se passa o caminho adiante.
  async function enviar(_dados, nomeArquivo, _pasta, caminho) {
    if (!caminho) throw new Error(`Higgsfield precisa do caminho local de ${nomeArquivo}`);
    return caminho;
  }

  async function saldo() {
    const d = await cli(['account', 'status']);
    if (typeof d.credits !== 'number') throw new Error('Higgsfield não informou o saldo');
    return d.credits;
  }

  async function estimar(modelo, input) {
    const d = await cli(['generate', 'cost', modelo, ...argumentosCli(input)]);
    if (typeof d.credits !== 'number') throw new Error('Higgsfield não informou a estimativa');
    return d.credits;
  }

  return { nome: 'higgsfield', criarTarefa, consultar, esperar, baixar, enviar, saldo, estimar };
}
