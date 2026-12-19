#!/usr/bin/env node
// Trilha sincronizada com os cortes de um vídeo de saida/. Monta o pedido para qualquer provedor (ElevenLabs Music, Suno etc.)
// e confere a música recebida contra os cortes, grátis, só com o FFmpeg do PC. O gerar é a única ação paga: manda o pedido ao
// ElevenLabs Music pelo Higgsfield (cerca de 0,145 crédito por segundo), registra o custo e já confere a música contra os cortes.
// Uso:
//   node ferramentas/trilha.mjs gerar <projeto> <video-em-saida> [--estilo "..."] [--bpm 120] [--confirmado]   (pago)
//   node ferramentas/trilha.mjs gerar <projeto> --prompt "..." --segundos 20 [--confirmado]                (pago, sem vídeo)
//   node ferramentas/trilha.mjs pedido <projeto> <video-em-saida> [--estilo "..."] [--bpm 120]
//   node ferramentas/trilha.mjs conferir <projeto> <video-em-saida> <musica-em-pecas> [--bpm 120]
//   node ferramentas/trilha.mjs analisar <projeto> <musica-em-pecas> [--bpm 120]   (andamento, batidas e compassos da música)
//   node ferramentas/trilha.mjs editar <projeto> <musica-em-pecas> --trechos "0-10,10-12:noite,18-21"  (monta a música por trechos)
// Depois: node ferramentas/finalizar.mjs <projeto> <video> --musica <musica> (sem narração, a música entra em volume cheio).
import { spawnSync } from 'node:child_process';
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { RAIZ, validarNome, pastaPecas, acharPeca, proximaVersao, baseDe, lerArgs, ehPrincipal } from './lib/pecas.mjs';
import { prepararPago, executarPago, relatar, nomeDoProvedor, obterProvedor, entradaPara } from './lib/pago.mjs';

const FIM = 3, FIM_COM_PRECO = 4.5; // iguais aos do video-promo
// Percussão marcada: nos testes, estilos só de pads ignoraram os tempos pedidos (18/12/2026).
const ESTILO = 'modern minimal product ad, tight punchy kick, crisp claps, muted synth bass, clean glassy plucks, confident, starts at full energy with no fade-in';
const r1 = (n) => Math.round(n * 100) / 100;

// Tempos de corte de um vídeo a partir do .json que o video-promo grava ao lado dele.
export function cortesDoMeta(meta) {
  const duracao = Number(meta?.duracao);
  if (!(duracao > 0)) throw new Error('Metadados sem duração: use um vídeo gerado pelo video-promo');
  if (Array.isArray(meta.cortes)) { // filmes guardam os tempos das viradas e do final
    const cortes = meta.cortes.map(Number), fim = meta.fim == null ? null : Number(meta.fim);
    const passos = [0, ...cortes].slice(1).map((t, i) => t - [0, ...cortes][i]);
    const iguais = passos.length && passos.every((d) => Math.abs(d - passos[0]) < 0.01);
    return { duracao, cortes, fim, segundos: iguais ? r1(passos[0]) : null };
  }
  const cenas = meta.fotos?.length ?? 0;
  if (meta.operacao !== 'video-promo' || !cenas) return { duracao, cortes: [], fim: null, segundos: null };
  const fim = meta.preco ? FIM_COM_PRECO : FIM, segundos = r1((duracao - fim) / cenas);
  const cortes = Array.from({ length: cenas - 1 }, (_, i) => r1((i + 1) * segundos));
  return { duracao, cortes, fim: r1(cenas * segundos), segundos };
}

// Escolhe um andamento em que cada cena dura um número inteiro de compassos de 4 tempos, o mais perto de 110 BPM.
export function escolherBpm(segundos, alvo = 110) {
  if (!(segundos > 0)) return alvo;
  const opcoes = [];
  for (let tempos = 4; tempos <= 32; tempos += 4) {
    const bpm = (60 * tempos) / segundos;
    if (bpm >= 70 && bpm <= 140) opcoes.push(bpm);
  }
  if (!opcoes.length) return alvo;
  return r1(opcoes.reduce((a, b) => (Math.abs(b - alvo) < Math.abs(a - alvo) ? b : a)));
}

// Texto do pedido em inglês (os modelos de música seguem melhor), com a estrutura presa aos segundos dos cortes.
export function montarPedido({ duracao, cortes, fim, segundos, frases = [], estilo = ESTILO, bpm }) {
  const andamento = bpm ?? escolherBpm(segundos);
  const compassos = segundos ? r1((segundos * andamento) / 60 / 4) : null;
  const marcos = [0, ...cortes, ...(fim != null ? [fim] : [])];
  const partes = [];
  marcos.forEach((ini, i) => {
    const ate = i + 1 < marcos.length ? marcos[i + 1] : duracao;
    const ehFim = fim != null && ini === fim;
    const papel = ehFim ? 'final hit: one strong resolving downbeat exactly here, then let it ring out to silence'
      : i === 0 ? 'intro: soft, sparse, establishes the mood'
      : i === marcos.length - (fim != null ? 2 : 1) ? 'rise: build energy toward the next downbeat'
      : i <= (marcos.length - 1) / 2 ? 'groove: clear downbeat accent exactly at the start of this section'
      : 'build: fuller, clear downbeat accent exactly at the start of this section';
    const cena = !ehFim && frases[i] ? ` (scene: "${frases[i]}")` : '';
    partes.push(`${ini.toFixed(1)}–${ate.toFixed(1)} s: ${papel}${cena}.`);
  });
  const texto = [
    `Instrumental music, exactly ${r1(duracao)} seconds total, ${andamento} BPM, 4/4. Style: ${estilo}. No vocals.`,
    compassos ? `Every section is exactly ${compassos} ${compassos === 1 ? 'bar' : 'bars'} long; each section change must land on a downbeat at the exact second given.` : 'Each section change must land on a downbeat at the exact second given.',
    'Structure:', ...partes,
  ].join('\n');
  return { texto, bpm: andamento, duracao: r1(duracao) };
}

// Grade de batidas, no método do pdoom-video (github.com/mexicat/pdoom-video, analysis/analyze.py): em vez de caçar
// picos soltos de volume, acha o andamento constante e a fase cujas batidas caem nos ataques mais fortes da música.
const TAXA = 11000, PASSO = 0.01; // áudio a 11 kHz, uma medida a cada 10 ms (110 amostras exatas)

// Volume (dB) em janelas de 20 ms, a cada 10 ms, de um áudio PCM mono 16 bits.
export function volumes(pcm, taxa = TAXA, passo = PASSO) {
  const amostras = new Int16Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.byteLength / 2));
  const h = Math.round(taxa * passo), n = 2 * h, db = [];
  for (let i = 0; i + n <= amostras.length; i += h) {
    let s = 0;
    for (let j = i; j < i + n; j++) s += (amostras[j] / 32768) ** 2;
    db.push(10 * Math.log10(s / n + 1e-10));
  }
  return db;
}

// Média dos ataques (subidas de volume) nas batidas de uma grade com período P e fase `fase`, em segundos.
function nota(ataques, P, fase, passo = PASSO) {
  let soma = 0, n = 0;
  for (let t = fase; t < ataques.length * passo; t += P) {
    const i = Math.round(t / passo);
    if (i < 1 || i >= ataques.length - 1) continue;
    soma += Math.max(ataques[i - 1], ataques[i], ataques[i + 1]); n++;
  }
  return n ? soma / n : 0;
}

// Andamento, fase, batidas e começo de cada compasso de 4 tempos. `contraste` mede o quanto a grade achada se
// destaca das outras fases: abaixo de 4 a música não tem pulso marcado (nos testes de 18/12/2026, pads sem percussão
// deram 2,2; as trilhas percussivas do kairo e do skopia, 5,4 e 6,5).
// Andamentos parentes (80 e 120, 60 e 120) costumam empatar: sem `bpm`, fica o da faixa 100–140 se ele chegar a 90%
// do melhor, porque é onde ficam os pedidos do `pedido`. Com `bpm` (o que foi pedido), procura só perto dele.
export function acharGrade(db, { passo = PASSO, bpm } = {}) {
  if (bpm) return gradeEntre(db, passo, bpm * 0.97, bpm * 1.03);
  const geral = gradeEntre(db, passo, 70, 180), comum = gradeEntre(db, passo, 100, 140);
  return comum.contraste >= 0.9 * geral.contraste ? comum : geral;
}

// Instante do primeiro som da música (primeira janela a menos de 30 dB do pico): música gerada e trecho montado
// pelo editar começam na batida 1, então ele desempata grades parecidas.
export function primeiroSom(db, passo = PASSO) {
  const pico = Math.max(...db), i = db.findIndex((v) => v > pico - 30);
  return i < 0 ? 0 : i * passo;
}

// Distância de t até a batida mais próxima de uma grade de período P e fase `fase`.
const longe = (t, P, fase) => { const d = (((t - fase) % P) + P) % P; return Math.min(d, P - d); };
// Empate: nota a pelo menos 90% da melhor (fase) ou 93% (começo do compasso). Medido em 18/12/2026: nas trilhas com
// bumbo sincopado a grade meio tempo ao lado deu 95–99% e os tempos 1 e 4, 94–99%; nas outras a fase vizinha ficou
// abaixo de 75%, e um tempo forte só 8 dB acima dos outros já fica em 91%.
const EMPATE_FASE = 0.9, EMPATE_COMPASSO = 0.93;

function gradeEntre(db, passo, min, max) {
  const ataques = db.map((v, i) => (i ? Math.max(0, v - db[i - 1]) : 0)), duracao = db.length * passo;
  let melhor = { s: 0, bpm: min, fase: 0 };
  const buscar = (de, ate, dBpm, faseDe, faseAte, dFase) => {
    for (let bpm = de; bpm <= ate + 1e-9; bpm += dBpm) {
      const P = 60 / bpm;
      for (let fase = Math.max(0, faseDe); fase < Math.min(P, faseAte); fase += dFase) {
        const s = nota(ataques, P, fase, passo);
        if (s > melhor.s) melhor = { s, bpm, fase };
      }
    }
  };
  buscar(min, max, 0.1, 0, Infinity, 0.01);
  // Ajuste fino como no pdoom-video: perto de cada batida da grade, o instante do ataque mais forte; uma reta pelos
  // ataques dá o período e a fase exatos (a busca em passos de 10 ms tende a errar uns 0,4 BPM).
  const P0 = 60 / melhor.bpm, perto = Math.round(0.06 / passo), pontos = [];
  for (let k = 0, t = melhor.fase; t < duracao; k++, t += P0) {
    const c = Math.round(t / passo);
    let mi = -1;
    for (let i = Math.max(1, c - perto); i <= Math.min(ataques.length - 1, c + perto); i++) if (mi < 0 || ataques[i] > ataques[mi]) mi = i;
    if (mi > 0) pontos.push([k, mi * passo, ataques[mi]]);
  }
  const fortes = pontos.map((p) => p[2]).sort((a, b) => a - b), corte = fortes[Math.floor(fortes.length / 2)] * 0.5;
  const usados = pontos.filter((p) => p[2] >= corte && p[2] > 0);
  if (usados.length >= 4) {
    const n = usados.length, mx = usados.reduce((a, p) => a + p[0], 0) / n, my = usados.reduce((a, p) => a + p[1], 0) / n;
    const P = usados.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / usados.reduce((a, p) => a + (p[0] - mx) ** 2, 0);
    if (Math.abs(P - P0) < 0.02 * P0) {
      const fase = my - P * mx;
      melhor = { s: nota(ataques, P, fase - P * Math.floor(fase / P), passo), bpm: 60 / P, fase: fase - P * Math.floor(fase / P) };
    }
  }
  // Batida ou contratempo: com bumbo sincopado, a grade meio tempo ao lado empata (trilha do "Da nota à lista",
  // 18/12/2026, que dava 0,24 s de diferença em todos os cortes). No empate, fica a que passa pelo primeiro som.
  const t0 = primeiroSom(db, passo), Pm = 60 / melhor.bpm, meio = (melhor.fase + Pm / 2) % Pm, sMeio = nota(ataques, Pm, meio, passo);
  if (sMeio >= EMPATE_FASE * melhor.s && longe(t0, Pm, meio) < longe(t0, Pm, melhor.fase)) melhor = { ...melhor, s: Math.max(melhor.s, sMeio), fase: meio };
  const P = 60 / melhor.bpm, outras = [];
  for (let fase = 0; fase < P; fase += 0.01) outras.push(nota(ataques, P, fase, passo));
  const media = outras.reduce((a, c) => a + c, 0) / outras.length;
  const batidas = [];
  for (let t = melhor.fase; t < duracao; t += P) batidas.push(r1(t));
  // O compasso começa no tempo (de 4) com os ataques mais fortes; no empate, no que passa pelo primeiro som.
  const forca = [0, 1, 2, 3].map((k) => nota(ataques, 4 * P, melhor.fase + k * P, passo)), topo = Math.max(...forca);
  const k = [0, 1, 2, 3].filter((j) => forca[j] >= EMPATE_COMPASSO * topo).sort((a, b) => longe(t0, 4 * P, melhor.fase + a * P) - longe(t0, 4 * P, melhor.fase + b * P))[0];
  return { bpm: r1(melhor.bpm), batidas, compassos: batidas.filter((_, i) => i % 4 === k), contraste: r1(media ? melhor.s / media : 0) };
}

// Para cada corte, a batida mais próxima e a diferença em segundos (positiva = música atrasada).
export function compararCortes(marcos, batidas, tolerancia = 0.1, compassos = []) {
  return marcos.map((corte) => {
    const perto = batidas.length ? batidas.reduce((a, b) => (Math.abs(b - corte) < Math.abs(a - corte) ? b : a)) : null;
    const diferenca = perto == null || Math.abs(perto - corte) > 2 ? null : r1(perto - corte);
    return { corte, batida: diferenca == null ? null : perto, diferenca, ok: diferenca != null && Math.abs(diferenca) <= tolerancia, compasso: compassos.includes(perto) };
  });
}

// Trechos "ini-fim[:efeito]" da música, colados em sequência. Efeito "noite": abafado e baixo (queda).
const EFEITOS = { noite: 'lowpass=f=500,volume=-9dB,afade=t=in:d=0.08' };
export function lerTrechos(texto) {
  const trechos = String(texto ?? '').split(',').map((t) => t.trim()).filter(Boolean).map((t) => {
    const m = /^(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)(?::([a-z]+))?$/.exec(t);
    if (!m || Number(m[2]) <= Number(m[1])) throw new Error(`Trecho inválido: "${t}" (use ini-fim, ex.: 0-10 ou 10-12:noite)`);
    if (m[3] && !EFEITOS[m[3]]) throw new Error(`Efeito desconhecido: ${m[3]} (disponível: ${Object.keys(EFEITOS).join(', ')})`);
    return { ini: Number(m[1]), fim: Number(m[2]), efeito: m[3] ?? null };
  });
  if (!trechos.length) throw new Error('Informe --trechos, ex.: "0-10,10-12:noite,18-21"');
  return trechos;
}

export function argumentosEditar({ entrada, trechos, destino }) {
  const partes = trechos.map((t, i) => `[0:a]atrim=${t.ini}:${t.fim},asetpts=PTS-STARTPTS${t.efeito ? ',' + EFEITOS[t.efeito] : ''}[t${i}]`);
  const total = trechos.reduce((s, t) => s + t.fim - t.ini, 0);
  const juntar = `${trechos.map((_, i) => `[t${i}]`).join('')}concat=n=${trechos.length}:v=0:a=1,afade=t=out:st=${Math.max(0, total - 1).toFixed(2)}:d=1[s]`;
  return ['-v', 'error', '-i', entrada, '-filter_complex', [...partes, juntar].join(';'), '-map', '[s]', '-ar', '44100', '-n', destino];
}

function executar(bin, args) {
  const r = spawnSync(bin, args, { maxBuffer: 64 * 1024 * 1024 });
  if (r.error?.code === 'ENOENT') throw new Error(`${bin} não instalado: instale o FFmpeg (sudo apt install ffmpeg)`);
  return r;
}

export function lerVideo(raiz, projeto, video) {
  const saida = join(raiz, 'projetos', validarNome(projeto, 'Nome de projeto'), 'saida');
  const origem = acharPeca(saida, video?.replace(/^saida\//, ''));
  const metaArq = origem.caminho.replace(/\.[^.]+$/, '.json');
  if (!existsSync(metaArq)) throw new Error(`Sem metadados ao lado do vídeo (${origem.nome.replace(/\.[^.]+$/, '.json')})`);
  return JSON.parse(readFileSync(metaArq, 'utf8'));
}

export function pedido({ projeto, video, estilo, bpm, raiz = RAIZ }) {
  const meta = lerVideo(raiz, projeto, video);
  return { ...montarPedido({ ...cortesDoMeta(meta), frases: meta.frases ?? [], estilo, bpm }), ...cortesDoMeta(meta) };
}

// Gera a música pelo provedor (pago). Com vídeo, o pedido e a duração saem do pedido(); sem vídeo, de --prompt e --segundos.
export async function gerarTrilha({ projeto, video, prompt, segundos, estilo, bpm, nome, confirmado = false, raiz = RAIZ, provedor, agora = () => new Date() }) {
  let meta = {};
  if (video) {
    const p = pedido({ projeto, video, estilo, bpm, raiz });
    prompt = p.texto; segundos = p.duracao;
    meta = { video: video.replace(/^saida\//, ''), bpm: p.bpm };
  } else if (!prompt?.trim()) throw new Error('Passe um vídeo de saida/ ou --prompt "..." com --segundos');
  segundos = Number(segundos);
  if (!(segundos >= 3 && segundos <= 300)) throw new Error('A música deve ter de 3 a 300 segundos (--segundos)');
  const nomeProv = nomeDoProvedor(raiz, provedor);
  const plano = prepararPago({ raiz, tarefa: 'trilha', n: 1, unidades: segundos, confirmado, agora, provedor: nomeProv });
  const r = await executarPago({ raiz, projeto, nome: nome ?? (video ? `trilha-${baseDe(meta.video)}` : 'trilha'), tarefa: 'trilha', n: 1, plano, agora,
    prov: obterProvedor(nomeProv, provedor), input: entradaPara(nomeProv, 'musica', { prompt: prompt.trim(), segundos }),
    meta: { operacao: 'trilha-gerar', prompt: prompt.trim(), segundos, ...meta }, espera: { limiteMs: 600000 } });
  return { ...r, bpm: meta.bpm };
}

export function editar({ projeto, musica, trechos, raiz = RAIZ, rodar = executar }) {
  const pecas = pastaPecas(raiz, projeto), arq = acharPeca(pecas, musica), lista = lerTrechos(trechos);
  const base = `${baseDe(arq.nome)}-editada`, v = proximaVersao(pecas, base), nome = `${base}-v${v}.wav`;
  const r = rodar('ffmpeg', argumentosEditar({ entrada: arq.caminho, trechos: lista, destino: join(pecas, nome) }));
  if (r.status !== 0 || !existsSync(join(pecas, nome))) throw new Error(`O FFmpeg falhou ao editar: ${String(r.stderr ?? '').trim().slice(-400)}`);
  writeFileSync(join(pecas, `${base}-v${v}.json`), JSON.stringify({ arquivo: nome, versao: v, pai: arq.nome, operacao: 'trilha-editar', trechos: lista, custo: 0, quando: new Date().toISOString() }, null, 2) + '\n', { flag: 'wx' });
  return { arquivo: nome, duracao: r1(lista.reduce((s, t) => s + t.fim - t.ini, 0)) };
}

function lerAudio(caminho, rodar, duracao) {
  const r = rodar('ffmpeg', ['-v', 'error', '-i', caminho, ...(duracao ? ['-t', String(duracao)] : []), '-ac', '1', '-ar', String(TAXA), '-f', 's16le', '-']);
  if (r.status !== 0 || !r.stdout?.length) throw new Error(`O FFmpeg não leu a música: ${String(r.stderr ?? '').trim().slice(-400)}`);
  return r.stdout;
}

// Andamento, batidas e compassos de uma música de pecas/. Serve para escolher os pontos de `editar` (sempre no começo de um compasso).
export function analisar({ projeto, musica, bpm, raiz = RAIZ, rodar = executar }) {
  const arq = acharPeca(pastaPecas(raiz, projeto), musica);
  const db = volumes(lerAudio(arq.caminho, rodar));
  return { arquivo: arq.nome, duracao: r1(db.length * PASSO), ...acharGrade(db, { bpm }) };
}

export function conferir({ projeto, video, musica, bpm, raiz = RAIZ, rodar = executar }) {
  const meta = lerVideo(raiz, projeto, video);
  const { cortes, fim, duracao } = cortesDoMeta(meta);
  const arq = acharPeca(pastaPecas(raiz, projeto), musica);
  const grade = acharGrade(volumes(lerAudio(arq.caminho, rodar, duracao)), { bpm });
  const marcos = [...cortes, ...(fim != null ? [fim] : [])];
  return { ...grade, comparacao: compararCortes(marcos, grade.batidas, 0.1, grade.compassos) };
}

const PULSO = 4;
const avisoPulso = (g) => (g.contraste < PULSO ? `\nAtenção: contraste ${g.contraste} (abaixo de ${PULSO}). A música não tem pulso marcado; os cortes não vão bater. Peça de novo com percussão.` : '');

if (ehPrincipal(import.meta)) {
  try {
    const { pos, op } = lerArgs(process.argv.slice(2), ['confirmado']);
    const [acao, projeto, video, musica] = pos;
    if (acao === 'gerar') {
      const r = await gerarTrilha({ projeto, video, prompt: op.prompt, segundos: op.segundos, estilo: op.estilo, bpm: op.bpm ? Number(op.bpm) : undefined,
        nome: op.nome, provedor: op.provedor, confirmado: !!op.confirmado });
      relatar(projeto, r);
      if (video && r.feitos[0]) {
        // Confere no andamento pedido: sozinha, a detecção pode cair numa fração dele (91 BPM em vez de 137 na prova de 18/12).
        const g = conferir({ projeto, video, musica: r.feitos[0], bpm: r.bpm });
        console.log(`Conferência no andamento pedido: ${g.bpm} BPM (contraste ${g.contraste}), ${g.comparacao.filter((c) => c.ok).length} de ${g.comparacao.length} cortes na batida.${avisoPulso(g)}`);
      }
    } else if (acao === 'pedido') {
      const p = pedido({ projeto, video, estilo: op.estilo, bpm: op.bpm ? Number(op.bpm) : undefined });
      console.log(`Pedido de música (${p.duracao} s, ${p.bpm} BPM). Cole no provedor e salve o resultado em pecas/:\n\n${p.texto}`);
    } else if (acao === 'conferir') {
      const g = conferir({ projeto, video, musica, bpm: op.bpm ? Number(op.bpm) : undefined });
      console.log(`Andamento: ${g.bpm} BPM (contraste ${g.contraste}).${avisoPulso(g)}`);
      for (const c of g.comparacao) console.log(`Corte em ${c.corte} s: ${c.ok ? (c.compasso ? 'no começo de um compasso' : 'na batida') : c.diferenca == null ? 'sem batida por perto' : `batida ${c.diferenca > 0 ? 'atrasada' : 'adiantada'} ${Math.abs(c.diferenca)} s`}`);
      console.log(`${g.comparacao.filter((c) => c.ok).length} de ${g.comparacao.length} cortes na batida.`);
    } else if (acao === 'analisar') {
      const g = analisar({ projeto, musica: video, bpm: op.bpm ? Number(op.bpm) : undefined });
      console.log(`${g.arquivo}: ${g.duracao} s, ${g.bpm} BPM, contraste ${g.contraste}.${avisoPulso(g)}`);
      console.log(`Começo de cada compasso (pontos bons para --trechos): ${g.compassos.join(', ')} s`);
    } else if (acao === 'editar') {
      const r = editar({ projeto, musica: video, trechos: op.trechos });
      console.log(`Gerado: projetos/${projeto}/pecas/${r.arquivo} (${r.duracao} s)`);
    } else throw new Error('Use: trilha.mjs gerar|pedido|conferir <projeto> <video> [musica], trilha.mjs analisar <projeto> <musica> ou trilha.mjs editar <projeto> <musica> --trechos "..."');
  } catch (e) { console.error('Erro: ' + e.message); process.exitCode = 1; }
}
