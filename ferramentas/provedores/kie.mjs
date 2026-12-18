// Adaptador do Kie.ai. Docs: https://docs.kie.ai
// Criar: POST /api/v1/jobs/createTask  ·  Consultar: GET /api/v1/jobs/recordInfo?taskId=...
// Estados: waiting, queuing, generating, success, fail. Saldo: GET /api/v1/chat/credit. Baixar o resultado logo após a geração.
const BASE = 'https://api.kie.ai';
// Host de envio de arquivos indicado na documentação oficial (docs.kie.ai/file-upload-api/quickstart).
const ENVIO = 'https://kieai.redpandaai.co';
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

export function criarKie({ chave = process.env.KIE_API_KEY, fetch: f = globalThis.fetch, esperarMs = dormir } = {}) {
  if (!chave) throw new Error('Falta KIE_API_KEY no .env');
  const cab = { Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json' };

  async function json(resp) {
    const corpo = await resp.json().catch(() => ({}));
    if (!resp.ok) throw new Error(`Kie respondeu HTTP ${resp.status}: ${corpo.msg ?? 'sem mensagem'}`);
    return corpo;
  }

  async function criarTarefa(model, input) {
    const corpo = await json(await f(`${BASE}/api/v1/jobs/createTask`, { method: 'POST', headers: cab, body: JSON.stringify({ model, input }) }));
    const id = corpo.data?.taskId;
    if (!id) throw new Error(`Kie não criou a tarefa (código ${corpo.code}): ${corpo.msg ?? 'sem mensagem'}`);
    return id;
  }

  async function consultar(taskId) {
    const corpo = await json(await f(`${BASE}/api/v1/jobs/recordInfo?taskId=${encodeURIComponent(taskId)}`, { headers: cab }));
    const d = corpo.data;
    if (!d?.state) throw new Error(`Kie não devolveu o estado da tarefa ${taskId}: ${corpo.msg ?? 'sem mensagem'}`);
    return d;
  }

  // Espera a tarefa terminar. O Kie às vezes trava tarefas: o tempo limite vira erro em vez de espera infinita.
  async function esperar(taskId, { limiteMs = 180000, intervaloMs = 4000, agora = Date.now } = {}) {
    const inicio = agora();
    for (;;) {
      const d = await consultar(taskId);
      if (d.state === 'success') {
        let r; try { r = JSON.parse(d.resultJson || '{}'); } catch { throw new Error(`Resultado ilegível na tarefa ${taskId}`); }
        const urls = r.resultUrls ?? [];
        if (!urls.length) throw new Error(`Tarefa ${taskId} terminou sem arquivos`);
        return { urls, creditos: d.creditsConsumed ?? null };
      }
      if (d.state === 'fail') throw new Error(`Kie falhou na tarefa ${taskId}: ${d.failMsg || d.failCode || 'sem motivo'}`);
      if (agora() - inicio >= limiteMs) throw new Error(`Tempo limite: tarefa ${taskId} parada em "${d.state}" após ${Math.round(limiteMs / 1000)} s`);
      await esperarMs(intervaloMs);
    }
  }

  async function baixar(url) {
    const r = await f(url);
    if (!r.ok) throw new Error(`Não consegui baixar o resultado (HTTP ${r.status})`);
    return Buffer.from(await r.arrayBuffer());
  }

  // Envia um arquivo local e devolve a URL que os modelos aceitam como entrada. O Kie apaga o envio após 24 h.
  async function enviar(dados, nomeArquivo, pasta = 'creato') {
    const form = new FormData();
    form.append('file', new Blob([dados]), nomeArquivo);
    form.append('uploadPath', pasta);
    form.append('fileName', nomeArquivo);
    const corpo = await json(await f(`${ENVIO}/api/file-stream-upload`, { method: 'POST', headers: { Authorization: cab.Authorization }, body: form }));
    const url = corpo.data?.downloadUrl;
    if (!url) throw new Error(`Kie não aceitou o envio de ${nomeArquivo} (código ${corpo.code}): ${corpo.msg ?? 'sem mensagem'}`);
    return url;
  }

  async function saldo() {
    const corpo = await json(await f(`${BASE}/api/v1/chat/credit`, { headers: cab }));
    if (corpo.code !== 200 || typeof corpo.data !== 'number') throw new Error(`Kie não informou o saldo (código ${corpo.code}): ${corpo.msg ?? 'sem mensagem'}`);
    return corpo.data;
  }

  return { nome: 'kie', criarTarefa, consultar, esperar, baixar, enviar, saldo };
}
